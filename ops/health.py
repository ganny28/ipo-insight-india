"""Read-only checks for the deployed public dashboard."""
import concurrent.futures as futures
import datetime as dt
import json
import os
from pathlib import Path
import sys
import time
import urllib.parse
import urllib.request

MAIN = "ipoinsight.hexname.com"
WWW = "www." + MAIN
UTC = dt.timezone.utc
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
ASSETS = ("index.html", "reader.js", "app.js", "style.css", "install.js", "sw.js", "manifest.webmanifest", "icon.svg")

def trusted(url):
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme != "https" or parsed.netloc not in (MAIN, WWW):
        raise ValueError("Unexpected redirect. Check domain and HTTPS settings.")

class Secure(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        trusted(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def fetch(host, path):
    url = "https://" + host + "/" + ("" if path == "index.html" else path)
    req = urllib.request.Request(url, headers={"Cache-Control":"no-cache"})
    with urllib.request.build_opener(Secure).open(req, timeout=12) as response:
        trusted(response.url)
        if response.status != 200:
            raise ValueError("Expected HTTP 200")
        return response.read(8000001)

def validate(data, now):
    data = data.strip()
    if not data.startswith(b"window.IPO_DATA=") or not data.endswith(b";"):
        raise ValueError("Invalid data file")
    feed = json.loads(data[16:-1])
    if len(feed["snapshot"]["rows"]) < 39 or len(feed["research"]["rows"]) < 15:
        raise ValueError("Incomplete dashboard")
    checked = dt.datetime.fromisoformat(feed["snapshot"]["checkedAt"].replace("Z","+00:00"))
    cutoff = now.astimezone(IST) - dt.timedelta(minutes=40)
    due = max(cutoff.replace(hour=h, minute=0, second=0, microsecond=0) - dt.timedelta(days=int(cutoff.hour<h)) for h in (10,13,16))
    if checked < due or checked > now + dt.timedelta(minutes=5):
        raise ValueError("Calendar outside refresh window. Check source availability.")
    return checked

def check(item):
    host, path = item
    try:
        actual = fetch(host, path)
        expected = Path("docs",path).read_bytes()
        if path == "data.js":
            now = dt.datetime.now(UTC)
            if validate(actual, now) < validate(expected, now):
                raise ValueError("Published data behind saved snapshot")
        elif not expected or actual != expected:
            raise ValueError("Asset differs from deployment. Check Pages build.")
    except Exception as exc:
        return f"{host}/{path} {type(exc).__name__} {str(exc)[:150]}"

def scan():
    pending = [(MAIN,p) for p in (*ASSETS,"data.js")] + [(WWW,"index.html"),(WWW,"data.js")]
    for delay in (0,12,24):
        if delay:
            time.sleep(delay)
        with futures.ThreadPoolExecutor(6) as pool:
            failures = {k:v for k,v in zip(pending,pool.map(check,pending)) if v}
        if not failures:
            break
        pending = list(failures)
        for message in failures.values():
            print("Probe failed",message,flush=True)
    return failures

if __name__ == "__main__":
    errors = scan()
    repair = any(host == MAIN for host,path in errors)
    if "GITHUB_OUTPUT" in os.environ:
        with open(os.environ["GITHUB_OUTPUT"],"a") as f:
            print("repair="+str(repair).lower(),file=f)
    if not errors:
        print("Both HTTPS addresses, assets and calendar verified.")
    elif not repair and os.getenv("GITHUB_EVENT_NAME") == "schedule" and dt.datetime.now(IST).hour != 10 and "--detect" in sys.argv:
        print("::warning::www is unavailable. Primary site healthy. Persistent www-only failures are escalated during the 10 AM IST check.")
    elif "--detect" not in sys.argv or not repair:
        sys.exit("Check failed. For www-only failures check HexName CNAME, GitHub Pages DNS and certificate. For feed failures inspect refresh logs.")
