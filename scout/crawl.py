"""The local half of the scout: crawl official sites, clean the pages, rank them, cut out the
useful passages. No model and no paid service is used here. One JSON job on standard input,
one JSON answer on standard output. Run by scout/local.mjs."""
import asyncio, datetime, hashlib, html, ipaddress, json, os, re, socket, sqlite3, subprocess, sys, unicodedata, warnings
from urllib.parse import urljoin, urlsplit, urlencode, parse_qsl
warnings.filterwarnings("ignore")
import certifi
os.environ.setdefault("SSL_CERT_FILE", certifi.where())   # without this every certificate check fails
import scrapy, trafilatura
from lxml import html as lx
from scrapy.crawler import CrawlerProcess
from scrapy.exceptions import IgnoreRequest
from scrapy.http import HtmlResponse, Response
from scrapy.robotstxt import ProtegoRobotParser

AGENT = "rules-scout/0.1"
fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s or "") if not unicodedata.combining(c)).lower()
site = lambda h: re.sub(r"^www\.", "", (h or "").lower())
digest = lambda t: hashlib.sha256(t.encode()).hexdigest()[:16]
under = lambda host, ends: any(host == d or host.endswith("." + d) for d in ends)
stems = lambda words: sorted({w[:7] for x in words for w in re.split(r"[^\w]+", fold(x)) if len(w) > 3})
# A search term of several words counts only when all of its words are there: "road accident" is not "road".
terms = lambda words: sorted({t for x in words for t in [tuple(w[:7] for w in re.split(r"[^\w]+", fold(x)) if len(w) > 2)] if t})
hits = lambda text, ts: sum(all(w in text for w in t) * (2 if len(t) > 1 else 1) for t in ts)
bare = lambda u: re.sub(r"[?#].*$", "", u).rstrip("/")

MONEY = r"(?:[£€$¥₹₦₱]|\b(?:rs|ksh|kshs|eur|usd|inr|zar|nzd|kes|aud|cad|chf|r|rm|tsh|ush)\b\.?)\s?\d|\d[\d.,  ]*\s?(?:€|£|₹|euros?|dollars?|rupees|shillings|francs?|reais|pesos)"
TIME = r"\b\d{1,3}\s?(?:days?|weeks?|months?|years?|jours?|semaines?|mois|ans?|tagen?|wochen?|monaten?|jahren?|d[ií]as?|semanas?|mes(?:es)?|a[nñ]os?|dias?|m[eê]s|anos?|दिन|महीने|वर्ष)\b"
facts_in = lambda t: len(re.findall(MONEY, t, re.I)) + len(re.findall(TIME, t, re.I))
SKIP = re.compile(r"/(?:search|recherche|sitemap|privacy|notices|news|archive|statistics|consultations|bills?|press|media|tenders?|procurement|careers?|jobs?|vacanc\w*|events?|blog|login|signin|register|cart|gallery|speeches|print|actualites|noticias)(?:[/?.-]|$)|\.(?:jpe?g|png|gif|svg|zip|rar|docx?|xlsx?|pptx?|mp[34]|css|js|ics|xml|rss)(?:\?|$)|^mailto|^tel|[?&](?:share|print|replytocom)=", re.I)
BLOCK = "p div li ul ol tr table section article h1 h2 h3 h4 h5 h6 br dt dd dl header footer main summary details".split()


def visible(tree):
    """Page text with a line per block. Elements hidden by their own style are dropped: a page can hide orders for an AI there."""
    for e in tree.xpath("//script|//style|//noscript|//template|//svg|//nav|//head|//iframe|//comment()"):
        if e.getparent() is not None: e.drop_tree()
    for e in tree.xpath("//*[@style]"):
        if re.search(r"display:\s*none|visibility:\s*hidden|font-size:\s*0(?!\.?[1-9])|opacity:\s*0(?!\.)", e.get("style"), re.I) and not e.xpath(".//p|.//li|.//table") and e.getparent() is not None: e.drop_tree()
    return tree


def body_text(tree):
    for e in tree.iter(*BLOCK): e.text = "\n" + (e.text or ""); e.tail = "\n" + (e.tail or "")
    for e in tree.iter("td", "th"): e.tail = " | " + (e.tail or "")
    return tidy("".join(tree.itertext()))


