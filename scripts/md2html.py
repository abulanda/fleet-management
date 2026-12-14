"""Minimal Markdown -> HTML for analiza.md (headings, bold, italic, lists, tables)."""
import html, re, sys

src, dst = sys.argv[1], sys.argv[2]
lines = open(src, encoding="utf-8").read().splitlines()

def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<!\*)\*(?!\s)(.+?)(?<!\s)\*(?!\*)", r"<em>\1</em>", t)
    return t

out, i, lst = [], 0, None
def close_list():
    global lst
    if lst:
        out.append(f"</{lst}>"); lst = None

while i < len(lines):
    l = lines[i]
    if l.startswith("|"):
        close_list()
        rows = []
        while i < len(lines) and lines[i].startswith("|"):
            rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")]); i += 1
        out.append("<table><thead><tr>" + "".join(f"<th>{inline(c)}</th>" for c in rows[0]) + "</tr></thead><tbody>")
        for r in rows[2:]:
            out.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>")
        out.append("</tbody></table>")
        continue
    m = re.match(r"(#{1,6}) (.*)", l)
    if m:
        close_list(); n = len(m.group(1)); out.append(f"<h{n}>{inline(m.group(2))}</h{n}>")
    elif re.match(r"- ", l):
        if lst != "ul": close_list(); out.append("<ul>"); lst = "ul"
        out.append(f"<li>{inline(l[2:])}</li>")
    elif re.match(r"\d+\. ", l):
        if lst != "ol": close_list(); out.append("<ol>"); lst = "ol"
        item = inline(re.sub(r"^\d+\. ", "", l))
        out.append(f"<li>{item}</li>")
    elif l.strip() == "":
        close_list()
    else:
        close_list(); out.append(f"<p>{inline(l)}</p>")
    i += 1
close_list()

css = """
@page { size: A4; margin: 1.8cm 2cm; }
body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; line-height: 1.25; }
h1 { font-size: 16pt; margin: 0 0 6pt; } h2 { font-size: 13pt; margin: 12pt 0 4pt; }
p, ul, ol { margin: 4pt 0; } ul, ol { padding-left: 18pt; }
table { border-collapse: collapse; width: 100%; font-size: 10pt; margin: 4pt 0; }
th:nth-child(1){width:4%} th:nth-child(2){width:9%} th:nth-child(3){width:40%}
th, td { border: 1px solid #999; padding: 2pt 4pt; vertical-align: top; text-align: left; }
"""
open(dst, "w", encoding="utf-8").write(
    f'<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>Analiza</title><style>{css}</style></head><body>'
    + "\n".join(out) + "</body></html>")
