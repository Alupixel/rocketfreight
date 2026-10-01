#!/usr/bin/env python3
"""Serve only index.html on 127.0.0.1:8000 (remediation 015, item 3.2).

Standard-library only. SimpleHTTPRequestHandler normally serves every file
under the directory it's rooted in; translate_path is overridden here so
only "/" and "/index.html" map to a real file on disk. Every other path
falls through to the handler's normal file-not-found response (404, no
directory listing, no project-tree files).
"""
import http.server
import os

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(PROJECT_ROOT, "index.html")


class SinglePageHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return PAGE if path in ("/", "/index.html") else ""


if __name__ == "__main__":
    http.server.HTTPServer(("127.0.0.1", 8000), SinglePageHandler).serve_forever()