tidy = lambda t: re.sub(r" ?\n ?(?:\n ?)*", "\n", re.sub(r"[^\S\n]+", " ", t or "")).strip()


def clean(raw):
    """Main text without menus and banners. If cleaning lost the figures, the whole page is used instead."""
    try: tree = visible(lx.fromstring(raw))
    except Exception: return "", False
    source = lx.tostring(tree, encoding="unicode")
    main = tidy(trafilatura.extract(source, include_tables=True, include_comments=False, favor_recall=True) or "")
    whole = body_text(tree)
    lost = len(main) < 200 or facts_in(main) < 0.7 * facts_in(whole)
    return (whole, True) if lost else (main, False)


class Robots(ProtegoRobotParser):
    """robots.txt, plus the newer Content-Signal line with which a site can say no to AI reading."""
    def __init__(self, body, spider):
        super().__init__(body, spider)
        groups, agents, open_ = [], [], False
        for line in body.decode("utf8", "ignore").splitlines():
            k, _, v = line.split("#")[0].partition(":"); k, v = k.strip().lower(), v.strip().lower()
            if k == "user-agent": agents = (agents if open_ else []) + [v]; open_ = True
            elif k: open_ = False
            if k == "content-signal" and "*" in agents and re.search(r"ai-input\s*=\s*no", v): groups.append(v)
        self.no_ai = bool(groups)
    def allowed(self, url, user_agent): return not self.no_ai and super().allowed(url, user_agent)


class Guard:
    """Stands in front of every request, redirects and robots.txt included."""
    def __init__(self, crawler): Scout.guard = self; self.crawler, self.hosts, self.by_curl = crawler, {}, set()
    @classmethod
    def from_crawler(cls, crawler): return cls(crawler)
    def private(self, host):
        try: return any(not ipaddress.ip_address(a[4][0].split("%")[0]).is_global for a in socket.getaddrinfo(host, 443))
        except OSError: return None
    async def process_request(self, request):
        s, u = self.crawler.spider, urlsplit(request.url)
        if not s.kind(u.hostname) or (u.port not in (None, 443) and not s.job.get("allow_private")): raise IgnoreRequest("not a confirmed official site")
        if s.job.get("allow_private"): return None
        if u.scheme != "https": return request.replace(url=request.url.replace("http:", "https:", 1), dont_filter=True)
        if u.hostname not in self.hosts: self.hosts[u.hostname] = await asyncio.to_thread(self.private, u.hostname)
        if self.hosts[u.hostname] is None: raise IgnoreRequest("the address does not exist")
        if self.hosts[u.hostname]: raise IgnoreRequest("points to a private network")
        if u.hostname in self.by_curl: return await asyncio.to_thread(self.curl, request)
    def process_exception(self, request, exception):
        # Some official sites send an incomplete certificate chain. The curl that comes with macOS
        # finds the missing part and still verifies the site. Verification is never turned off.
        text = repr(exception) + repr(getattr(exception, "reasons", ""))
        if re.search("certificate|SSL|TLS", text, re.I) and not request.meta.get("curl"):
            self.by_curl.add(urlsplit(request.url).hostname)
            return request.replace(dont_filter=True, meta={**request.meta, "curl": True})
    def curl(self, request):
        done = subprocess.run(["curl", "-q", "-s", "-i", "--compressed", "--proto", "=https", "--max-time", "20", "--max-filesize", "8000000", "-A", AGENT, "--", request.url], capture_output=True)
        if done.returncode: raise IgnoreRequest("the site's certificate could not be verified")
        head, _, body = done.stdout.partition(b"\r\n\r\n"); lines = head.decode("latin1").split("\r\n")
        headers = {k.strip(): v.strip() for k, _, v in (l.partition(":") for l in lines[1:]) if k.lower() not in ("content-encoding", "transfer-encoding", "content-length")}
        kind = HtmlResponse if "html" in headers.get("Content-Type", headers.get("content-type", "")) else Response
        return kind(request.url, status=int(lines[0].split()[1]), headers=headers, body=body, request=request)


