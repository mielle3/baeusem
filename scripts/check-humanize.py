#!/usr/bin/env python3
"""
안내 글 AI 말투 게이트 (허브 지시 2027-01-02, 호규상 "글 좀 잘 쓰자. AI스러움을 제거하기 위한 모든 플러그인 등 방안을 네게 제안했잖아.").
허브 tools/humanize(im-not-ai, MIT)의 metrics_v2.py로 만든 화면의 안내 글(/guides/...)을 잰다.
  - risk_band가 low가 아니면 걸림
  - 문장 꼴 소제목(declarative_heading_count, 예 "## 특강비도 교습비입니다")이 하나라도 있으면 걸림
걸리면 글을 /humanize-korean으로 고친 뒤 detect로 다시 본다(허브 WRITING 8절).
쓰는 법: python3 scripts/check-humanize.py out   (문제 있으면 종료 코드 1)
"""
import importlib.util, pathlib, sys
from bs4 import BeautifulSoup

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'out')
M = pathlib.Path(__file__).resolve().parent.parent / '.claude/skills/humanize-korean/references/metrics_v2.py'
spec = importlib.util.spec_from_file_location('metrics_v2', M)
m = importlib.util.module_from_spec(spec)
sys.argv = [sys.argv[0]]  # metrics_v2가 가져올 때 인자를 읽지 않게
spec.loader.exec_module(m)


def text_of(html: str) -> str:
    s = BeautifulSoup(html, 'html.parser')
    body = s.find('article') or s.find('main')
    if body is None:
        return ''
    for t in body.select('nav, script, style, .ref-note, aside, footer'):
        t.decompose()
    out = []
    for el in body.find_all(['h2', 'h3', 'p', 'li']):
        if el.find(['p', 'li']):
            continue
        t = el.get_text(' ', strip=True)
        if t:
            out.append(('## ' if el.name in ('h2', 'h3') else '') + t)
    return '\n\n'.join(out)


bad = 0
pages = sorted(p for p in ROOT.rglob('*.html') if 'guides' in p.relative_to(ROOT).parts[:-1])
for p in pages:
    text = text_of(p.read_text('utf-8'))
    if len(text) < 200:
        continue
    r = m.compute_all_v2(text, genre='blog')
    heads = r['v2_metrics']['declarative_heading_count']
    band = r['risk_band']
    if band != 'low' or heads:
        bad += 1
        lines = [l[3:] for l in text.split('\n') if l.startswith('## ') and m._is_declarative_heading(l[3:].strip())]
        print(f'{p.relative_to(ROOT)}: risk_band {band} · 문장 꼴 소제목 {heads}' + (f' ({" / ".join(lines)})' if lines else ''))
print(f'안내 글 {len(pages)}쪽 · 걸린 쪽 {bad}')
sys.exit(1 if bad else 0)
