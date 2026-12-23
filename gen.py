#!/usr/bin/env python3
"""Regenerate every page of the free-games site from games.json.

Output: index.html, ar/index.html, category/<c>/index.html, ar/category/<c>/index.html,
games/<slug>/index.html, ar/games/<slug>/index.html, credits/index.html,
ar/credits/index.html, sitemap.xml, assets/style.css
"""
import json, os, html, datetime

BASE = "https://mostafa26422.github.io/free-games"
TODAY = datetime.date.today().isoformat()
SITE = "Free Games Arcade"

CATS = [
    ("action",  "Action games", "ألعاب أكشن",
     "Fast, loud and reflex-driven. Shoot, dodge, survive one more wave.",
     "سريعة ومليانة حركة. اضرب واتفادى واعيش موجة كمان."),
    ("arcade",  "Arcade games", "ألعاب أركيد",
     "The classics, rebuilt in the browser. One button, one more try.",
     "الكلاسيكيات بالنسخة الحديثة. زرار واحد ومحاولة كمان."),
    ("puzzle",  "Puzzle games", "ألعاب بازل",
     "Think first. Sliding tiles, falling blocks and puzzles with one clean answer.",
     "فكّر الأول. مربعات بتنزلق ومكعبات بتقع وألغاز لها حل واحد نظيف."),
    ("cooking", "Cooking games", "ألعاب طبخ",
     "Kitchens, orders and timers. Cook, serve and keep the customers happy.",
     "مطابخ وأوردرات ووقت بيجري. اطبخ واخدم وخلي الزباين مبسوطة."),
    ("girls",   "Girls games", "ألعاب بنات",
     "Dress-up, decorating, pets and gentle building games. Take your time.",
     "تلبيس وتزيين وحيوانات أليفة وألعاب بناء هادية. خود وقتك."),
    ("casual",  "Casual games", "ألعاب خفيفة",
     "Two minutes to learn, no pressure. Good for a break.",
     "تتعلمها في دقيقتين وبدون ضغط. مناسبة لفاصل صغير."),
    ("racing",  "Racing games", "ألعاب سيارات",
     "Speed, corners and a finish line.",
     "سرعة ومنحنيات وخط نهاية."),
    ("sports",  "Sports games", "ألعاب رياضة",
     "Pool, air hockey and everything with a scoreboard.",
     "بلياردو وهوكي طاولة وكل حاجة فيها نتيجة."),
    ("strategy","Board and strategy games", "ألعاب ذكاء واستراتيجية",
     "Chess, cards and thinking two moves ahead.",
     "شطرنج وكوتشينة وتفكير قبل الحركة."),
    ("word",    "Word and typing games", "ألعاب كلمات وكتابة",
     "Letters, speed and a keyboard.",
     "حروف وسرعة وكيبورد."),
]
CATMAP = {c[0]: c for c in CATS}

NEW_ORDER = ["mykonos", "paczombie", "minecraft", "airhockey", "bubble", "match3",
             "princess", "restaurant", "dino", "tower", "tetris", "isocity"]
POPULAR = ["2048", "pool", "hexgl", "pacman", "chess", "tower", "bubble", "dino",
           "match3", "racer", "hextris", "airhockey"]


def esc(s):
    return html.escape(s, quote=True)


def card(g, rel, lang):
    name = g["name"] if lang == "en" else g.get("name_ar") or g["name"]
    catname = CATMAP[g["cat"]][1] if lang == "en" else CATMAP[g["cat"]][2]
    tags = f'{g["name"].lower()} {g.get("name_ar","")} {catname} {g["slug"]}'
    return (f'<a class="card" href="{rel}games/{g["slug"]}/index.html" '
            f'data-title="{esc(tags)}" data-tags="{esc(tags)}">'
            f'<span class="thumb"><img src="{rel}covers/{g["slug"]}.jpg" alt="{esc(name)}" '
            f'width="640" height="400" loading="lazy"><span class="pill">{esc(catname)}</span>'
            f'<span class="playbtn">{"Play" if lang=="en" else "العب"}</span></span>'
            f'<span class="meta"><span class="t">{esc(name)}</span>'
            f'<span class="c">{esc(g.get("tagline") or catname)}</span></span></a>')


