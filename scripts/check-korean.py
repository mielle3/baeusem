#!/usr/bin/env python3
"""
화면 글 한국어 점검 (2026-12-15 호규상 "전체 국어 마침표 유무 표현방식에 대해 재검토", "AI 스러움을 배제하고 수정하기 위한 도구들을 외부에서 가져오거나 적용").
외부 도구: kiwipiepy(형태소 분석기) — 끝 형태소가 종결 어미인지(문장) 명사·명사형(-음·-기)인지(조각) 가려 마침표 규칙을 본다.
규칙 원천: docs/COPY_GUIDE.md 「문장 부호」 (국립국어원 한글 맞춤법 부록 문장 부호 규정 2015).
  1. 제목·단추·탭·표 머리·이름표·태그에는 마침표를 찍지 않는다.
  2. 서술어로 끝나는 문장(종결 어미)은 마침표를 찍는다.
  3. 명사·명사형(-음, -기)으로 끝나는 조각은 마침표를 찍지 않는다. 한 줄에 문장과 조각을 섞지 않는다.
  4. 번역투·AI 티 나는 표현(WRITING.md 1절 9번·3절)을 쓰지 않는다.
쓰는 법: python3 scripts/check-korean.py out   (문제 있으면 종료 코드 1)
"""
import re, sys, collections, pathlib
from bs4 import BeautifulSoup
from kiwipiepy import Kiwi

kiwi = Kiwi()
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'out')
NO_DOT = {'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button', 'label', 'th', 'legend', 'summary', 'option', 'dt', 'caption'}
NO_DOT_CLASS = {'tag', 'kicker', 'btn', 'chip', 'pchip', 'kind', 'badge-count'}
BLOCK = {'p', 'li', 'dd', 'td', 'figcaption', 'aside'}
# 번역투·AI 티 (WRITING.md 1절 9번, 3절). 뜻이 정확하면 남기는 것(~를 통해 등)은 넣지 않는다
PHRASES = [
    (r'에 대한 (정보|안내|내용)', '“~에 대한 정보” → 정보만'), (r'의 경우(,|에는)?', '“~의 경우” → “~이면”'), (r'에 있어서', '“~에 있어서”'),
    (r'되어지', '“되어지다” 이중 피동'), (r'제공합니다|제공됩니다|제공하는', '“제공” → 주다·싣다·보여 주다'), (r'진행(합니다|됩니다|하세요)', '“진행” → 실제 동사'),
    (r'총 \d[\d,]*개의', '“총 N개의” → N건·N곳'), (r'사용 가능한|선택된', '번역투 관형어'), (r'약 [\d,.]+\S* 정도', '“약 ~ 정도” 겹침'),
    (r'다양한', '“다양한” → 실제 항목'), (r'핵심은|주목할 점은|정리하면', '머리말 군더더기'), (r'하는 것이 필요합니다', '“~해야 합니다”'),
    (r'보다 같', '“~보다 같음” 틀린 말 → “~과 같음”'), (r'를 가지고 있|을 가지고 있', '“가지고 있다”(소유 아님)'), (r'손쉽게|간편하게 확인', '광고 말투'),
    (r'[가-힣]!', '느낌표'),
    (r'(?<![\d.])\d{4}\.\d{1,2}\.\d{1,2}(?![\d])|(?<![\d.])\d{4}\.\d{2}(?![.\d])', '날짜 표기 → 2026. 11. 17.'), (r'(?<![\w-])\d{4}-\d{2}-\d{2}(?![\w-])', '날짜 표기(2026-11-17) → 2026. 11. 17.'), (r'\(KST\)', '“(KST)” 영어 표기 → 지움(한국 시각)'),
]

def kind_of(text):
    """마지막 낱말이 문장(종결 어미)인지 조각인지"""
    t = text.rstrip('.!?…)」』"\' ')
    if not t:
        return 'empty'
    toks = kiwi.tokenize(t)
    if not toks:
        return 'empty'
    last = toks[-1]
    prev = toks[-2] if len(toks) > 1 else None
    if last.tag == 'EF' and last.form in ('음', 'ㅁ', 'ᆷ', '기'):
        return 'fragment'  # 명사형: 다름·안 함·됨
    if last.tag == 'EF' and last.form in ('지', 'ᆫ지', '는지', '은지', 'ᆯ지', '을지'):
        return 'fragment'  # 점검표 항목처럼 ‘~는지’로 끝나는 물음 조각
    if last.tag == 'EF':
        return 'sentence'
    if last.tag == 'ETN' or last.tag.startswith('N') or last.tag.startswith('J') or last.tag in ('SN', 'SL', 'SH', 'XSN'):
        return 'fragment'
    return 'other'

def own_text(el):
    for x in el.find_all(['script', 'style', 'svg', 'noscript']):
        x.decompose()
    return re.sub(r'\s+', ' ', el.get_text('')).strip()

issues = collections.defaultdict(set)
cache = {}
files = sorted(ROOT.rglob('*.html'))
for f in files:
    soup = BeautifulSoup(f.read_text(encoding='utf-8'), 'html.parser')
    main = soup.find('body')
    if not main:
        continue
    for el in main.find_all(list(NO_DOT | BLOCK) + ['a', 'span', 'div']):
        cls = set(el.get('class') or [])
        name = el.name
        role = 'nodot' if (name in NO_DOT or cls & NO_DOT_CLASS or el.find_parent('nav')) else 'block' if name in BLOCK else None
        if role is None:
            continue
        if role == 'block' and el.find(list(BLOCK)):
            continue
        if el.find(class_='news-date') or el.find_parent(class_='news-list'):
            continue  # 남의 기사 제목은 원문 그대로  # 안쪽 덩어리가 따로 검사된다
        kids = [c for c in el.children if not (isinstance(c, str) and not c.strip())]
        if name == 'p' and len(kids) == 1 and getattr(kids[0], 'name', None) == 'strong':
            role = 'nodot'  # 굵은 글씨 한 줄은 빈 화면 제목
        text = own_text(el.__copy__())
        if not text or len(text) < 2 or not re.search('[가-힣]', text):
            continue
        for pat, why in PHRASES:
            if re.search(pat, text):
                issues[f'표현: {why}'].add(text[:120])
        if role == 'nodot':
            if text.endswith('.') and not text.endswith('..'):
                issues['제목·단추·이름표에 마침표'].add(f'<{name}> {text[:100]}')
            continue
        parts = [p.strip() for p in re.split(r' · ', text) if p.strip()]
        kinds = []
        for p in parts:
            key = p
            if key not in cache:
                cache[key] = kind_of(p)
            kinds.append(cache[key])
        if len(parts) > 1 and 'sentence' in kinds and 'fragment' in kinds:
            issues['한 줄에 문장과 조각을 섞음'].add(text[:140])
        last, k = parts[-1], kinds[-1]
        if k == 'sentence' and not re.search(r'[.?!…)」』:]$', last):
            issues['문장인데 마침표 없음'].add(text[:140])
        if k == 'fragment' and last.endswith('.') and len(parts) > 1:
            issues['조각 묶음 끝에 마침표'].add(text[:140])

total = sum(len(v) for v in issues.values())
for k, v in sorted(issues.items(), key=lambda kv: -len(kv[1])):
    print(f'\n## {k} ({len(v)})')
    for t in sorted(v)[:int(__import__("os").environ.get("SHOW", "12"))]:
        print('  -', t)
print(f'\n화면 {len(files)}개 · 문제 {total}건' if total else f'화면 {len(files)}개 · 한국어 표기 이상 없음')
sys.exit(1 if total else 0)
