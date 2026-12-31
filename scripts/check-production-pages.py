"""Verify Pages content, canonical redirects and public and origin certificates."""
import argparse
import concurrent.futures
import datetime as dt
import html
import json
import re
import socket
import ssl
import uuid
from urllib.parse import urljoin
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
    for path in ("/zh/", "/research/", "/zh/research/", "/zh/about/", "/projects/", "/zh/projects/",
                 "/notes/", "/zh/notes/", "/projects/holistic-assistant/", "/zh/projects/shutterbound/",
                 "/2026/02/26/holistic-assistant-setback/", "/en/2026/02/26/holistic-assistant-setback/"):
        final, page = fetch(ROOT + path)
        if final != ROOT + path or b"<h1" not in page or f'<link rel="canonical" href="{final}"'.encode() not in page:
            raise RuntimeError(f"{path}: expected the original content and canonical URL")
        if b'hreflang="zh-CN"' not in page or b'hreflang="en"' not in page:
            raise RuntimeError(f"{path}: missing language alternatives")
    for path, expected in (("/rss.xml", "rss"), ("/en/rss.xml", "rss"), ("/sitemap-index.xml", "sitemapindex")):
        _, body = fetch(ROOT + path)
        feed = ElementTree.fromstring(body)
        if feed.tag.split("}")[-1] != expected:
            raise RuntimeError(f"{path}: unexpected XML root")
        if expected == "rss" and feed.find("channel/item/link") is None:
            raise RuntimeError("RSS contains no article links")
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


def check_home_preview():
    """Use the read-only rendering Worker. Never log in to Tina or save a draft."""
    def render(payload, prime=False):
        url = ROOT + "/tina-island/home"
        headers = {"Origin": ROOT, "Content-Type": "application/x-tina-preview+json",
                   "User-Agent": "Mozilla/5.0 PagesMaintenance"}
        if prime:
            headers["X-Tina-Prime"] = "1"
        request = Request(url, data=json.dumps(payload).encode(), headers=headers)
        with urlopen(request, timeout=16) as response:
            if response.geturl() != url or "no-store" not in response.headers.get("Cache-Control", "").lower():
                raise RuntimeError("Tina preview redirected or allowed caching")
            return response.read().decode()

    initial = render({}, prime=True)
    match = re.search(r'data-tina-form="([^"]+)"', initial)
    if not match or "data-tina-primary" not in initial:
        raise RuntimeError("Tina preview did not provide an editable home form")
    form_id = json.loads(html.unescape(match[1]))["id"]
    marker = "preview-" + uuid.uuid4().hex
    draft = {"sections": [{"_template": "hero", "titleFirst": marker}]}
    rendered = render({form_id: {"home": draft}})
    if marker not in rendered or marker.encode() in fetch(ROOT + "/")[1]:
        raise RuntimeError("Tina preview failed to isolate or render an unsaved change")
    print("Tina home form and isolated, unsaved live preview verified.", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", action="store_true", help="Also test the independently hosted preview Worker")
    args = parser.parse_args()
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        checks = [
            pool.submit(check_certificate, SITE, SITE),
            pool.submit(check_certificate, ORIGIN, SITE),
            pool.submit(check_certificate, ORIGIN, f"www.{SITE}"),
            pool.submit(check_public_content),
        ]
        if args.preview:
            checks.append(pool.submit(check_home_preview))
        failures = [str(task.exception()) for task in checks if task.exception() is not None]
    if failures:
        raise SystemExit("\n".join(failures))