def grid(games, rel, lang):
    return '<div class="grid">' + "".join(card(g, rel, lang) for g in games) + "</div>"


def chips(rel, lang, current=None):
    out = []
    for c in CATS:
        if c[0] == current:
            continue
        label = c[1] if lang == "en" else c[2]
        out.append(f'<a href="{rel}category/{c[0]}/index.html">{esc(label)}</a>')
    return '<div class="chips">' + "".join(out) + "</div>"


def head(lang, rel, title, desc, path, jsonld=None, og_image=None):
    other = "ar" if lang == "en" else ""
    other_path = (path.replace("/en/", "/") if False else path)
    en_url = f"{BASE}/{path}" if lang == "en" else f"{BASE}/{path.replace('ar/', '')}"
    ar_url = f"{BASE}/ar/{path}" if lang == "en" else f"{BASE}/{path}"
    if lang == "ar":
        en_url = f"{BASE}/{path[3:]}"
        ar_url = f"{BASE}/{path}"
    canon = en_url if lang == "en" else ar_url
    img = og_image or f"{BASE}/covers/2048.jpg"
    css = f'{rel}assets/style.css'
    icon = f'{rel}assets/favicon.svg'
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>\n' if jsonld else ""
    return f'''<!doctype html>
<html lang="{lang}" dir="{'ltr' if lang=='en' else 'rtl'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canon}">
<link rel="alternate" hreflang="en" href="{en_url}">
<link rel="alternate" hreflang="ar" href="{ar_url}">
<link rel="alternate" hreflang="x-default" href="{en_url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{SITE}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:locale" content="{'en_US' if lang=='en' else 'ar_AR'}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d1117">
<link rel="icon" href="{icon}" type="image/svg+xml">
<link rel="stylesheet" href="{css}">
{ld}</head>'''


NAV = {"en": [("Home", "index.html"), ("Credits", "credits/index.html")],
       "ar": [("الرئيسية", "index.html"), ("المصادر", "credits/index.html")]}


def header(lang, rel):
    home_label, home_href = NAV[lang][0]
    cred_label, cred_href = NAV[lang][1]
    other = ("ar/index.html", "عربي") if lang == "en" else ("index.html", "English")
    return f'''<body class="{lang}">
<header class="top"><div class="wrap">
<a class="logo" href="{rel}index.html">Free<span>Games</span></a>
<nav>
<a href="{rel}{home_href}">{home_label}</a>
<a href="{rel}{cred_href}">{cred_label}</a>
<a class="lang" href="{rel}{other[0]}">{other[1]}</a>
</nav>
</div></header>'''


def footer(lang, rel):
    if lang == "en":
        return f'''<footer><div class="wrap">
<p>Free browser games. Every game here is open source under a licence that allows hosting, and each game page lists its source.</p>
<p><a href="{rel}credits/index.html">Sources and licences</a></p>
</div></footer>
<script src="{rel}assets/app.js"></script>
</body></html>
'''
    return f'''<footer><div class="wrap">
<p>ألعاب مجانية في المتصفح. كل لعبة هنا مفتوحة المصدر بترخيص يسمح بنشرها، والمصدر مكتوب في صفحة كل لعبة.</p>
<p><a href="{rel}credits/index.html">المصادر والتراخيص</a></p>
</div></footer>
<script src="{rel}assets/app.js"></script>
</body></html>
'''


def write(path, s):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    open(path, "w", encoding="utf-8").write(s)


