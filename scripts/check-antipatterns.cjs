// 안티패턴 점검 (호규상 2026-12-26, 허브 COMMON_RULES 18번 「Impeccable 핵심 안티패턴」 디자인 항목). 규칙은 docs/COPY_GUIDE.md 「안티패턴」.
//   1. 굵은 강조선: 왼쪽·오른쪽 2px 이상, 또는 모서리가 둥근 칸의 위쪽 2px 이상 띠(올렸을 때 규칙은 tests/unit/styles.test.ts가 봄)
//   2. 겹친 카드: 카드(바탕·네 면 테두리·그림자 가운데 하나가 있는 둥근 칸) 안의 카드
//   3. 저대비 글씨: 바탕과 4.5 미만(24px 이상 또는 19px 이상 굵은 글씨는 3 미만)
//   4. 제목 단계: h1이 하나가 아님, h2 → h4처럼 건너뜀
//   5. 반복 틀: 같은 그림(SVG 포함)이 카드마다 붙은 줄, 한 화면에서 작은 이름표+제목+설명 머리가 5번 이상
// 쓰는 법: 미리보기 서버(8800)를 띄운 뒤 node scripts/check-antipatterns.cjs. ROUTES=/a,/b 로 일부만, SHOW=20 으로 더 보기.
const { chromium } = require('playwright');
const { readdirSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { MY } = require('./my-sample.cjs');

const base = process.argv[2] || 'http://localhost:8800';
const out = join(__dirname, '..', 'out');
const pick = (dir, n) => (existsSync(join(out, dir)) ? readdirSync(join(out, dir)).filter((f) => f.endsWith('.html')).slice(0, n).map((f) => `/${dir}/${f.replace(/\.html$/, '')}`) : []);
const TOP = existsSync(out) ? readdirSync(out).filter((f) => f.endsWith('.html') && !/^(index|school|academy)\.html$/.test(f)).map((f) => `/${f.replace(/\.html$/, '')}`) : [];
const ALL = ['/', ...TOP, ...pick('guides', 99), ...pick('study', 9), ...pick('connect', 9), ...pick('my', 9), ...pick('universities', 4), ...pick('regions', 4), '/general/electric', '/guides?side=general', '/search?q=수학', '/search?realm=vocational', '/schools/7010057', '/academies/B10-10015', '/academies/B10-3000012704'];
const SAVED = ['/my?tab=home', '/my?tab=classes', '/my?tab=consult', '/my?tab=journal', '/my?tab=school', '/my?tab=todo', '/my?tab=memo', '/my?tab=settings', '/compare']; // 기록이 들어 있을 때만 나오는 칸
const routes = process.env.ROUTES ? process.env.ROUTES.split(',') : ALL;

// 점검기 시험: 나쁜 예 화면에서 다섯 가지를 모두 잡아야 본 점검을 시작한다
const card = (t) => `<li style="list-style:none"><svg width="20" height="20"><circle r="9" cx="9" cy="9"/></svg><h3>${t}</h3><p>설명</p></li>`;
const BAD = `<main><h1>가</h1><h3>건너뜀</h3><div style="border-left:4px solid #1f5c45;padding:9px">줄</div><div style="border:1px solid #ccc;border-radius:12px;padding:20px"><div style="background:#eef3ec;border-radius:12px;padding:20px;height:80px">안</div></div><p style="color:#aaa">흐린 글씨</p><ul>${card('하나')}${card('둘')}${card('셋')}</ul></main>`;

// COPY_GUIDE 「카드 틀」이 정한 카드 안 칸(호규상 12/11): 학습 기록 카드와 연령 패널은 한 겹까지 얇은 테두리 칸으로 둔다
const CELL_OK = ['my-go-card', 'stage-panel'];

const inspect = (CELL_OK) => {
  const name = (e) => e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].join('.') : '');
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true })); };
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const memo = {};
  const rgba = (c) => memo[c] || (memo[c] = (() => { const m = c.match(/^rgba?\(([^)]+)\)$/); if (m) { const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; } cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; })());
  const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const back = (e) => { const st = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundImage.includes('url(') || n.tagName === 'IMG') return null; const c = rgba(s.backgroundColor); if (c[3] > 0) st.push(c); if (c[3] === 1) break; } return st.reverse().reduce((b, c) => over(c, b), [255, 255, 255]); };
  const res = [];
  const add = (kind, rule, text) => res.push({ kind, rule, text: (text || '').trim().replace(/\s+/g, ' ').slice(0, 40) });
  const all = [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg, .leaflet-container, .dev-banner') && seen(e));

  for (const e of all) {
    const s = getComputedStyle(e); const w = (k) => (/none|hidden/.test(s[`border${k}Style`]) || rgba(s[`border${k}Color`])[3] === 0 ? 0 : parseFloat(s[`border${k}Width`]));
    const [t, r, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map(w); const round = parseFloat(s.borderTopLeftRadius) > 0;
    if ((l >= 2 && l > r) || (r >= 2 && r > l) || (round && t >= 2 && t > b) || /(?:^|\s)-?[2-9](?:\.\d+)?px 0px 0px 0px inset/.test(s.boxShadow)) add('굵은 강조선', name(e), e.innerText);
  }

  const CTL = 'a.btn, button, input, select, textarea, summary, label, img, picture, table *, nav *, header *, [role=tab], [role=dialog]';
  const isCard = (e) => {
    if (e.matches(CTL) || e.closest('nav, header, .tabbar')) return false;
    const box = e.getBoundingClientRect(); if (box.width < 120 || box.height < 56) return false;
    const s = getComputedStyle(e); if (parseFloat(s.borderTopLeftRadius) < 6 && parseFloat(s.borderBottomLeftRadius) < 6) return false;
    const sides = ['Top', 'Right', 'Bottom', 'Left'].every((k) => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== 'none');
    const c = rgba(s.backgroundColor); const p = e.parentElement && back(e.parentElement);
    const tint = c[3] > 0 && p && ratio(over(c, p), p) > 1.02;
    return sides || tint || s.boxShadow !== 'none';
  };
  const cards = new Set(all.filter(isCard));
  for (const c of cards) { const chain = []; for (let n = c.parentElement; n; n = n.parentElement) if (cards.has(n)) chain.unshift(name(n)); if (chain.length > 1 || (chain.length && !CELL_OK.some((k) => c.classList.contains(k)))) add('겹친 카드', `${chain.join(' > ')} > ${name(c)}`, c.innerText); }

  for (const e of all) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (e.matches(':disabled, [aria-disabled=true], option, .sr-only') || e.closest('.sr-only')) continue;
    const s = getComputedStyle(e); const bg = back(e); if (!bg) continue;
    const fg = over(rgba(s.color), bg); const px = parseFloat(s.fontSize); const big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    const v = ratio(fg, bg); if (v < (big ? 3 : 4.5)) add('저대비 글씨', `${name(e)} (${v.toFixed(2)})`, e.textContent);
  }

  const hs = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((e) => !e.closest('.leaflet-container, .dev-banner') && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true }))); // 화면 낭독기용 제목(sr-only)도 센다 const h1 = document.querySelectorAll('h1').length;
  const h1 = document.querySelectorAll('h1').length;
  if (h1 !== 1) add('제목 단계', `h1 ${h1}개`, location.pathname);
  hs.forEach((h, i) => { const n = +h.tagName[1], p = i ? +hs[i - 1].tagName[1] : 0; if (n > p + 1) add('제목 단계', `h${p} → h${n} ${name(h.parentElement)}`, h.textContent); });

  for (const list of all) {
    const kids = [...list.children].filter(seen); if (kids.length < 3) continue;
    const pics = kids.map((k) => { const g = k.querySelector('svg, img'); return g && !g.closest('button, a.btn, select') && k.querySelector('h2, h3, h4, strong') ? (g.tagName === 'IMG' ? g.getAttribute('src') : g.innerHTML) : null; });
    if (pics.every(Boolean) && new Set(pics).size === 1) add('반복 틀', `같은 그림 ${kids.length}번: ${name(list)}`, kids[0].innerText);
  }
  const eyebrows = hs.filter((h) => { const p = h.previousElementSibling; const n = h.nextElementSibling; return h.tagName === 'H2' && p && seen(p) && parseFloat(getComputedStyle(p).fontSize) <= 14 && p.innerText.length < 24 && n && n.tagName === 'P'; });
  if (eyebrows.length >= 5) add('반복 틀', `작은 이름표+제목+설명 ${eyebrows.length}번`, eyebrows.map((h) => h.textContent).join(', '));
  return res;
};

