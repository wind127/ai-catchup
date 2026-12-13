"""Deterministic RSS/Atom fixtures, no network or repository writes."""

from datetime import datetime, timezone
from io import StringIO
import json
import unittest
from unittest.mock import MagicMock, patch

from scripts import discover as leads


NOW = datetime(2026, 12, 12, 17, tzinfo=timezone.utc)  # Dec 13 in China
DATE = "Sat, 12 Dec 2026 16:00:00 GMT"


def item(url="https://openai.com/index/example/", title="Example", date=DATE):
    return f"<item><title>{title}</title><link>{url}</link><pubDate>{date}</pubDate></item>"


def rss(*items):
    return ("<rss><channel>" + "".join(items) + "</channel></rss>").encode()


def collect(fixtures, days=2, known=()):
    def fetch(publisher):
        if publisher not in fixtures:
            raise TimeoutError("PRIVATE LOCAL DETAILS")
        return fixtures[publisher]
    return leads.discover(NOW, days, known, fetch)


class DiscoveryTests(unittest.TestCase):
    def test_atom_uses_alternate_and_original_publication_date(self):
        atom = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry>
          <title> Gemini   &amp; Sheets </title>
          <link rel="self" href="https://workspaceupdates.googleblog.com/feed"/>
          <link rel="alternate" href="https://workspaceupdates.googleblog.com/2026/example.html"/>
          <published>2026-12-12T07:15:00-08:00</published>
          <updated>2026-12-13T01:00:00+08:00</updated>
        </entry></feed>"""
        result = collect({"Google Workspace": atom})
        self.assertEqual(result["candidates"], [{
            "publisher": "Google Workspace", "title": "Gemini & Sheets",
            "source": "https://workspaceupdates.googleblog.com/2026/example.html",
            "date": "2026-12-12",
        }])

    def test_calendar_cutoff_and_time_zone(self):
        feed = rss(item(), item("https://openai.com/old", date="Fri, 11 Dec 2026 23:59:59 GMT"),
                   item("https://openai.com/today", date="Sun, 13 Dec 2026 00:20:00 +0800"),
                   item("https://openai.com/future", date="Sat, 12 Dec 2026 17:01:00 GMT"),
                   item("https://openai.com/nozone", date="Sat, 12 Dec 2026 12:12:00"),
                   item("https://openai.com/broken", date="no date"))
        result = collect({"OpenAI": feed})
        self.assertEqual(result["throughDate"], "2026-12-13")
        self.assertEqual(result["fromDate"], "2026-12-12")
        self.assertEqual([r["date"] for r in result["candidates"]], ["2026-12-13", "2026-12-12"])
        self.assertEqual(result["feeds"]["OpenAI"]["rejected"], 2)

    def test_canonical_urls_deduplicate_catalog_and_feed(self):
        result = collect({"OpenAI": rss(item(), item("https://openai.com/index/example?x=1"),
                                        item("https://openai.com/b#hello"),
                                        item("https://openai.com/b/?utm_source=example"))},
                         known={"https://openai.com/index/example"})
        self.assertEqual([c["source"] for c in result["candidates"]], ["https://openai.com/b"])

    def test_only_same_origin_https_article_paths(self):
        for raw in ("http://openai.com/a", "https://openai.com.evil.invalid/a",
                    "https://evil@openai.com/a", "https://openai.com:444/a", "https://openai.com/..",
                    "https://openai.com/%0a", "https://openai.com/a\\b", "https://openai.com//a",
                    "https://openai.com/a\nb", "javascript:alert(1)", "https://[", "//openai.com/a"):
            with self.subTest(raw=raw):
                self.assertIsNone(leads.article_url("OpenAI", raw))

    def test_reject_markup_hidden_characters_and_excessive_titles(self):
        feed = rss(item(), item(title="&lt;img src=x&gt;"), item(title="bad&#x202E;title"),
                   item(title="T" * 221))
        self.assertEqual(collect({"OpenAI": feed})["feeds"]["OpenAI"]["rejected"], 3)

    def test_unsafe_or_unreadable_xml_isolated(self):
        clean = rss(item())
        for body in (b"<!DOCTYPE rss>" + clean, clean.decode().encode("utf-16"),
                     b"<html/>", b"<rss>", b" " * (leads.MAX_BYTES + 1), b"\xff"):
            with self.subTest(size=len(body)):
                result = collect({"OpenAI": body})
                self.assertEqual(result["feeds"]["OpenAI"]["status"], "failed")
                self.assertEqual(result["candidates"], [])

    def test_fetch_is_bounded_and_refuses_redirects(self):
        response = MagicMock(status=200, headers={})
        with patch.object(leads, "build_opener") as opener:
            request = opener.return_value.open
            request.return_value.__enter__.return_value = response
            leads.download("OpenAI")
            opener.assert_called_once_with(leads.NoRedirect)
            self.assertIsNone(leads.NoRedirect().redirect_request(None))
            self.assertEqual(request.call_args.args[0].full_url, leads.FEEDS["OpenAI"])
            self.assertGreater(request.call_args.kwargs["timeout"], 0)
            response.read.assert_called_once_with(leads.MAX_BYTES + 1)

    def test_limit_per_feed_and_mixed_topic_filter(self):
        result = collect({
            "OpenAI": rss(*(item(f"https://openai.com/x{i}") for i in range(65))),
            "GitHub": rss(item("https://blog.github.com/misc", "Maintenance"),
                          item("https://blog.github.com/copilot", "Copilot in Desktop")),
        })
        self.assertEqual(len(result["candidates"]), leads.PER_FEED + 1)
        self.assertEqual(result["feeds"]["GitHub"]["selected"], 1)

    def test_failures_do_not_leak_details_or_suppress_valid_results(self):
        result = collect({"OpenAI": rss(item())})
        self.assertEqual(len(result["candidates"]), 1)
        self.assertEqual(result["feeds"]["Cursor"]["status"], "failed")
        self.assertNotIn("PRIVATE", json.dumps(result))
        self.assertTrue(result["reviewRequired"])

    def test_healthy_feed_without_recent_items(self):
        report = collect({"OpenAI": rss(item())}, days=1)
        self.assertEqual(report["candidates"], [])
        self.assertEqual(report["feeds"]["OpenAI"]["status"], "ok")

    def test_total_outage_writes_diagnostic_and_fails_job(self):
        report = collect({})
        with patch.object(leads, "discover", return_value=report), patch.object(leads, "save") as save, \
             patch("sys.argv", ["discover.py"]), patch("sys.stdout", new_callable=StringIO) as stdout:
            self.assertEqual(leads.main(), 1)
            save.assert_called_once_with(report)
            self.assertNotIn("PRIVATE", stdout.getvalue())
