#!/usr/bin/env python3
"""Generate static, indexable SEO pages for every printed mushaf page,
surah and juz, plus XML sitemaps and robots.txt.

Run from the repository root:
    python3 tools/generate_seo.py

Outputs:
    page/<n>/index.html          (n = 1..1012 printed page)
    surah/<n>/index.html         (n = 1..114)
    juz/<n>/index.html           (n = 1..30)
    sitemap.xml
    sitemap-images.xml
    robots.txt
    404.html
"""
import json
import html
import os
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://10.com.ly"
TODAY = date.today().isoformat()
OFFSET = 16  # image = printed + 16

def load(name):
    with open(os.path.join(ROOT, "data", name), encoding="utf-8") as f:
        return json.load(f)

PAGES = load("pages.json")
SURAHS = sorted(load("surahs.json"), key=lambda s: s["number"])
JUZ = sorted(load("juz.json"), key=lambda j: j["number"])
TOTAL_PRINTED = len(PAGES) - OFFSET  # 1012

# ----- ranges -------------------------------------------------------------
distinct_starts = sorted({s.get("printedPage") for s in SURAHS if s.get("printedPage")})

def surah_end(start):
    nxt = next((x for x in distinct_starts if x > start), TOTAL_PRINTED + 1)
    return nxt - 1

for s in SURAHS:
    s["_start"] = s.get("printedPage") or 1
    s["_end"] = surah_end(s["_start"])

for i, j in enumerate(JUZ):
    j["_start"] = j.get("printedPage") or 1
    j["_end"] = (JUZ[i + 1].get("printedPage") - 1) if i + 1 < len(JUZ) else TOTAL_PRINTED

def image_for(printed):
    image_no = printed + OFFSET
    return PAGES[image_no - 1] if 1 <= image_no <= len(PAGES) else ""

def surahs_on_page(p):
    return [s for s in SURAHS if s["_start"] <= p <= s["_end"]]

def juz_on_page(p):
    found = JUZ[0]
    for j in JUZ:
        if j["_start"] <= p:
            found = j
    return found

def surah_name(s):
    return s.get("name_en") or s.get("name_ar") or ("Surah %d" % s["number"])

def page_subject(p):
    ss = surahs_on_page(p)
    if not ss:
        return "The Holy Quran"
    names = " & ".join(surah_name(s) for s in ss)
    nums = ", ".join(str(s["number"]) for s in ss)
    return names, nums

# ----- templates ----------------------------------------------------------
CSS = """
:root{--bg:#f6f7f6;--card:#fff;--text:#17211f;--muted:#5b6b67;--accent:#0f766e;--border:#dbe3df}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;line-height:1.65}
header{background:var(--accent);color:#fff;padding:12px 18px}header a{color:#fff;text-decoration:none;font-weight:700}
main{max-width:860px;margin:0 auto;padding:18px 14px 40px}
h1{font-size:1.35rem;line-height:1.35;margin:.4em 0}
h2{font-size:1.05rem;margin:1.4em 0 .4em}
p{margin:.5em 0}.muted{color:var(--muted)}
.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:14px;margin:14px 0;box-shadow:0 2px 10px rgba(0,0,0,.04)}
img.page{display:block;width:100%;height:auto;border:1px solid var(--border);border-radius:6px;background:#fff}
.nav{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
.nav a,.btn{display:inline-block;padding:8px 12px;border:1px solid var(--border);border-radius:9px;background:var(--card);color:var(--accent);text-decoration:none;font-weight:600;font-size:.9rem}
.nav a:hover,.btn:hover{background:#eef7f5}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:6px;margin:10px 0}
.grid a{text-align:center;padding:7px 4px;border:1px solid var(--border);border-radius:7px;background:var(--card);color:var(--text);text-decoration:none;font-size:.8rem}
.grid a:hover{border-color:var(--accent);color:var(--accent)}
.crumb{font-size:.8rem;color:var(--muted);margin-bottom:6px}
footer{max-width:860px;margin:0 auto;padding:18px 14px 40px;color:var(--muted);font-size:.8rem}
footer a{color:var(--accent)}
@media(max-width:520px){h1{font-size:1.15rem}}
"""

