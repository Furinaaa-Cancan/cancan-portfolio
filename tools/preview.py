#!/usr/bin/env python3
"""Preview the portfolio, optionally serving production media from local projects."""

import argparse
from hashlib import blake2s
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
import re
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote, urlsplit
from urllib.request import Request, urlopen

from prepare_daw import describe_project, verify_site_manifest


ROOT = Path(__file__).resolve().parent.parent
PROJECT_MODULE = "/projects/rem-lab/disease/daw/app/project.js"
DAW_PROXY = "/__preview/daw/"
WORKSHOP_PATH = "/voxel-cold-workshop/"
OSS_ASSET_PREFIX = re.compile(
    rb"https://cancan-portfolio-media\.oss-cn-shanghai\.aliyuncs\.com/portfolio/[a-f0-9]{16}/(?=assets/)"
)


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, upstream, local_project=None, project_files=(), workshop=None):
        self.workshop = workshop
        self.local_project = local_project
        self.project_files = project_files
        self.range_length = None
        self.upstream = upstream
        super().__init__(*args, directory=str(ROOT))

    def send_head(self):
        path = urlsplit(self.path).path
        if self.workshop and path.startswith(WORKSHOP_PATH):
            return self.open_workshop_file(unquote(path.removeprefix(WORKSHOP_PATH)))
        if path == PROJECT_MODULE:
            # The browser uses the same origin during preview. The published module
            # still points directly to the immutable OSS release.
            module = f'export const BASE = "{DAW_PROXY}";\n'.encode()
            return self.preview_response(module, "text/javascript")
        if path.startswith(DAW_PROXY):
            asset = unquote(path.removeprefix(DAW_PROXY))
            if self.local_project:
                if asset not in self.project_files:
                    self.send_error(404)
                    return None
                return self.serve_local_file(self.local_project / asset)
            return self.open_daw_asset(asset)

        # Published artwork, fonts and models resolve locally while editing.
        # Keep the published HTML on disk pointed at OSS.
        if path.endswith((".html", "/")):
            page = Path(self.translate_path(path))
            if path.endswith("/"):
                page /= "index.html"
            if page.is_file():
                html = OSS_ASSET_PREFIX.sub(b"/", page.read_bytes())
                html = re.sub(rb"https://cancan-portfolio-media\.oss-cn-shanghai\.aliyuncs\.com/(showreel(?:-10bit)?\.mp4)\?v=1", rb"/assets/\1?v=1", html)
                if self.workshop:
                    html = html.replace(b"https://furinaaa-cancan.github.io/voxel-cold-workshop/", WORKSHOP_PATH.encode())
                return self.preview_response(html, "text/html")
        file = Path(self.translate_path(path))
        if file.suffix.lower() in {".mp4", ".m4a", ".webm", ".mp3"} and file.is_file():
            return self.serve_local_file(file)
        return super().send_head()

    def open_workshop_file(self, name):
        root = self.workshop / "app" / "dist"
        model = re.fullmatch(r"atlas/models/([A-Za-z0-9_-][A-Za-z0-9._-]*\.glb)", name)
        if model:
            root, name = self.workshop / "fruit-atlas" / "models", model[1]
        name = name or "index.html"
        path = (root / name).resolve()
        if any(part.startswith(".") for part in Path(name).parts) or not path.is_relative_to(root) or not path.is_file():
            self.send_error(404)
            return None
        return self.serve_local_file(path)

    def serve_local_file(self, path):
        stat = path.stat()
        size = stat.st_size
        tag = f'W/"{size:x}-{stat.st_mtime_ns:x}"'
        if self.not_modified(tag):
            return None
        # Browsers request byte ranges for playback and seeking. A multi-range
        # or conditional request can always be answered with the full file.
        header = self.headers.get("Range", "")
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", header) if not self.headers.get("If-Range") else None
        start, end = 0, size - 1
        partial = match and any(match.groups())
        if partial:
            low, high = match.groups()
            start = int(low) if low else max(0, size - int(high))
            end = min(end, int(high)) if low and high else end
            if start > end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return None
        stream = path.open("rb")
        self.send_response(206 if partial else 200)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
        self.send_header("ETag", tag)
        if partial:
            stream.seek(start)
            self.range_length = end - start + 1
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        return stream

    def copyfile(self, source, outputfile):
        if self.range_length is None:
            return super().copyfile(source, outputfile)
        remaining = self.range_length
        while remaining:
            chunk = source.read(min(remaining, 64 * 1024))
            if not chunk:
                break
            outputfile.write(chunk)
            remaining -= len(chunk)

    def not_modified(self, tag):
        if self.headers.get("If-None-Match") != tag:
            return False
        self.send_response(304)
        self.send_header("ETag", tag)
        self.end_headers()
        return True

    def preview_response(self, data, media_type):
        tag = '"' + blake2s(data, digest_size=12).hexdigest() + '"'
        if self.not_modified(tag):
            return None
        self.send_response(200)
        self.send_header("ETag", tag)
        self.send_header("Content-Type", f"{media_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        return BytesIO(data)

    def open_daw_asset(self, asset):
        if any(part in ("", ".", "..") for part in asset.split("/")):
            self.send_error(404)
            return None

        headers = {}
        if self.headers.get("Range"):
            headers["Range"] = self.headers["Range"]
        request = Request(self.upstream + quote(asset), headers=headers, method=self.command)
        try:
            response = urlopen(request, timeout=25)
        except HTTPError as error:
            self.send_error(error.code)
            error.close()
            return None
        except (URLError, TimeoutError):
            self.send_error(502, "Could not reach DAW asset host")
            return None

        self.send_response(response.status)
        for header in ("Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "Cache-Control"):
            if response.headers.get(header):
                self.send_header(header, response.headers[header])
        self.end_headers()
        return response


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", nargs="?", type=int, default=8767)
    parser.add_argument("--daw-project", type=Path, help="Use a local DAW project matching the published release")
    parser.add_argument("--workshop", type=Path, help="Voxel workshop checkout containing app/dist and fruit-atlas/models")
    args = parser.parse_args()
    if args.workshop:
        args.workshop = args.workshop.resolve()
        if not (args.workshop / "app/dist/index.html").is_file() or not (args.workshop / "fruit-atlas/models").is_dir():
            parser.error("Missing workshop build or specimen models.")

    daw_dir = ROOT / "projects/rem-lab/disease/daw"
    page = (daw_dir / "index.html").read_text()
    release = re.search(r'href="project\.([a-f0-9]{16})\.json"', page)
    if not release:
        parser.error("Missing versioned DAW manifest.")
    upstream = f"https://cancan-portfolio-media.oss-cn-shanghai.aliyuncs.com/portfolio/{release[1]}/assets/rem-lab/daw/project/"
    project_files = ()
    if args.daw_project:
        _, project_files, revision = describe_project(args.daw_project)
        if revision != release[1]:
            parser.error("The local DAW project differs from the published release.")
        verify_site_manifest(daw_dir, project_files, revision)
    handler = partial(PreviewHandler, upstream=upstream, local_project=args.daw_project, project_files=project_files, workshop=args.workshop)
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Preview on http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
