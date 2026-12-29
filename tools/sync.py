"""조교단 시간표 사이트에서 수업과 제출 일정을 가져와 docs/classes.js 를 만든다. 바뀐 것이 없으면 그대로 둔다.
쓰기: python3 -I tools/sync.py   모양이 예상과 다르면 아무것도 바꾸지 않고 실패한다."""
import datetime, html, json, pathlib, re, sys, urllib.request
from html.parser import HTMLParser
SITE = "https://hra-winter-camp.hra20-team.workers.dev"
OUT = pathlib.Path(__file__).resolve().parent.parent / "docs/classes.js"

def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (camp timetable sync)"}), timeout=30).read().decode()

class Safe(HTMLParser):
    """b, br, small, 바뀜 표시, https 링크만 남긴다."""
    def __init__(s): super().__init__(); s.o = []; s.st = []
    def handle_starttag(s, t, a):
        a = dict(a); h = a.get("href") or ""
        if t == "br": s.o.append("<br>"); return
        x = f"<{t}>" if t in ("b", "small") else ""
        if t == "span" and a.get("class") == "badge-change": x = '<span class="badge-change">'
        if t == "a" and h.startswith("https://") and "docs.google.com" not in h:
            x = f'<a href="{html.escape(h)}" target="_blank" rel="noopener">'
        s.o.append(x)
        if t in ("b", "small", "span", "a"): s.st.append((t, bool(x)))
    def handle_endtag(s, t):
        if s.st and s.st[-1][0] == t:
            if s.st.pop()[1]: s.o.append(f"</{t}>")
    def handle_data(s, d): s.o.append(html.escape(d, quote=False))

def safe(x):
    p = Safe(); p.feed(x); p.close()
    x = "".join(p.o) + "".join(f"</{t}>" for t, on in reversed(p.st) if on)
    x = x.replace("구글 독스 열기 (편집 가능)", "구글 독스 링크는 조교단 사이트에 있어요").replace("아래 수업 자료의", "조교단 사이트 수업 자료의")
    x = re.sub(r"https://docs\.google\.com\S*", "(링크는 조교단 사이트에)", x)
    return re.sub(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", "(메일 주소는 조교단 사이트에)", x)

def clean(x):
    if isinstance(x, str): return safe(x)
    if isinstance(x, list): return [clean(v) for v in x]
    if isinstance(x, dict): return {k: clean(v) for k, v in x.items()}
    return x

def drop_people(d):
    """조별 명단과 담당 배정은 뺀다."""
    out, skip = [], None
    for b in d:
        t, x = b.get("t"), str(b.get("x", ""))
        if t in ("h", "grp"):
            if skip == "h" and t == "grp": continue
            skip = t if re.search(r"장별 담당|조별 담당|담당 배정|AI 배분|명단|조 편성|^\s*\d\s*조\s*$", x) else None
        if not skip and not b.get("assign"): out.append(b)
    return out

def note(text):
    """조교단이 사이트에서 고친 글(# 제목, - 목록 …)을 수업 자료 모양으로."""
    def il(x):
        x = html.escape(x, quote=False)
        x = re.sub(r"\[([^\]]+)\]\((https?://[^\s)]+)\)", r'<a href="\2">\1</a>', x)
        x = re.sub(r'(?<!["\w>])(https?://[^\s<)]+)', r'<a href="\1">\1</a>', x)
        x = re.sub(r"\[\[(.+?)\]\]", r'<span class="badge-change">\1</span>', x)
        return re.sub(r"\(\((.+?)\)\)(?!\))", r"<small>\1</small>", re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", x))
    out, last = [], None
    def add(b):
        nonlocal last; out.append(b); last = b
    for l in text.replace("\r", "").split("\n"):
        if not l.strip(): last = None; continue
        if m := re.match(r"(##?)\s+(.*)", l): add({"t": "grp" if m[1] == "##" else "h", "x": il(m[2])}); last = None
        elif m := re.match(r">\s?(.*)", l):
            if last and last["t"] == "lead": last["x"] += "<br>" + il(m[1])
            else: add({"t": "lead", "x": il(m[1])})
        elif m := re.match(r"\[\s?\]\s*(.*)", l):
            if not (last and last["t"] == "todo"): add({"t": "todo", "items": []})
            last["items"].append([il(m[1]), ""])
        elif m := re.match(r"[-•]\s+(.*)", l):
            if not (last and last["t"] == "ul"): add({"t": "ul", "items": []})
            last["items"].append(il(m[1]))
        elif m := re.match(r"(\d{1,3})[.)]\s+(.*)", l):
            if not (last and last["t"] == "ol"): add({"t": "ol", "start": int(m[1]), "items": []})
            last["items"].append(il(m[2]))
        elif re.match(r"\s{2,}", l) and last and "items" in last:
            v = il(l.strip())
            if last["t"] == "todo": last["items"][-1][1] += ("<br>" if last["items"][-1][1] else "") + v
            else: last["items"][-1] += "<br>" + v
        elif last and last["t"] == "p": last["x"] += "<br>" + il(l)
        else: add({"t": "p", "x": il(l)})
    return out

def build(src, notes):
    i = src.index("const S = ["); body = src[i + 10:src.index("\n];", i)] + "\n]"
    S = json.loads(re.sub(r",\s*\]$", "\n]", body))
    for s in S:
        if n := notes.get(s["id"]): s["detail"] = note(n["text"]); s["task"] = bool(n.get("task"))
        s["detail"] = drop_people(s.get("detail") or [])
    S = clean(S)
    assert len(S) >= 25 and len({s["id"] for s in S}) == len(S), "수업 수가 이상함"
    for s in S:
        assert re.fullmatch(r"\w+", s["id"]) and s["cat"] in ("cl", "sp", "bz", "et", "op") and s["who"], s["id"]
        assert 1 <= s["day"] <= 8 and 8 <= s["s"] < s["e"] <= 22, s["id"]
    ids, due = {s["id"] for s in S}, []
    sec = re.search(r'<section class="due".*?</section>', src, re.S)[0]
    for li in re.findall(r"<li>(.*?)</li>", sec, re.S):
        m = re.search(r"<b>(.*?)</b>\s*<span>(.*?)</span>", li, re.S); c = re.search(r"openDlg\('(\w+)'\)", li)
        what = re.sub(r"<br>.*", "", m[2], flags=re.S)
        due.append({"date": safe(m[1]), "what": safe(what), "cls": c[1] if c and c[1] in ids else ""})
    assert due, "제출 일정이 없음"
    return json.dumps(S, ensure_ascii=False, indent=1), json.dumps(due, ensure_ascii=False, indent=1)

if __name__ == "__main__":
    src = get(SITE + "/"); ids = re.findall(r'"id":"(\w+)"', src[src.index("const S = ["):])
    S, due = build(src, json.loads(get(SITE + "/api/notes?ids=" + ",".join(ids)))["notes"])
    body = f"const S = {S};\nconst DUE = {due};\n"
    old = OUT.read_text() if OUT.exists() else ""
    if old.startswith(body): print("바뀐 것 없음"); sys.exit()
    t = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
    OUT.write_text(body + f"const CHANGED = '{t.month}월 {t.day}일';\n"); print("새로 가져옴")