def esc(x):
    return html.escape(str(x), quote=True)

def head(title, desc, canonical, image, extra_ld="", og_type="article"):
    return f"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{esc(canonical)}">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="The Holy Quran with English Translation">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(canonical)}">
<meta property="og:image" content="{esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{esc(image)}">
<link rel="icon" href="/favicon.ico">
<style>{CSS}</style>
{extra_ld}
</head>
<body>
<header><a href="/">The Holy Quran with English Translation</a></header>
<main>"""

def foot(extra=""):
    return f"""</main>
<footer>
  <p>{extra} <a href="/">التطبيق التفاعلي</a> · <a href="/sitemap.xml">خريطة الموقع</a></p>
  <p>Maulawi Sher Ali · Khatt-e-Manzoor 2021 · Quran Complex edition page images.</p>
</footer>
</body></html>"""

def jsonld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + "</script>"

def write(path, content):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(content)

# ----- page pages ---------------------------------------------------------
page_urls = []
for p in range(1, TOTAL_PRINTED + 1):
    ss = surahs_on_page(p)
    names, nums = page_subject(p)
    img = image_for(p)
    juz = juz_on_page(p)
    title = f"Page {p} – {names} | The Holy Quran with English Translation"
    desc = (f"Read page {p} of the Holy Quran with English translation"
            f"{' – ' + names if ss else ''}"
            f"{' (chapter ' + nums + ')' if nums else ''}. "
            f"High-resolution mushaf page, free, mobile-friendly. Juz {juz['number']}.")
    canonical = f"{SITE}/page/{p}/"
    ld = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": f"Page {p} – {names}",
        "url": canonical,
        "inLanguage": "ar",
        "description": desc,
        "primaryImageOfPage": {"@type": "ImageObject", "url": img, "name": f"Quran page {p}"},
        "isPartOf": {"@type": "WebSite", "name": "The Holy Quran with English Translation", "url": SITE + "/"},
        "about": {"@type": "Book", "name": "The Holy Quran with English Translation",
                  "author": {"@type": "Person", "name": "Maulawi Sher Ali"},
                  "inLanguage": ["ar", "en"]},
    }
    if len(ss) == 1:
        ld["mainEntity"] = {"@type": "Chapter", "name": surah_name(ss[0]),
                            "alternateName": ss[0].get("name_ar"),
                            "position": ss[0]["number"],
                            "isPartOf": {"@type": "Book", "name": "The Holy Quran"}}

    nav = ['<div class="nav">']
    if p > 1:
        nav.append(f'<a href="/page/{p-1}/" rel="prev">← الصفحة السابقة</a>')
    nav.append(f'<a href="/?page={p}">قراءة تفاعلية</a>')
    if ss:
        nav.append(f'<a href="/surah/{ss[0]["number"]}/">سورة {esc(ss[0].get("name_ar",""))}</a>')
    nav.append(f'<a href="/juz/{juz["number"]}/">الجزء {juz["number"]}</a>')
    if p < TOTAL_PRINTED:
        nav.append(f'<a href="/page/{p+1}/" rel="next">الصفحة التالية →</a>')
    nav.append("</div>")

    surah_links = ""
    if len(ss) > 1:
        surah_links = "<ul>" + "".join(
            f'<li><a href="/surah/{s["number"]}/">سورة {esc(s.get("name_ar",""))} — {esc(surah_name(s))}</a></li>'
            for s in ss) + "</ul>"

    body = f"""
<div class="crumb"><a href="/">الرئيسية</a> › صفحة {p}</div>
<h1>Page {p} — {esc(names)}</h1>
<p class="muted">الصفحة {p} من المصحف · الجزء {juz['number']} · {esc(', '.join(str(s['number']) for s in ss)) if ss else ''}</p>
{''.join(nav)}
<div class="card">
  <img class="page" src="{esc(img)}" width="742" height="1131"
       alt="The Holy Quran with English Translation — page {p} — {esc(names)}"
       loading="eager" fetchpriority="high">
