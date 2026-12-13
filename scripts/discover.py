"""Collect unverified editorial leads. Does not update the public catalog."""

import argparse
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from http.client import HTTPException
import json
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
import unicodedata
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
FEEDS = {
    "OpenAI": "https://openai.com/news/rss.xml",
    "Google": "https://blog.google/innovation-and-ai/technology/ai/rss/",
    "Google Workspace": "https://workspaceupdates.googleblog.com/feeds/posts/default?alt=atom&redirect=false",
    "GitHub": "https://blog.github.com/changelog/feed/",
    "Cursor": "https://cursor.com/changelog/rss.xml",
}
MAX_BYTES = 2 * 1024 * 1024
PER_FEED = 20
CHINA = timezone(timedelta(hours=8))
AI_TOPIC = re.compile(r"\b(ai|agentic|agents?|copilot|gemini|notebooklm|mcp|gpt|claude|codex)\b", re.I)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def download(publisher):
    request = Request(FEEDS[publisher], headers={
        "User-Agent": "AI-CatchUp/1.0 (updates)",
        "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml",
        "Accept-Encoding": "identity",
    })
    with build_opener(NoRedirect).open(request, timeout=12) as response:
        if response.status != 200 or response.headers.get("Content-Encoding", "identity") != "identity":
            raise ValueError("unexpected HTTP response")
        return response.read(MAX_BYTES + 1)


def article_url(publisher, raw):
    if not raw or len(raw) > 1024 or any(ch.isspace() or not ch.isprintable() for ch in raw):
        return None
    try:
        parts = urlsplit(raw)
    except ValueError:
        return None
    # Exact authority also rejects credentials, ports, subdomains and lookalikes.
    if parts.scheme != "https" or parts.netloc != urlsplit(FEEDS[publisher]).netloc:
        return None
    if not re.fullmatch(r"/[a-zA-Z0-9_./~-]+", parts.path):
        return None
    if any(segment in ("", ".", "..") for segment in parts.path[1:].removesuffix("/").split("/")):
        return None
    return f"https://{parts.netloc}{parts.path}"


def parse_feed(publisher, raw):
    if len(raw) > MAX_BYTES:
        raise ValueError("oversize")
    xml = raw.decode("utf-8-sig")
    if "\0" in xml or "<!DOCTYPE" in xml or "<!ENTITY" in xml:
        raise ValueError("unsupported XML")
    root = ET.fromstring(xml)
    if root.tag == "rss":
        items = root.findall("channel/item")
        atom = False
    elif root.tag == "{http://www.w3.org/2005/Atom}feed":
        items = root.findall("{*}entry")
        atom = True
    else:
        raise ValueError("unrecognized feed")
    rows = []
    for item in items:
        title = " ".join((item.findtext("{*}title") or "").split())
        if not title or len(title) > 220 or any(
            ch in "<>" or unicodedata.category(ch).startswith("C") for ch in title
        ):
            continue
        if atom:
            link = next((node.get("href") for node in item.findall("{*}link")
                         if node.get("rel", "alternate") == "alternate"), None)
            stamp = item.findtext("{*}published") or item.findtext("{*}updated")
        else:
            link, stamp = item.findtext("link"), item.findtext("pubDate")
        url = article_url(publisher, link)
        if not url or not stamp:
            continue
        try:
            stamp = stamp.strip()
            published = (datetime.fromisoformat(stamp.replace("Z", "+00:00"))
                         if atom else parsedate_to_datetime(stamp))
        except (ValueError, OverflowError, TypeError, IndexError):
            continue
        if published.tzinfo:
            rows.append((published, {"publisher": publisher, "title": title,
                                     "date": published.date().isoformat(), "source": url}))
    if not rows:
        raise ValueError("no valid entries")
    return rows, len(items) - len(rows)


def catalog_urls():
    urls = set()
    for path in (ROOT / "data").glob("*.json"):
        if path.name == "edition.json":
            continue
        for row in json.loads(path.read_text(encoding="utf-8")):
            url = urlsplit(row["source"])
            urls.add(url._replace(query="", fragment="").geturl().rstrip("/"))
    return urls


def discover(now, days, known, fetch=download):
    end = now.astimezone(CHINA).date()
    start = end - timedelta(days=days - 1)
    results, statuses = [], {}
    seen = set(known)
    for publisher in FEEDS:
        try:
            rows, rejected = parse_feed(publisher, fetch(publisher))
        except (OSError, HTTPException, ValueError, ET.ParseError, LookupError) as error:
            # Never copy remote error messages, requests or local paths into logs/artifacts.
            statuses[publisher] = {"status": "failed", "error": type(error).__name__}
            continue
        count = 0
        for published, row in sorted(rows, key=lambda pair: pair[0], reverse=True):
            if published > now or not start <= published.date() <= end:
                continue
            if publisher in ("Google Workspace", "GitHub") and not AI_TOPIC.search(row["title"]):
                continue
            key = row["source"].rstrip("/")
            if key in seen:
                continue
            seen.add(key)
            results.append(row)
            count += 1
            if count == PER_FEED:
                break
        statuses[publisher] = {"status": "ok", "valid": len(rows),
                               "rejected": rejected, "selected": count}
    results.sort(key=lambda row: row["date"], reverse=True)
    return {"reviewRequired": True, "generatedAt": now.isoformat(),
            "fromDate": start.isoformat(), "throughDate": end.isoformat(),
            "feeds": statuses, "candidates": results}


def save(report):
    directory = ROOT / "candidates"
    directory.mkdir(exist_ok=True)
    if directory.resolve() != directory:
        raise OSError("invalid output directory")
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=directory,
                            suffix=".json", delete=False) as file:
        json.dump(report, file, ensure_ascii=False, indent=2)
        file.write("\n")
    Path(file.name).replace(directory / "latest.json")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--days", type=int, default=30, help="Calendar days to review (1-366)")
    args = parser.parse_args()
    if not 1 <= args.days <= 366:
        parser.error("--days must be between 1 and 366")
    try:
        report = discover(datetime.now(timezone.utc), args.days, catalog_urls())
        save(report)
    except (OSError, ValueError, KeyError, TypeError):
        print("Failed to read the catalog or write candidates/latest.json.")
        return 1
    for publisher, status in report["feeds"].items():
        print(publisher, status)
    print(len(report["candidates"]), "unverified leads in candidates/latest.json")
    return 0 if any(s["status"] == "ok" for s in report["feeds"].values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
