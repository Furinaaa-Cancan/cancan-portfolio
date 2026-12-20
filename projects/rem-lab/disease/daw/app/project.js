// The manifest filename pins both the session data and its immutable media release.
const manifest = document.querySelector('#project-manifest').href;
const [, revision] = new URL(manifest).pathname.match(/\/project\.([a-f0-9]{16})\.json$/);
export const BASE = `https://cancan-portfolio-media.oss-cn-shanghai.aliyuncs.com/portfolio/${revision}/assets/rem-lab/daw/project/`;
