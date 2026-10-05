#!/usr/bin/env python3
"""Serve only index.html and the rocket SVG on 127.0.0.1:8000.

Remediation 015, item 3.2, amended by decision 040. Standard library only.
SimpleHTTPRequestHandler normally serves every file under the directory it
is rooted in. translate_path is overridden here so only "/", "/index.html"
and "/assets/rocket.svg" map to real files on disk. Every other path falls
through to the handler's normal file-not-found response (404, no directory
listing, no project-tree files). A missing rocket.svg is also a 404.
"""
import http.server
import os

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(PROJECT_ROOT, "index.html")
ROCKET_PATH = "/assets/rocket.svg"
ROCKET = os.path.join(PROJECT_ROOT, "assets", "rocket.svg")


class SinglePageHandler(http.server.SimpleHTTPRequestHandler):
    # Pin the SVG type so the Windows registry's MIME map cannot change it.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".svg": "image/svg+xml"}

    def translate_path(self, path):
        if path in ("/", "/index.html"):
            return PAGE
        if path == ROCKET_PATH:
            return ROCKET
        return ""


if __name__ == "__main__":
    http.server.HTTPServer(("127.0.0.1", 8000), SinglePageHandler).serve_forever()