class Scout(scrapy.Spider):
    name, last = "scout", None
    def __init__(self, job, out):
        Scout.last = self
        self.job, self.out, self.pages, self.linked, self.asked, self.maps = job, out, {}, {}, set(), set()
        self.listed, self.wanted = set(job.get("listed", [])), set(job.get("wanted", []))
        self.want = terms([w for e, ws in job.get("words", {}).items() if e != "rules" for w in ws]); self.menu = stems(job.get("menu", [])); self.home = {site(urlsplit(u).hostname) for u in job["urls"]}; self.follow = job.get("follow", True)
    def kind(self, host):
        host = (host or "").lower()
        if under(host, self.job.get("government", [])): return "government"
        return "listed" if under(site(host), self.listed) else None
    def refuse(self, url, why): self.out["refused"].append({"url": url, "why": str(why)[:160]})
    async def start(self):
        for u in self.job["urls"]: yield scrapy.Request(u, self.page, errback=self.failed, priority=100, meta={"seed": True}, dont_filter=True)
    def failed(self, f):
        if f.request.meta.get("seed") or f.request.meta.get("strong"): self.refuse(f.request.url, f.value.args[0] if f.check(IgnoreRequest) and f.value.args else (f"answered {f.value.response.status}" if hasattr(f.value, "response") else f.type.__name__) if not f.check(IgnoreRequest) or f.value.args else "the site asks robots not to read this")
    def score(self, text): t = fold(text); return hits(t, self.want) + min(2, sum(w in t for w in self.menu)) * 0.5
    def ask(self, url, words, depth, bonus=0, parent=0):
        url = re.sub(r"[?&](?:step-by-step-nav|utm_\w+|fbclid|gclid)=[^&]*", "", url); host = urlsplit(url).hostname or ""
        if not url.startswith("http") or SKIP.search(url) or not self.kind(host) or (urlsplit(url).port not in (None, 443) and not self.job.get("allow_private")): return None
        s = self.score(words + " " + url) + bonus; h = site(host)
        # Outside the sites we came for, only links that clearly fit are followed.
        away = h not in self.home and h not in self.linked
        if (not s and not parent and depth > 1) or (away and s < 2): return None
        key = bare(url) + "?" + urlsplit(url).query
        if key in self.asked: return None
        self.asked.add(key)
        # Best first. Pages for the public tend to have short addresses; long ones are mostly archives.
        far = max(0, urlsplit(url).path.strip("/").count("/") - 1) * 3 + 8 * url.lower().endswith(".pdf")
        return scrapy.Request(url, self.page, errback=self.failed, priority=int(min(s, 5) * 8 + parent * 6 - depth - 15 * away - (0 if s else 25) - far), meta={"strong": s > 2, "deep": depth})
    def page(self, r):
        kind, depth = self.kind(urlsplit(r.url).hostname), r.meta.get("deep", 0)
        self.asked.add(bare(r.url) + "?" + urlsplit(r.url).query)
        mime = (r.headers.get("Content-Type") or b"").decode("latin1").lower()
        if r.body[:5] == b"%PDF-":
            done = subprocess.run(["pdftotext", "-layout", "-l", "60", "-", "-"], input=r.body, capture_output=True, timeout=20)
            text, whole, title, lang, links = tidy(done.stdout.decode("utf8", "ignore")), False, r.url.rsplit("/", 1)[-1], "", []
            m = re.search(rb"/ModDate\s*\(D:(\d{4})(\d\d)(\d\d)", r.body); dated = b"-".join(m.groups()).decode() if m else None
        elif isinstance(r, HtmlResponse) or "html" in mime:
            if not isinstance(r, HtmlResponse): r = HtmlResponse(r.url, body=r.body, headers=r.headers, request=r.request)
            text, whole = clean(r.text); title = tidy(html.unescape(r.xpath("string(//title)").get() or "")).replace("\n", " "); lang = (r.xpath("//html/@lang").get() or "")[:5]
            links = [(urljoin(r.url, a.attrib["href"].strip()).split("#")[0], " ".join(a.xpath(".//text()").getall())) for a in r.css("a[href]") if not re.match(r"\s*(?:javascript|mailto|tel|data):", a.attrib["href"], re.I)]
            days = re.findall(r"(?:dateModified|modified_time|updated_at|dcterms\.modified|last-modified)[\"'\s:=]*(?:content=)?[\"']?\s*(\d{4}-\d\d-\d\d)", r.text, re.I); dated = max(days) if days else None
        else: return
        if len(text) >= 200: self.pages[r.url] = {"url": r.url, "title": title[:200], "lang": lang, "dated": dated, "text": text, "whole": whole, "kind": kind, "hash": digest(text), "pdf": r.body[:5] == b"%PDF-", "asked": r.meta.get("redirect_urls", [r.url])[0]}
        elif r.meta.get("seed"): self.refuse(r.url, "no readable text (it may need a browser)")
        if not self.follow: return
        # Focused crawling: links on a page about our subject are worth more than links on a general page.
        parent = min(3, self.score(title + " " + urlsplit(r.url).path))
        for url, words in links:
            h = site(urlsplit(url).hostname)
            # A government page linking to a body the model named is a second, separate sign that the body is real.
            if kind == "government" and h in self.wanted and not self.kind(h):
                self.listed.add(h); self.linked[h] = r.url
                yield scrapy.Request(f"https://{h}/", self.page, errback=self.failed, priority=80, meta={"seed": True})
            part = bare(url).startswith(bare(r.url) + "/") and depth > 0
            q = self.ask(url, words, depth + 1, 3 if part else 0, parent)
            if q: yield q
        root = f"{urlsplit(r.url).scheme}://{urlsplit(r.url).netloc}"
        if isinstance(r, HtmlResponse) and root not in self.maps:
            self.maps.add(root)
            yield scrapy.Request(root + "/sitemap.xml", self.site_map, errback=lambda f: None, priority=60)
            for form in r.xpath("//form[not(translate(@method,'POST','post')='post')]"):
                name = form.xpath(".//input[@type='search' or @name='s' or @name='q' or @name='query' or @name='search' or @name='keys' or @name='keywords' or @name='searchword']/@name").get(); to = urljoin(r.url, form.attrib.get("action", "/"))
                if name and self.kind(urlsplit(to).hostname):
                    for w in self.job.get("searches", [])[:8]: yield scrapy.Request(bare(to) + "?" + urlencode([*parse_qsl(urlsplit(to).query), (name, w)]), self.results, errback=lambda f: None, priority=50)
                    break
    def results(self, r):
        if isinstance(r, HtmlResponse):
            for a in r.css("a[href]"):
                q = self.ask(urljoin(r.url, a.attrib["href"].strip()).split("#")[0], " ".join(a.xpath(".//text()").getall()), 1, 2)
                if q: yield q
    def site_map(self, r):
        locs = re.findall(r"<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)", r.text if hasattr(r, "text") else r.body.decode("utf8", "ignore"))
        if locs and all(re.search(r"\.xml(\?|$)", u) for u in locs) and not r.meta.get("child"):
            for u in sorted(locs, key=self.score, reverse=True)[:5]: yield scrapy.Request(u, self.site_map, errback=lambda f: None, priority=55, meta={"child": True})
            return
        for u in sorted((u for u in map(html.unescape, locs) if self.score(u)), key=lambda u: (self.score(u), -len(u)), reverse=True)[:25]:
            q = self.ask(u, "", 3)
            if q: yield q


