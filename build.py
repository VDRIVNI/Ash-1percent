#!/usr/bin/env python3
"""Build Ash 1%: inline src/styles.css and src/js/*.js into index.html, stamp the service worker.
Run:  python3 build.py
"""
import hashlib, pathlib, re

ROOT = pathlib.Path(__file__).parent
ORDER = ["core", "render", "swipe", "sheets", "timer", "settings", "main"]

css = (ROOT / "src/styles.css").read_text()
js = "\n".join((ROOT / f"src/js/{n}.js").read_text() for n in ORDER)
tpl = (ROOT / "src/index.html").read_text()

# light minify: strip /* */ comments and leading whitespace (keeps code readable in src/)
css_min = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
css_min = re.sub(r"\n\s+", "\n", css_min).strip()
js_min = "\n".join(l.strip() for l in js.splitlines() if l.strip() and not l.strip().startswith("/*") and not l.strip().startswith("//"))

html = tpl.replace("/*CSS*/", css_min).replace("/*JS*/", '"use strict";\n' + js_min)
(ROOT / "index.html").write_text(html)

ver = hashlib.sha1(html.encode()).hexdigest()[:10]
sw = (ROOT / "src/sw.js").read_text().replace("__VERSION__", ver)
(ROOT / "sw.js").write_text(sw)
print(f"built index.html ({len(html)//1024} KB), sw version {ver}")