</div>
{surah_links}
<h2>محتوى الصفحة</h2>
<p>تضم هذه الصفحة {esc(names)}{(' (الفصل ' + nums + ')') if nums else ''} من المصحف مع الترجمة الإنجليزية،
وهي ضمن الجزء {juz['number']} (صفحات {juz['_start']}–{juz['_end']}).</p>
<div class="nav">
  <a href="/surah/{ss[0]['number']}/" class="btn">فهرس السورة</a>
  <a href="/juz/{juz['number']}/" class="btn">فهرس الجزء</a>
  <a href="/?page={p}" class="btn">افتح في التطبيق</a>
</div>
"""
    write(f"page/{p}/index.html", head(title, desc, canonical, img, jsonld(ld)) + body + foot())
    page_urls.append(canonical)

# ----- surah pages --------------------------------------------------------
surah_urls = []
for i, s in enumerate(SURAHS):
    start, end = s["_start"], s["_end"]
    img = image_for(start)
    ar = s.get("name_ar", "")
    name = surah_name(s)
    title = f"Surah {name} ({ar}) – The Holy Quran with English Translation"
    desc = (f"Read Surah {name} ({ar}), chapter {s['number']} of the Holy Quran, "
            f"with English translation. {s.get('ayahs','')} verses, pages {start}–{end}.")
    canonical = f"{SITE}/surah/{s['number']}/"
    ld = {
        "@context": "https://schema.org",
        "@type": "Chapter",
        "name": name,
        "alternateName": ar,
        "position": s["number"],
        "url": canonical,
        "inLanguage": ["ar", "en"],
        "isPartOf": {"@type": "Book", "name": "The Holy Quran with English Translation",
                     "author": {"@type": "Person", "name": "Maulawi Sher Ali"}},
        "image": img,
    }
    prev_link = f'<a href="/surah/{SURAHS[i-1]["number"]}/">← {esc(surah_name(SURAHS[i-1]))}</a>' if i > 0 else ""
    next_link = f'<a href="/surah/{SURAHS[i+1]["number"]}/">{esc(surah_name(SURAHS[i+1]))} →</a>' if i + 1 < len(SURAHS) else ""
    grid = "".join(f'<a href="/page/{p}/">{p}</a>' for p in range(start, end + 1))
    body = f"""
<div class="crumb"><a href="/">الرئيسية</a> › سورة {esc(ar)}</div>
<h1>سورة {esc(ar)} — {esc(name)}</h1>
<p class="muted">Chapter {s['number']} · {s.get('ayahs','')} آيات · الصفحات {start}–{end}</p>
<div class="nav">{prev_link}<a href="/?page={start}">قراءة من البداية</a>{next_link}</div>
<div class="card">
  <img class="page" src="{esc(img)}" width="742" height="1131"
       alt="{esc(name)} — first page ({start}) with English translation" loading="eager">
