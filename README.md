# mark-leblanc.com

Source for mark-leblanc.com (and later markcleblanc.com), the personal site of Mark LeBlanc (writer and photographer).

- `src/` is what gets edited: one file per page (`Main` and `Phone` are the desktop and phone front doors), plus `styles.css`, `runtime.js` and `shell.html`.
- `public/` is what gets served: `index.html` (generated) and web-sized images in `img/`.
- `python3 tools/build.py` rebuilds `public/index.html` from `src/`. No dependencies.
- Cloudflare deploys `public/` on every push to `main`, using `wrangler.jsonc`.
