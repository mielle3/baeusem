// 간격 원칙 검사 (docs/COPY_GUIDE.md 「간격」): 화면마다 위아래로 쌓인 두 덩어리가 눈에 보이는 간격이 4px 미만으로 붙은 곳을 찾는다.
// 쓰는 법: node scripts/preview-server.cjs $PWD/out 8800 을 띄운 뒤 node scripts/check-spacing.cjs [주소=http://localhost:8800]
// 결과는 CSS 규칙(부모 > 자식 이름) 단위로 묶는다. 고칠 곳은 화면이 아니라 그 규칙이다.
// 오와 열(호규상 12/15 "왼쪽 끝 오른 끝이 위 아래와 맞게"): 위아래로 쌓인 단추 줄(바로 아래 자식이 모두 단추·고르기 상자인 줄)은 좌우 끝이 1px 안으로 같아야 한다.
const { chromium } = require('playwright');
const { readdirSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { MY } = require('./my-sample.cjs');

const WIDTHS = process.env.WIDTHS ? process.env.WIDTHS.split(',').map(Number) : [375, 1280];
const base = process.argv[2] || 'http://localhost:8800';
const out = join(__dirname, '..', 'out');
const pick = (dir, n) => (existsSync(join(out, dir)) ? readdirSync(join(out, dir)).filter((f) => f.endsWith('.html')).slice(0, n).map((f) => `/${dir}/${f.replace(/\.html$/, '')}`) : []);
const STATIC = ['/', '/student', '/general', '/general/electric', '/guides?side=general', '/regions', '/guides', '/study', '/study/elementary-3-math', '/study/elementary-5-math', '/study/elementary-6-math', '/news', '/guide', '/lifelong', '/institutions', '/open-lectures', '/connect', '/connect/educators', '/connect/tutors', '/my', '/my?tab=home', '/my?tab=classes', '/my?tab=consult', '/my?tab=journal', '/my?tab=school', '/my?tab=todo', '/my?tab=memo', '/compare', '/search', '/search?q=수학', '/stages', '/universities', '/universities/joongang-2026', '/data-policy', '/review-policy', '/about', '/privacy', '/terms'];
const routes = process.env.ROUTES ? process.env.ROUTES.split(',') : [...STATIC, ...pick('universities', 3), ...pick('regions', 3), ...pick('guides', 4), '/schools/7010057', '/schools/7004178'];

(async () => {
  const b = await chromium.launch(base.startsWith('https') && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const hits = new Map();
  for (const w of WIDTHS) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.addInitScript((d) => { if (location.search.includes('tab=')) localStorage.setItem('baeusem:my:v1', d); else localStorage.removeItem('baeusem:my:v1'); }, JSON.stringify(MY)); // /my?tab= 은 기록이 있는 화면으로 본다
    for (const r of routes) {
      await p.goto(base + r, { waitUntil: 'networkidle' }).catch(() => {});
      await p.waitForTimeout(300);
      const found = await p.evaluate(() => {
        const name = (e) => e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].join('.') : '');
        const visible = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.height > 0 && r.width > 0 && (e.innerText || '').trim() && !s.position.match(/absolute|fixed/); };
        const res = [];
        for (const parent of document.querySelectorAll('main *, header *, footer *')) {
          if (parent.closest('table, svg, .sr-only, .tabbar')) continue;
          const kids = [...parent.children].filter(visible);
          for (let i = 1; i < kids.length; i++) {
            const a = kids[i - 1].getBoundingClientRect(), c = kids[i].getBoundingClientRect();
            const stacked = c.top >= a.bottom - 1 && Math.min(a.right, c.right) - Math.max(a.left, c.left) > 20;
            if (!stacked) continue;
            // 눈에 보이는 간격 = 위 덩어리의 실제 먹(글자 영역·테두리·바탕이 있는 안쪽 상자) 아래 끝 ~ 아래 덩어리의 먹 위 끝
            const ea = kids[i - 1], ec = kids[i];
            const ink = (e, side) => {
              let top = Infinity, bottom = -Infinity;
              const add = (r) => { if (r.height > 0 && r.width > 0) { top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); } };
              const walk = (n) => {
                if (n.nodeType === 3) { if (n.textContent.trim()) { const fs = parseFloat(getComputedStyle(n.parentElement).fontSize); const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) add({ top: r.top + fs * 0.12, bottom: r.bottom - fs * 0.12, height: r.height, width: r.width }); } return; } // 글자 영역에서 위아래 빈 곳(약 0.12em)을 뺀 먹
                if (n.nodeType !== 1) return;
                const st = getComputedStyle(n);
                if (st.display === 'none' || st.visibility === 'hidden') return;
                const bg = st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent';
                if (bg || parseFloat(st[`border${side}Width`]) > 0 || st.boxShadow !== 'none' || /^(IMG|SVG|svg|INPUT|SELECT|BUTTON|TEXTAREA|CANVAS)$/.test(n.tagName)) { add(n.getBoundingClientRect()); return; }
                for (const k of n.childNodes) walk(k);
              };
              walk(e);
              return { top, bottom };
            };
            const boxed = (e) => { const st = getComputedStyle(e); return st.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(st.borderTopWidth) > 0 || parseFloat(st.borderBottomWidth) > 0 || parseFloat(st.borderLeftWidth) > 0 || st.boxShadow !== 'none'; };
            if (boxed(ea) && boxed(ec)) continue; // 테두리 있는 칸끼리 맞붙인 것(검색 조건 칸·숫자 칸)은 일부러 붙인 디자인
            const A = ink(ea, 'Bottom'), C = ink(ec, 'Top');
            if (!isFinite(A.bottom) || !isFinite(C.top)) continue;
            const gap = C.top - A.bottom;
            if (gap < 4) res.push({ rule: `${name(parent)} > ${name(ea)} + ${name(ec)}`, gap: Math.round(gap * 10) / 10, text: (ec.innerText || '').trim().slice(0, 30).replace(/\s+/g, ' ') });
          }
          // 오와 열: 단추 줄끼리 좌우 끝
          const isCtl = (c) => c.matches('button, select, a.btn, .pill-sel');
          const rowOf = (e) => { const cs = [...e.children].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !c.matches('.sr-only'); }); if (cs.length < 2 || !cs.every(isCtl)) return null; const rs = cs.map((c) => c.getBoundingClientRect()); return { l: Math.min(...rs.map((r) => r.left)), r: Math.max(...rs.map((r) => r.right)) }; };
          for (let i = 1; i < kids.length; i++) {
            const A = rowOf(kids[i - 1]), C = rowOf(kids[i]);
            if (!A || !C) continue;
            const a = kids[i - 1].getBoundingClientRect(), c = kids[i].getBoundingClientRect();
            if (c.top < a.bottom - 1) continue;
            const d = Math.max(Math.abs(A.l - C.l), Math.abs(A.r - C.r));
            if (d > 1) res.push({ rule: `오와 열: ${name(parent)} > ${name(kids[i - 1])} / ${name(kids[i])}`, gap: Math.round(d), text: (kids[i].innerText || '').trim().slice(0, 30).replace(/\s+/g, ' ') });
          }
        }
        // 나란한 숫자 칸은 내용 높이가 같아야 한다. 한 칸에만 딸린 설명이 있으면 틀 바깥 참조 글(.ref-note)로 뺀다 (호규상 12/29)
        for (const g of document.querySelectorAll('main *')) {
          if (!/grid|flex/.test(getComputedStyle(g).display) || g.closest('table')) continue;
          const ks = [...g.children].filter((c) => c.offsetHeight);
          if (ks.length < 2 || !ks.every((c) => c.querySelector('.num, dd') && c.innerText.length < 160 && !c.querySelector('h3, h4, select'))) continue;
          const m = ks.map((c) => { const rg = document.createRange(); rg.selectNodeContents(c); return { c, t: c.getBoundingClientRect().top, h: rg.getBoundingClientRect().height }; });
          for (const x of m) { const row = m.filter((y) => Math.abs(y.t - x.t) < 2); const d = Math.max(...row.map((y) => y.h)) - x.h; if (d > 8) { res.push({ rule: `나란한 숫자 칸 높이: ${name(g)}`, gap: Math.round(d), text: x.c.innerText.trim().slice(0, 24).replace(/\s+/g, ' ') }); break; } }
        }
        // 오와 열: 한 상자(form) 안에서 옆으로 놓인 칸과 단추는 위아래 끝이 같고, 상자 왼쪽·오른쪽 여백도 같아야 한다 (호규상 12/29 찾기 단추가 12px 떠 있던 일)
        for (const f of document.querySelectorAll('main form')) {
          const cs = [...f.querySelectorAll('select, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), button, a.btn')].filter((e) => e.offsetWidth && !e.closest('.sr-only, .checks-inline')).map((e) => ({ e, r: e.getBoundingClientRect() }));
          if (cs.length < 2) continue;
          for (const [i, x] of cs.entries()) for (const y of cs.slice(i + 1)) {
            const over = Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top);
            const d = Math.max(Math.abs(x.r.top - y.r.top), Math.abs(x.r.bottom - y.r.bottom));
            if (over > 2 && d > 1) res.push({ rule: `오와 열(높이): ${name(f)} > ${name(x.e)} / ${name(y.e)}`, gap: Math.round(d), text: (y.e.innerText || '').trim().slice(0, 20) });
          }
          if (!f.matches('.filter-bar')) continue;
          const box = f.getBoundingClientRect();
          const d = Math.abs(Math.min(...cs.map((c) => c.r.left)) - box.left - (box.right - Math.max(...cs.map((c) => c.r.right))));
          if (d > 1.5) res.push({ rule: `오와 열(좌우 여백): ${name(f)}`, gap: Math.round(d), text: '' });
        }
        return res;
      });
      for (const f of found) {
        const k = f.rule;
        if (!hits.has(k)) hits.set(k, { ...f, n: 0, at: `${w} ${r}` });
        hits.get(k).n++;
      }
    }
    await p.close();
  }
  await b.close();
  const list = [...hits.values()].sort((x, y) => y.n - x.n);
  if (!list.length) { console.log('간격 이상 없음'); return; }
  for (const h of list) console.log(`${h.gap}px ×${h.n}  ${h.rule}  「${h.text}」  ${h.at}`);
  console.log(`붙은 규칙 ${list.length}개`);
  process.exitCode = 1;
})();