def page_index(games, lang):
    rel = "" if lang == "en" else "../"
    path = "index.html" if lang == "en" else "ar/index.html"
    if lang == "en":
        title = "Free Online Games - Play in Your Browser, No Download"
        desc = ("Free online games you can play in the browser right now: action, puzzle, cooking, "
                "racing, word, pool and chess games. No download, no sign-up, no ads.")
        h1 = "Free online games"
        lead = ("Every game here runs in your browser tab. No download, no account, no ads. "
                "Pick one below and it starts.")
        new_h, pop_h, all_h = "New games", "Most played", "All games"
        ph = "Search by name or category…"
    else:
        title = "ألعاب مجانية أون لاين - العب في المتصفح بدون تحميل"
        desc = ("ألعاب مجانية أون لاين تلعبها في المتصفح فوراً: ألعاب أكشن وبازل وطبخ وسيارات "
                "وكلمات وبلياردو وشطرنج. بدون تحميل وبدون تسجيل وبدون إعلانات.")
        h1 = "ألعاب مجانية أون لاين"
        lead = ("كل الألعاب هنا تلعبها في المتصفح على طول: مفيش تحميل، مفيش تسجيل، ومفيش إعلانات. "
                "اختار لعبة من تحت واضغط عليها، وبتفتح وتشتغل.")
        new_h, pop_h, all_h = "ألعاب جديدة", "الأكثر لعباً", "كل الألعاب"
        ph = "دوّر على لعبة بالاسم أو بنوعها…"
    by = {g["slug"]: g for g in games}
    new = [by[s] for s in NEW_ORDER if s in by][:12]
    pop = [by[s] for s in POPULAR if s in by][:12]
    allg = sorted(games, key=lambda g: (g["name"].lower(), g["slug"]))
    ld = {"@context": "https://schema.org", "@type": "ItemList", "name": "Free online games",
          "itemListElement": [{"@type": "ListItem", "position": i + 1,
                               "url": f'{BASE}/games/{g["slug"]}/', "name": g["name"]}
                              for i, g in enumerate(allg)]}
    out = [head(lang, rel, title, desc, path, ld, f"{BASE}/covers/{new[0]['slug']}.jpg" if new else None)]
    out.append(header(lang, rel))
    out.append(f'''<main class="wrap">
<h1>{h1}</h1>
<p class="lead">{lead}</p>
<div class="search"><input id="q" type="search" placeholder="{ph}" aria-label="{ph}" autocomplete="off"></div>
{chips(rel, lang)}
<h2>{new_h}</h2>
{grid(new, rel, lang)}
<h2>{pop_h}</h2>
{grid(pop, rel, lang)}
<h2>{all_h}</h2>
{grid(allg, rel, lang)}
<p class="empty hidden" id="empty">{"No game matches that. Try another word." if lang=="en" else "مفيش لعبة بالاسم ده. جرّب كلمة تانية."}</p>
</main>''')
    out.append(footer(lang, rel))
    write(path, "\n".join(out))


def page_category(games, cat, lang):
    c = CATMAP[cat]
    rel = "../../" if lang == "en" else "../../../"
    path = f"category/{cat}/index.html" if lang == "en" else f"ar/category/{cat}/index.html"
    items = sorted([g for g in games if g["cat"] == cat], key=lambda g: g["name"].lower())
    if lang == "en":
        title = f"{c[1]} - Play Free Online"
        desc = f"Free {c[1].lower()} in your browser. {c[3]} No download, no sign-up."
        h1, lead = c[1], c[3]
        count = f"{len(items)} game" + ("" if len(items) == 1 else "s") + " in this category"
        other_h = "Other categories"
        back = "← All games"
    else:
        title = f"{c[2]} - العب أون لاين مجاناً"
        desc = f"{c[2]} مجانية في المتصفح. {c[4]} بدون تحميل وبدون تسجيل."
        h1, lead = c[2], c[4]
        count = (f"{len(items)} لعبة في القسم ده" if len(items) == 1 else f"{len(items)} ألعاب في القسم ده")
        other_h = "أقسام تانية"
        back = "← كل الألعاب"
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": c[1] if lang == "en" else c[2],
          "url": f"{BASE}/{path.replace('index.html','')}", "description": c[3] if lang == "en" else c[4],
          "inLanguage": lang,
          "mainEntity": {"@type": "ItemList", "itemListElement": [
              {"@type": "ListItem", "position": i + 1, "url": f'{BASE}/games/{g["slug"]}/', "name": g["name"]}
              for i, g in enumerate(items)]}}
    out = [head(lang, rel, title, desc, path, ld, f"{BASE}/covers/{items[0]['slug']}.jpg" if items else None)]
    out.append(header(lang, rel))
    out.append(f'''<main class="wrap">
<div class="gamebar"><a class="back" href="{rel}index.html">{back}</a></div>
<h1>{h1}</h1>
<p class="lead">{lead} {count}</p>
{grid(items, rel, lang)}
<h2>{other_h}</h2>
{chips(rel, lang, current=cat)}
</main>''')
    out.append(footer(lang, rel))
    write(path, "\n".join(out))


