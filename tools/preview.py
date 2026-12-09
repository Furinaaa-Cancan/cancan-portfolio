#!/usr/bin/env python3
"""Serve the portfolio and its published DAW project on one local origin."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
import re
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote, urlsplit
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parent.parent
PROJECT_MODULE = "/projects/rem-lab/disease/daw/app/project.js"
DAW_PROXY = "/__preview/daw/"
OSS_ASSET_PREFIX = re.compile(
    rb"https://cancan-portfolio-media\.oss-cn-shanghai\.aliyuncs\.com/portfolio/[a-f0-9]{16}/(?=assets/)"
)


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, upstream):
        self.upstream = upstream
        super().__init__(*args, directory=str(ROOT))

    def send_head(self):
        path = urlsplit(self.path).path
        if path == PROJECT_MODULE:
            # The browser uses the same origin during preview. The published module
            # still points directly to the immutable OSS release.
            module = f'export const BASE = "{DAW_PROXY}";\n'.encode()
            return self.preview_response(module, "text/javascript")
        if path.startswith(DAW_PROXY):
            return self.open_daw_asset(unquote(path.removeprefix(DAW_PROXY)))

        # Published artwork, fonts and models resolve locally while editing.
        # Keep the published HTML on disk pointed at OSS.
        if path.endswith((".html", "/")):
            page = Path(self.translate_path(path))
            if path.endswith("/"):
                page /= "index.html"
            if page.is_file():
                html = OSS_ASSET_PREFIX.sub(b"/", page.read_bytes())
                return self.preview_response(html, "text/html")
        return super().send_head()

    def preview_response(self, data, media_type):
        self.send_response(200)
        self.send_header("Content-Type", f"{media_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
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
    args = parser.parse_args()

    module = (ROOT / PROJECT_MODULE.lstrip("/")).read_text()
    release = re.search(r'export const BASE = "(https://[^"]+/)";', module)
    if not release:
        parser.error("The DAW project module must define an HTTPS release URL.")
    handler = partial(PreviewHandler, upstream=release[1])
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Preview on http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