</div>
<h2>صفحات السورة</h2>
<div class="grid">{grid}</div>
<h2>عن السورة</h2>
<p>سورة {esc(ar)} ({esc(name)}) هي السورة رقم {s['number']} في المصحف، وتضم {s.get('ayahs','')} آية،
وتمتد في هذه الطبعة من الصفحة {start} إلى الصفحة {end}.</p>
"""
    write(f"surah/{s['number']}/index.html", head(title, desc, canonical, img, jsonld(ld)) + body + foot())
    surah_urls.append(canonical)

# ----- juz pages ----------------------------------------------------------
juz_urls = []
for i, j in enumerate(JUZ):
    start, end = j["_start"], j["_end"]
    in_juz = [s for s in SURAHS if s["_start"] <= end and s["_end"] >= start]
    names = "، ".join(s.get("name_ar", "") for s in in_juz)
    img = image_for(start)
    title = f"Juz {j['number']} – The Holy Quran with English Translation"
    desc = (f"Read Juz {j['number']} of the Holy Quran with English translation, "
            f"pages {start}–{end}. Includes {', '.join(surah_name(s) for s in in_juz)}.")
    canonical = f"{SITE}/juz/{j['number']}/"
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": f"Juz {j['number']}",
          "url": canonical, "inLanguage": "ar",
          "isPartOf": {"@type": "WebSite", "name": "The Holy Quran with English Translation", "url": SITE + "/"}}
    prev_link = f'<a href="/juz/{JUZ[i-1]["number"]}/">← الجزء {JUZ[i-1]["number"]}</a>' if i > 0 else ""
    next_link = f'<a href="/juz/{JUZ[i+1]["number"]}/">الجزء {JUZ[i+1]["number"]} →</a>' if i + 1 < len(JUZ) else ""
    grid = "".join(f'<a href="/page/{p}/">{p}</a>' for p in range(start, end + 1))
    body = f"""
<div class="crumb"><a href="/">الرئيسية</a> › الجزء {j['number']}</div>
<h1>الجزء {j['number']} — {esc(names)}</h1>
<p class="muted">الصفحات {start}–{end} · {len(in_juz)} سورة</p>
<div class="nav">{prev_link}<a href="/?page={start}">قراءة من البداية</a>{next_link}</div>
<div class="card">
  <img class="page" src="{esc(img)}" width="742" height="1131"
       alt="Juz {j['number']} — page {start} with English translation" loading="eager">
</div>
<h2>صفحات الجزء</h2>
<div class="grid">{grid}</div>
<h2>سور الجزء</h2>
<ul>{''.join(f'<li><a href="/surah/{s["number"]}/">{esc(s.get("name_ar",""))} — {esc(surah_name(s))}</a></li>' for s in in_juz)}</ul>
"""
    write(f"juz/{j['number']}/index.html", head(title, desc, canonical, img, jsonld(ld)) + body + foot())
    juz_urls.append(canonical)

# ----- sitemaps -----------------------------------------------------------
all_urls = [SITE + "/"] + surah_urls + juz_urls + page_urls
with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n')
    f.write('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for u in all_urls:
        pri = "1.0" if u == SITE + "/" else ("0.9" if "/surah/" in u else "0.8" if "/page/" in u else "0.7")
        f.write(f"  <url><loc>{esc(u)}</loc><lastmod>{TODAY}</lastmod><changefreq>monthly</changefreq><priority>{pri}</priority></url>\n")
    f.write("</urlset>\n")

with open(os.path.join(ROOT, "sitemap-images.xml"), "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n')
    f.write('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n')
    for p in range(1, TOTAL_PRINTED + 1):
        names, _ = page_subject(p)
        f.write(f"  <url><loc>{SITE}/page/{p}/</loc>"
                f"<image:image><image:loc>{esc(image_for(p))}</image:loc>"
                f"<image:title>{esc(f'Quran page {p} – {names}')}</image:title>"
                f"<image:caption>{esc(f'The Holy Quran with English Translation – page {p} – {names}')}</image:caption>"
                f"</image:image></url>\n")
    f.write("</urlset>\n")

with open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8") as f:
    f.write("User-agent: *\nAllow: /\nDisallow: /data/\n\n")
    f.write(f"Sitemap: {SITE}/sitemap.xml\nSitemap: {SITE}/sitemap-images.xml\n")

# simple 404
write("404.html", f"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>الصفحة غير موجودة</title>
<meta name="robots" content="noindex"><style>{CSS}</style></head><body>
<header><a href="/">The Holy Quran with English Translation</a></header>
<main><h1>الصفحة غير موجودة</h1><p>يمكنك العودة إلى <a href="/">الصفحة الرئيسية</a> أو تصفح <a href="/surah/1/">فهرس السور</a>.</p></main>
</body></html>""")

print(f"pages={len(page_urls)} surahs={len(surah_urls)} juz={len(juz_urls)} total_urls={len(all_urls)}")