def join_guides(pages):
    """A guide split over several addresses (/x, /x/eligibility, /x/how-to-claim) becomes one document."""
    by, used, docs = {bare(p["url"]): p for p in pages}, set(), []
    for base in sorted(by, key=len):
        if base in used: continue
        kids = [k for k in by if k.startswith(base + "/") and "/" not in k[len(base) + 1:] and k not in used] if len(urlsplit(base).path) > 1 else []
        parts = [by[base], *([by[k] for k in kids] if 2 <= len(kids) <= 8 else [])]
        used |= {bare(p["url"]) for p in parts}
        docs.append({**by[base], "text": "\n\n".join(p["text"] for p in parts), "dated": max([p["dated"] for p in parts if p["dated"]], default=None), "parts": [{"url": p["url"], "hash": p["hash"]} for p in parts]})
    return docs


def passages(text, size=700):
    out, now = [], ""
    for line in text.split("\n"):
        for piece in [line[i:i + 1500] for i in range(0, len(line), 1500)] or [""]:
            if now and len(now) + len(piece) > size: out.append(now); now = ""
            now += ("\n" if now else "") + piece
    return out + ([now] if now else [])


COMMON = {"en": "the and for with you are this that from your", "fr": "les des une est pour dans vous sur par avec", "it": "della che per una con sono del gli nel alla", "es": "los las una para por con del que como sus", "de": "der die und das ist für mit von den ein", "pt": "dos das uma para por com não que são pelo", "nl": "het een van voor met zijn niet dat aan wordt"}
def tongue(text):
    """Which of a few languages a page is really in. A site's own label is often wrong on its translated pages."""
    words = re.findall(r"[^\W\d_]+", text[:6000].lower()); n = {l: sum(w in c.split() for w in words) for l, c in COMMON.items()}
    top = max(n, key=n.get); return top if n[top] > 0.05 * max(1, len(words)) else None


