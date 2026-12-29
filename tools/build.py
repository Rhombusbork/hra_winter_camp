"""조교단 시간표 사이트를 저장한 html 에서 수업 자료와 모양을 뽑아 docs/ 에 넣는다.
쓰기: python3 -I tools/build.py <저장한 html>. 조원 할 일은 docs/members.js 를 직접 고친다."""
import re, json, sys, pathlib
src = pathlib.Path(sys.argv[1]).read_text(); out = pathlib.Path(__file__).resolve().parent.parent / "docs"
i = src.index("const S = ["); body = src[i + 10:src.index("\n];", i)] + "\n]"
S = json.loads(re.sub(r",\s*\]$", "\n]", body))
MAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
def clean(x):
    if isinstance(x, str):
        x = re.sub(r'<a [^>]*href="(?:mailto:|https://docs\.google\.com)[^"]*"[^>]*>(.*?)</a>', r"\1", x)
        x = x.replace("구글 독스 열기 (편집 가능)", "구글 독스 링크는 조교단 사이트에 있어요")
        x = x.replace("아래 수업 자료의", "조교단 사이트 수업 자료의")
        return MAIL.sub("(메일 주소는 조교단 사이트에)", x)
    if isinstance(x, list): return [clean(v) for v in x]
    if isinstance(x, dict): return {k: clean(v) for k, v in x.items()}
    return x
for s in S: s["detail"] = [d for d in s.get("detail", []) if not d.get("assign")]
S = clean(S)
(out / "classes.js").write_text("const S = " + json.dumps(S, ensure_ascii=False, indent=1) + ";\n")
css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", src, re.S))
(out / "base.css").write_text(css)
print(len(S), "수업")