def page_game(g, games, lang):
    c = CATMAP[g["cat"]]
    rel = "../../" if lang == "en" else "../../../"
    path = f'games/{g["slug"]}/index.html' if lang == "en" else f'ar/games/{g["slug"]}/index.html'
    name = g["name"] if lang == "en" else (g.get("name_ar") or g["name"])
    catname = c[1] if lang == "en" else c[2]
    desc = g["desc"] if lang == "en" else (g.get("desc_ar") or g["desc"])
    how = g["how"] if lang == "en" else (g.get("how_ar") or g["how"])
    if lang == "en":
        title = f"{g['name']} - Play Free Online"
        meta = f"Play {g['name']} free in your browser. {desc.split('. ')[0]}. No download, no sign-up."
        about, howh, more = "About this game", "How to play", "More games"
        srch, lic = "Source and licence", "Licence"
        auth, src = "Author", "Original source"
        open1 = "Open the game in its own tab"
        tail = "Free to play, no ads, no sign-up."
        back = "← Back to all games"
        note = g.get("note") or "Unmodified"
    else:
        title = f"{g['name']} - العب أون لاين مجاناً"
        meta = f"العب {name} مجاناً في المتصفح. {desc.split('. ')[0]}. بدون تحميل وبدون تسجيل."
        about, howh, more = "عن اللعبة", "طريقة اللعب", "ألعاب تانية"
        srch, lic = "المصدر والترخيص", "الترخيص"
        auth, src = "المطوّر", "الكود الأصلي"
        open1 = "افتح اللعبة في تاب لوحدها"
        tail = "مجانية بالكامل، بدون إعلانات وبدون تسجيل."
        back = "← رجوع لكل الألعاب"
        note = g.get("note_ar") or "بدون تعديل"
    others = [x for x in games if x["cat"] == g["cat"] and x["slug"] != g["slug"]]
    if len(others) < 4:
        others += [x for x in sorted(games, key=lambda x: -x.get("weight", 0)) if x["slug"] != g["slug"] and x not in others]
    others = others[:4]
    ld = {"@context": "https://schema.org", "@type": "VideoGame", "name": g["name"],
          "alternateName": name, "description": desc, "url": f'{BASE}/games/{g["slug"]}/',
          "image": f'{BASE}/covers/{g["slug"]}.jpg', "genre": c[1], "applicationCategory": "Game",
          "operatingSystem": "Web browser", "inLanguage": ["en", "ar"], "isAccessibleForFree": True,
          "author": {"@type": "Person", "name": g["author"]}, "license": g.get("license_url") or g["source"]}
    out = [head(lang, rel, title, meta, path, ld, f'{BASE}/covers/{g["slug"]}.jpg')]
    out.append(header(lang, rel))
    out.append(f'''<main class="wrap">
<div class="gamebar">
<a class="back" href="{rel}index.html">{back}</a>
<span class="crumb"><a href="{rel}category/{g["cat"]}/index.html">{catname}</a></span>
</div>
<h1>{esc(name)}</h1>
<div class="stage"><iframe src="{rel}play/{g["slug"]}/index.html" title="{esc(name)}" allow="fullscreen; gamepad; autoplay" loading="eager"></iframe></div>

<p class="fs" style="margin:10px 0 0"><a href="{rel}play/{g["slug"]}/index.html" target="_blank" rel="noopener">{open1}</a> · {tail}</p>
<div class="prose">
<h2>{about}</h2>
<p>{desc}</p>
<h2>{howh}</h2>
<p>{how}</p>
</div>
<div class="box">
<b>{srch}</b><br>
{auth}: {esc(g["author"])}<br>
{lic}: {esc(g["license"])}<br>
{src}: <a href="{g["source"]}" target="_blank" rel="noopener nofollow">{esc(g["source"])}</a><br>
{"Changes" if lang=="en" else "التعديلات"}: {esc(note)}
</div>
<h2>{more}</h2>
{grid(others, rel, lang)}
</main>''')
    out.append(footer(lang, rel))
    write(path, "\n".join(out))


