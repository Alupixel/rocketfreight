"""Test scripts/server.py's path allow-list (request 041).

Runs the real SinglePageHandler on an ephemeral 127.0.0.1 port in a thread, so
nothing else has to be running and port 8000 is not touched. Standard library only.
Usage, from the project root: python _handoffs/041-server-test-from-Codie.py
"""
import http.client
import http.server
import os
import sys
import threading

sys.path.insert(0, "scripts")
import server  # noqa: E402

httpd = http.server.HTTPServer(("127.0.0.1", 0), server.SinglePageHandler)
httpd.RequestHandlerClass.log_message = lambda *args: None  # keep output to PASS/FAIL lines
threading.Thread(target=httpd.serve_forever, daemon=True).start()
port = httpd.server_address[1]

passed = failed = 0


def check(name, cond, detail=""):
    global passed, failed
    if cond:
        passed += 1
        print("PASS " + name)
    else:
        failed += 1
        print("FAIL " + name + (" :: " + detail if detail else ""))


def request(path, method="GET"):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    conn.request(method, path)
    resp = conn.getresponse()
    body = resp.read()
    conn.close()
    return resp.status, resp.getheader("Content-Type"), resp.getheader("Content-Length"), body


with open(server.ROCKET, "rb") as f:
    svg = f.read()
with open(server.PAGE, "rb") as f:
    page = f.read()

# Allowed paths
for path in ("/", "/index.html"):
    status, ctype, length, body = request(path)
    check(f"{path} -> 200 text/html, the page", status == 200 and ctype.startswith("text/html") and body == page, f"{status} {ctype}")

status, ctype, length, body = request("/assets/rocket.svg")
check("/assets/rocket.svg -> 200", status == 200, str(status))
check("/assets/rocket.svg Content-Type image/svg+xml", ctype == "image/svg+xml", str(ctype))
check("/assets/rocket.svg Content-Length matches the file", length == str(len(svg)), f"{length} vs {len(svg)}")
check("/assets/rocket.svg body is the file", body == svg)
status, ctype, length, body = request("/assets/rocket.svg", "HEAD")
check("HEAD /assets/rocket.svg -> 200, headers only", status == 200 and ctype == "image/svg+xml" and length == str(len(svg)) and body == b"")

# Everything else stays 404 (no listing, no tree, no traversal, exact match only)
for path in (
    "/assets/", "/assets", "/assets/rocket.svg/", "/assets/rocket.svg?v=1", "/ASSETS/rocket.svg",
    "/assets/../index.html", "/assets/%2e%2e/index.html", "/assets/rocket.SVG", "/assets/other.svg",
    "/RocketFreight%20-%20Rocket.svg", "/RocketFreight%20-%20Rocket.pdf", "/scripts/server.py",
    "/.git/HEAD", "/_handoffs/", "/index.html?x=1", "/favicon.ico", "//.git/HEAD", "//assets/",
):
    status, ctype, length, body = request(path)
    check(f"{path} -> 404", status == 404, str(status))

# The standard library (3.12 parse_request) collapses a leading "//" to "/" before
# translate_path sees it, so these reach the same two allowed files and nothing else.
for path, expected in (("//index.html", page), ("//assets/rocket.svg", svg)):
    status, ctype, length, body = request(path)
    check(f"{path} -> 200, same allowed file (stdlib // collapse)", status == 200 and body == expected, str(status))

# Unsupported method unchanged (SimpleHTTPRequestHandler has no do_POST)
status, *_ = request("/assets/rocket.svg", "POST")
check("POST /assets/rocket.svg -> 501 (unchanged)", status == 501, str(status))

# A missing rocket.svg is a 404, not an error
real = server.ROCKET
server.ROCKET = os.path.join(os.path.dirname(real), "does-not-exist.svg")
status, *_ = request("/assets/rocket.svg")
check("/assets/rocket.svg with the file missing -> 404", status == 404, str(status))
server.ROCKET = real

# Bind unchanged in the script itself
with open("scripts/server.py", encoding="utf-8") as f:
    check("server.py still binds 127.0.0.1:8000", '("127.0.0.1", 8000)' in f.read())

httpd.shutdown()
print(f"PASS={passed} FAIL={failed}")
sys.exit(1 if failed else 0)