(async () => {
  const b = await chromium.launch(base.startsWith('https') && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}); const hits = new Map(); let done = 0;
  const tp = await b.newPage(); await tp.setContent(BAD); const got = new Set((await tp.evaluate(inspect, CELL_OK)).map((h) => h.kind)); await tp.close();
  const plain = await b.newContext(); const withData = await b.newContext();
  await withData.addInitScript((d) => localStorage.setItem('baeusem:my:v1', d), JSON.stringify(MY));
  const miss = ['굵은 강조선', '겹친 카드', '저대비 글씨', '제목 단계', '반복 틀'].filter((k) => !got.has(k));
  if (miss.length) { console.log(`점검기 고장: 나쁜 예에서 못 잡음 → ${miss.join(', ')}`); await b.close(); process.exit(1); }
  const jobs = [390, 1280].flatMap((w) => [...routes.map((r) => [w, r]), ...(process.env.ROUTES ? [] : SAVED).map((r) => [w, r, true])]);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let j; (j = jobs.shift()); ) {
      const [w, r, saved] = j; const p = await (saved ? withData : plain).newPage(); await p.setViewportSize({ width: w, height: 900 });
      const ok = await p.goto(base + r, { waitUntil: 'load', timeout: 15000 }).catch(() => null);
      if (!ok || ok.status() >= 400 && r !== '/404') { console.log(`열지 못함 ${r}`); process.exitCode = 1; await p.close(); continue; }
      await p.waitForTimeout(400); done++;
      for (const h of await p.evaluate(inspect, CELL_OK)) { const k = `${h.kind}|${h.rule}`; const v = hits.get(k) || { ...h, n: 0, at: new Set() }; v.n++; v.at.add(saved ? `${r}(기록 있음)` : r); hits.set(k, v); }
      await p.close();
    }
  }));
  await b.close();
  const show = +(process.env.SHOW || 12); const by = {};
  for (const h of hits.values()) (by[h.kind] ||= []).push(h);
  for (const [k, v] of Object.entries(by)) { console.log(`\n## ${k} · 규칙 ${v.length}개 · ${v.reduce((a, x) => a + x.n, 0)}곳`); v.sort((x, y) => y.n - x.n).slice(0, show).forEach((h) => console.log(`  - ${h.rule} · ${h.n}곳 · 예: ${[...h.at].slice(0, +(process.env.AT || 1)).join(' ')} “${h.text}”`)); }
  console.log(hits.size ? `\n화면 ${done}개` : `화면 ${done}개 · 안티패턴 없음`);
  if (hits.size) process.exitCode = 1;
})();