def page_credits(games, lang):
    rel = "../" if lang == "en" else "../../"
    path = "credits/index.html" if lang == "en" else "ar/credits/index.html"
    allg = sorted(games, key=lambda g: g["name"].lower())
    if lang == "en":
        title = "Credits and Licences - Free Games"
        desc = "Every game on this site with its author, licence and original source."
        h1 = "Credits and licences"
        lead = ("Every game here comes from an open source project whose licence allows it to be hosted. "
                "The licences used are MIT, Apache-2.0 and GPL-3.0, and every game is credited to its author "
                "with a link to the original source. If an author wants their game taken down, that is their call "
                "and it will be removed.")
        th = ["Game", "Author", "Licence", "Source", "Notes"]
        back = "← All games"
    else:
        title = "المصادر والتراخيص - ألعاب مجانية"
        desc = "كل لعبة على الموقع مع اسم مطوّرها وترخيصها ورابط المصدر الأصلي."
        h1 = "المصادر والتراخيص"
        lead = ("كل لعبة هنا مأخوذة من مشروع مفتوح المصدر بترخيص يسمح باستضافتها. التراخيص المستخدمة: "
                "MIT و Apache-2.0 و GPL-3.0، وكل لعبة مكتوب عليها اسم صاحبها ورابط المصدر الأصلي. "
                "لو صاحب أي لعبة عايز يشيلها، يكفي إنه يطلب ده وهنشيلها.")
        th = ["اللعبة", "المطوّر", "الترخيص", "المصدر", "ملاحظات"]
        back = "← كل الألعاب"
    rows = []
    for g in allg:
        note = g.get("note") if lang == "en" else (g.get("note_ar") or "بدون تعديل")
        repo = g["source"].replace("https://github.com/", "").rstrip("/")
        rows.append(f'<tr><td><a href="{rel}games/{g["slug"]}/index.html">{esc(g["name"])}</a></td>'
                    f'<td>{esc(g["author"])}</td><td>{esc(g["license"])}</td>'
                    f'<td><a href="{g["source"]}" target="_blank" rel="noopener nofollow">{esc(repo)}</a></td>'
                    f'<td>{esc(note or "Unmodified")}</td></tr>')
    out = [head(lang, rel, title, desc, path)]
    out.append(header(lang, rel))
    out.append(f'''<main class="wrap">
<div class="gamebar"><a class="back" href="{rel}index.html">{back}</a></div>
<h1>{h1}</h1>
<p class="lead">{lead}</p>
<table><thead><tr>{"".join(f"<th>{t}</th>" for t in th)}</tr></thead><tbody>{"".join(rows)}</tbody></table>
</main>''')
    out.append(footer(lang, rel))
    write(path, "\n".join(out))


def sitemap(games):
    urls = []
    def add(loc, pri):
        urls.append(f'<url><loc>{BASE}/{loc}</loc>'
                    f'<xhtml:link rel="alternate" hreflang="en" href="{BASE}/{loc.replace("ar/","")}"/>'
                    f'<xhtml:link rel="alternate" hreflang="ar" href="{BASE}/ar/{loc.replace("ar/","")}"/>'
                    f'<lastmod>{TODAY}</lastmod><priority>{pri}</priority></url>')
    for lang, pre in (("en", ""), ("ar", "ar/")):
        add(f"{pre}", "1.0")
        add(f"{pre}credits/", "0.3")
        for c in CATS:
            add(f"{pre}category/{c[0]}/", "0.7")
        for g in sorted(games, key=lambda g: g["slug"]):
            add(f'{pre}games/{g["slug"]}/', "0.8")
    body = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
            'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(urls) + "\n</urlset>\n")
    write("sitemap.xml", body)


def main():
    games = json.load(open("games.json", encoding="utf-8"))
    slugs = [g["slug"] for g in games]
    assert len(slugs) == len(set(slugs)), "duplicate slug"
    for g in games:
        assert g["cat"] in CATMAP, g["slug"]
        assert os.path.isdir(f'play/{g["slug"]}'), "missing play dir for " + g["slug"]
    page_index(games, "en"); page_index(games, "ar")
    for c in CATS:
        page_category(games, c[0], "en"); page_category(games, c[0], "ar")
    for g in games:
        page_game(g, games, "en"); page_game(g, games, "ar")
    page_credits(games, "en"); page_credits(games, "ar")
    sitemap(games)
    print(f"built {len(games)} games, {len(CATS)} categories")


if __name__ == "__main__":
    main()
