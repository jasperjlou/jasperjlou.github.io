"""Verify Pages content, canonical redirects and public and origin certificates."""
import concurrent.futures
import datetime as dt
import re
import socket
import ssl
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

SITE = "jasperjlou.me"
ORIGIN = "jasperjlou.github.io"
ROOT = f"https://{SITE}"


def fetch(url):
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 PagesMaintenance"})
    with urlopen(req, timeout=16) as response:
        return response.geturl(), response.read()


def check_certificate(connection_host, name):
    with socket.create_connection((connection_host, 443), timeout=12) as tcp:
        with ssl.create_default_context().wrap_socket(tcp, server_hostname=name) as tls:
            expiry = ssl.cert_time_to_seconds(tls.getpeercert()["notAfter"])
    days = (expiry - dt.datetime.now(dt.timezone.utc).timestamp()) / 86400
    if days < 21:
        raise RuntimeError(f"{connection_host} ({name}): certificate expires in {days:.1f} days")
    print(f"{connection_host} ({name}): certificate valid for {days:.0f} days", flush=True)


def check_public_content():
    for origin in (f"http://{SITE}/", f"https://{ORIGIN}/", f"https://www.{SITE}/"):
        final, _ = fetch(origin)
        if final != ROOT + "/":
            raise RuntimeError(f"{origin} lands on {final}")
    final, html = fetch(ROOT + "/")
    normal = html.decode()
    if f'<link rel="canonical" href="{ROOT}/"' not in normal:
        raise RuntimeError(f"{final}: canonical URL missing")
    for path in ("/projects/holistic-assistant/", "/2026/02/26/holistic-assistant-setback/"):
        final, page = fetch(ROOT + path)
        if b"<title>" not in page or "404" in urlsplit(final).path:
            raise RuntimeError(f"{path}: expected an Astro content page")
    for path, expected in (("/rss.xml", "rss"), ("/sitemap-index.xml", "sitemapindex")):
        _, body = fetch(ROOT + path)
        if ElementTree.fromstring(body).tag.split("}")[-1] != expected:
            raise RuntimeError(f"{path}: unexpected XML root")
    _, robots = fetch(ROOT + "/robots.txt")
    if b"User-agent:" not in robots:
        raise RuntimeError("robots.txt is missing its user agent directive")
    _, admin = fetch(ROOT + "/admin/")
    bundle = re.search(rb'<script\b[^>]+\bsrc="([^"]+\.js)"', admin)
    if bundle is None:
        raise RuntimeError("Tina admin module is missing")
    _, js = fetch(urljoin(ROOT + "/admin/", bundle[1].decode()))
    if b"content.tinajs.io" not in js:
        raise RuntimeError("Tina admin module is missing the Cloud content endpoint")
    print("Canonical redirects, project, post, feeds, robots and Tina Cloud bundle verified.", flush=True)


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        checks = [
            pool.submit(check_certificate, SITE, SITE),
            pool.submit(check_certificate, ORIGIN, SITE),
            pool.submit(check_certificate, ORIGIN, f"www.{SITE}"),
            pool.submit(check_public_content),
        ]
        failures = [str(task.exception()) for task in checks if task.exception() is not None]
    if failures:
        raise SystemExit("\n".join(failures))