THIS_YEAR = datetime.date.today().year
DULL = re.compile(r"annual.?report|strategic.?plan|webinar|tender|nomination|newsletter|service.?charter|fringe.?benefit|rapport.?annuel|informe.?anual|\btax\b", re.I)
def year_of(d):
    """The year a page was written: from the page itself, else from its address (/2017-05/)."""
    m = re.match(r"\d{4}", d.get("dated") or "") or re.search(r"(?<=/)20[0-3]\d(?=[-/_])", d["url"]); return int(m.group()) if m else None
def fit(d):
    y = year_of(d); return worth(d["text"]) * (0.3 if DULL.search(d["title"] + " " + urlsplit(d["url"]).path) else 1) * (0.6 if y and y < THIS_YEAR - 3 else 1)


def worth(text):
    """How likely a page states a rule and is not a menu: it gives figures or limits, and it has real sentences."""
    n, lines = facts_in(text), [l for l in text.split("\n") if l]
    return (0.3 if n == 0 else 0.7 if n == 1 else 1) * (0.4 if sum(len(l) for l in lines if len(l) > 60) < 0.35 * len(text) else 1) * (0.5 if len(text) > 80_000 else 1)


def rank(docs, job, room=9000):
    """Full-text search with BM25 inside SQLite, then a push for passages that state money or time limits."""
    db = sqlite3.connect(":memory:"); db.execute("create virtual table p using fts5(doc unindexed, n unindexed, title, body, tokenize='unicode61 remove_diacritics 2')")
    cuts = [passages(d["text"]) for d in docs]
    for i, d in enumerate(docs): db.executemany("insert into p values (?,?,?,?)", [(i, n, d["title"], b) for n, b in enumerate(cuts[i])])
    general, best, score = stems(job["words"].get("rules", [])), {}, {}
    for event, words in job["words"].items():
        mine = terms(words)
        if event == "rules" or not mine: continue
        for i, n, s in db.execute("select doc, n, -bm25(p, 0, 0, 3.0, 1.0) from p where p match ? limit 6000", (" OR ".join(f'"{t[0]}"*' if len(t) == 1 else "NEAR(" + " ".join(f'"{w}"*' for w in t) + ", 6)" for t in mine),)):
            b = fold(cuts[i][n]); s = s * (1 + 0.25 * min(4, facts_in(cuts[i][n])) + 0.1 * sum(w in b for w in general))
            best.setdefault(i, {})[n] = max(best.get(i, {}).get(n, 0), s); score.setdefault(event, {}).setdefault(i, []).append(s)
    chosen, per, near = [], {}, {site(urlsplit(u).hostname) for u in job["urls"]} | set(job.get("listed", [])) | set(job.get("wanted", []))
    order = {e: sorted(((sum(sorted(v, reverse=True)[:3]) * fit(docs[i]) * (1 if site(urlsplit(docs[i]["url"]).hostname) in near else 0.5), i) for i, v in by.items()), reverse=True) for e, by in score.items()}
    seen = set()
    for place in range(max(map(len, order.values()), default=0)):   # take turns between death, crash and hospital
        for e, l in order.items():
            if place < len(l) and l[place][1] not in chosen and len(chosen) < job.get("read", 18):
                i = l[place][1]; h = site(urlsplit(docs[i]["url"]).hostname)
                if per.get(h, 0) < job.get("per_site_read", 7) and docs[i]["hash"] not in seen: chosen.append(i); seen.add(docs[i]["hash"]); per[h] = per.get(h, 0) + 1
    out = []
    for i in chosen:
        d, c = docs[i], cuts[i]; whole = len(d["text"]) <= room
        if not whole:
            keep, size = {0}, len(c[0])
            for n in sorted(best[i], key=best[i].get, reverse=True):
                for m in (n, n + 1, n - 1):   # neighbours, so that an exception next to a rule is not lost
                    if 0 <= m < len(c) and m not in keep and size + len(c[m]) <= room: keep.add(m); size += len(c[m])
            shown = "".join(("\n" if n - 1 in keep or not n else "\n[...]\n") + c[n] for n in sorted(keep)).strip()
        out.append({**{k: v for k, v in d.items() if k != "text"}, "text": d["text"] if whole else shown, "cut": not whole, "year": year_of(d), "full_length": len(d["text"]), "score": round(max(best[i].values()), 2)})
    return out


