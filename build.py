#!/usr/bin/env python3
"""Regenerate every absolute URL in the Auralyn site from one base value.

Domain switch: change BASE_URL below plus the matching line in
assets/site-config.js. Then run python3 build.py from this folder.
Internal links stay clean plus relative. Only canonical tags; social
URL tags; share placeholders; sitemap.xml plus robots.txt are rewritten.
The script is idempotent. Running it twice changes nothing extra.
"""

import re
import sys
from pathlib import Path

BASE_URL = "https://hriduan-workspace.github.io/auralyn-ui"
ASSET_VERSION = "5"

ROOT = Path(__file__).resolve().parent


def route_for(html_path):
    """Return the clean public route for one HTML file."""
    rel = html_path.relative_to(ROOT).as_posix()
    if rel == "index.html":
        return "/"
    if rel.endswith("/index.html"):
        return "/" + rel[: -len("index.html")]
    return "/" + rel


def set_attr(tag_pattern, attr, value, text):
    """Set one attribute inside the first tag matching tag_pattern."""
    match = re.search(tag_pattern, text)
    if not match:
        return text, False
    tag = match.group(0)
    new_tag, count = re.subn(
        attr + r'="[^"]*"', attr + '="' + value + '"', tag, count=1
    )
    if count == 0:
        new_tag = tag[:-1] + " " + attr + '="' + value + '">'
    return text[: match.start()] + new_tag + text[match.end():], True


def rewrite_page(html_path, base):
    route = route_for(html_path)
    absolute = base + route
    text = html_path.read_text(encoding="utf-8")
    original = text

    text, _ = set_attr(r'<link[^>]*rel="canonical"[^>]*>', "href", absolute, text)
    text, _ = set_attr(
        r'<meta[^>]*property="og:url"[^>]*>', "content", absolute, text
    )

    if re.search(r'<meta[^>]*name="twitter:url"[^>]*>', text):
        text, _ = set_attr(
            r'<meta[^>]*name="twitter:url"[^>]*>', "content", absolute, text
        )
    else:
        og = re.search(r'<meta[^>]*property="og:url"[^>]*>\n?', text)
        if og:
            tag = '<meta name="twitter:url" content="' + absolute + '">\n'
            text = text[: og.end()] + tag + text[og.end():]

    # Asset cache-busting version stays in step across every page.
    text = re.sub(r"(assets/[^\"\s]+)\?v=\d+", r"\1?v=" + ASSET_VERSION, text)

    # The 404 page is served at unknown depths, so its links are absolute.
    # Rewrite any previous absolute base prefix on that page to the new base.
    if html_path.name == "404.html":
        text = re.sub(
            r"https?://[^/\"\s]+/auralyn-ui(?=/|\")", base, text
        )

    # Share links may carry a {url} placeholder. Fill it with this page.
    from urllib.parse import quote

    text = text.replace("{url}", quote(absolute, safe=""))
    text = text.replace("%7Burl%7D", quote(absolute, safe=""))

    if text != original:
        html_path.write_text(text, encoding="utf-8")
    return route, text != original


def main():
    base = BASE_URL.strip().rstrip("/")
    if not re.match(r"^https?://[^/\s]+", base):
        print("BASE_URL must be an absolute http or https URL.", file=sys.stderr)
        return 1

    pages = sorted(ROOT.rglob("*.html"))
    routes = []
    changed = 0
    for page in pages:
        route, did_change = rewrite_page(page, base)
        routes.append(route)
        changed += 1 if did_change else 0
        print("page  " + route + "  ->  " + base + route)

    sitemap_routes = [r for r in routes if r != "/404.html"]
    # Home first. Remaining routes keep alphabetical order.
    sitemap_routes.sort(key=lambda r: (r != "/", r))
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for route in sitemap_routes:
        lines.append("<url><loc>" + base + route + "</loc></url>")
    lines.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("sitemap.xml  " + str(len(sitemap_routes)) + " URLs")

    robots_path = ROOT / "robots.txt"
    robots = robots_path.read_text(encoding="utf-8") if robots_path.exists() else ""
    robots_lines = [
        line for line in robots.splitlines() if not line.startswith("Sitemap:")
    ]
    if not robots_lines:
        robots_lines = ["User-agent: *", "Allow: /"]
    robots_lines.append("Sitemap: " + base + "/sitemap.xml")
    robots_path.write_text("\n".join(robots_lines) + "\n", encoding="utf-8")
    print("robots.txt  Sitemap: " + base + "/sitemap.xml")
    print(
        "Done. Base "
        + base
        + " applied to "
        + str(len(pages))
        + " pages ("
        + str(changed)
        + " files changed)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