def main():
    job = json.load(sys.stdin); out = {"refused": []}
    seconds = job.get("seconds", 60)
    settings = {"USER_AGENT": AGENT, "ROBOTSTXT_OBEY": True, "ROBOTSTXT_PARSER": Robots, "DOWNLOAD_VERIFY_CERTIFICATES": True, "LOG_LEVEL": "CRITICAL", "TELNETCONSOLE_ENABLED": False, "COOKIES_ENABLED": False,
        "DOWNLOAD_HANDLERS": {"file": None, "ftp": None, "s3": None, "data": None}, "DOWNLOADER_MIDDLEWARES": {Guard: 580, "scrapy.downloadermiddlewares.offsite.OffsiteMiddleware": None}, "METAREFRESH_ENABLED": False,
        "CONCURRENT_REQUESTS": 16, "CONCURRENT_REQUESTS_PER_DOMAIN": 4, "DOWNLOAD_DELAY": 0.1, "AUTOTHROTTLE_ENABLED": True, "AUTOTHROTTLE_START_DELAY": 0.3, "AUTOTHROTTLE_MAX_DELAY": 2, "AUTOTHROTTLE_TARGET_CONCURRENCY": 4.0,
        "DOWNLOAD_TIMEOUT": 20, "DOWNLOAD_MAXSIZE": 8_000_000, "DOWNLOAD_WARNSIZE": 0, "RETRY_TIMES": 1, "REDIRECT_MAX_TIMES": 5, "DEPTH_LIMIT": 5, "CLOSESPIDER_TIMEOUT": seconds, "CLOSESPIDER_PAGECOUNT": job.get("pages", 300), "MEMUSAGE_ENABLED": True, "MEMUSAGE_LIMIT_MB": 1200}
    if job.get("cache"): settings |= {"HTTPCACHE_ENABLED": True, "HTTPCACHE_DIR": job["cache"], "HTTPCACHE_EXPIRATION_SECS": 86400, "HTTPCACHE_IGNORE_HTTP_CODES": [401, 403, 429, 500, 502, 503, 504]}
    process = CrawlerProcess(settings, install_root_handler=False); crawler = process.create_crawler(Scout)
    process.crawl(crawler, job=job, out=out); process.start()
    s, stats = Scout.last, crawler.stats.get_stats(); pages = list(s.pages.values())
    out |= {"linked": s.linked, "stats": {"by_curl": sorted(Scout.guard.by_curl), "pages": len(pages), "characters": sum(len(p["text"]) for p in pages), "sites": len({site(urlsplit(p["url"]).hostname) for p in pages}), "seconds": round(stats.get("elapsed_time_seconds", 0)), "whole_page_used": sum(p["whole"] for p in pages), "ended": stats.get("finish_reason")}}
    if s.follow and job.get("languages"): pages = [p for p in pages if tongue(p["text"]) in (None, *job["languages"])]
    out["docs"] = rank(join_guides(pages), job) if s.follow else pages
    json.dump(out, sys.stdout, ensure_ascii=False)

if __name__ == "__main__": main()
