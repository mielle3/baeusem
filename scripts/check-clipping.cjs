const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
// 글자 잘림·가로 넘침 검사: 화면 폭 5가지(반쪽 모니터 960·노트북 1100/1280·태블릿 768·폰 390)
// 사용: 로컬 서버(out/)를 8800 에 띄운 뒤 node scripts/check-clipping.cjs(일부만: ROUTES=/a,/b)  → 문제 없으면 '이상 없음'
const pages=process.env.ROUTES?process.env.ROUTES.split(','):['/?area='+encodeURIComponent('B10|구로구'),'/search?area='+encodeURIComponent('B10|구로구')+'&subject=수학','/lifelong','/institutions','/universities','/regions','/regions/B10-01','/compare','/news','/guides','/academies/B10-10015','/schools/7010057','/schools?q='+encodeURIComponent('가'),'/my','/study','/study/elementary-3-math','/study/elementary-5-math','/study/elementary-6-math'];
const widths=[960,1100,1280,768,390];const all={};
await Promise.all(widths.map(async w=>{for(const u of pages){const p=await b.newPage({viewport:{width:w,height:900}});await p.goto('http://localhost:8800'+u);await p.waitForTimeout(900);
const r=await p.evaluate(()=>{const out=[];const cv=document.createElement('canvas').getContext('2d');
for(const s of document.querySelectorAll('select')){if(!s.offsetParent)continue;const cs=getComputedStyle(s);cv.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;const t=s.options[s.selectedIndex]?.text||'';const need=cv.measureText(t).width+parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight);if(need>s.clientWidth+1)out.push('SELECT "'+t+'" need '+Math.round(need)+' have '+s.clientWidth+' #'+(s.id||s.name))}
for(const e of document.querySelectorAll('button,a,th,td,span,strong,label,dd,dt,p,h1,h2,h3')){if(!e.offsetParent||e.children.length>2)continue;const cs=getComputedStyle(e);if((cs.overflow==='hidden'||cs.textOverflow==='ellipsis'||cs.whiteSpace==='nowrap')&&e.scrollWidth>e.clientWidth+1)out.push(e.tagName+'.'+(e.className||'').toString().split(' ')[0]+' "'+e.textContent.trim().slice(0,24)+'" '+e.scrollWidth+'>'+e.clientWidth)}
if(document.documentElement.scrollWidth>innerWidth)out.push('PAGE OVERFLOW '+document.documentElement.scrollWidth);return out});
for(const x of r){(all[x]=all[x]||[]).push(w+':'+u.split('?')[0])}await p.close()}}));
// 머리말 로고: 그림 가운데 = '배우셈' 글자 먹 가운데 (0.5px 안). 화면을 찍어 픽셀로 잰다 (오와 열, 2026-12-01)
const sharp=require('sharp');
for(const w of widths){const p=await b.newPage({viewport:{width:w,height:300},deviceScaleFactor:2});await p.goto('http://localhost:8800/');await p.evaluate(()=>document.fonts.ready);await p.addStyleTag({content:'.logo small{visibility:hidden}.dev-banner{display:none}'}); /* 실제 사이트에는 개발 띠가 없다: 띠 높이가 머리말의 소수점 위치를 바꿔 결과가 달라짐 */
const r=await p.$eval('.logo',a=>{const x=a.getBoundingClientRect();return {x:x.left,y:x.top-4,width:x.width,height:x.height+8}});
const {data,info}=await sharp(await p.screenshot({clip:r})).raw().toBuffer({resolveWithObject:true});const W=info.width,H=info.height,C=info.channels;
const dark=(x,y)=>{const i=(y*W+x)*C;return data[i]+data[i+1]+data[i+2]<450};const colDark=(x)=>{for(let y=0;y<H;y++)if(dark(x,y))return true;return false};
let x0=0;while(x0<W&&!colDark(x0))x0++;let gap=x0;while(gap<W&&colDark(gap))gap++;
const rows=(a,b)=>{let t=-1,bt=-1;for(let y=0;y<H;y++){for(let x=a;x<b;x++)if(dark(x,y)){if(t<0)t=y;bt=y;break}}return (t+bt)/2};
const d=(rows(0,gap)-rows(gap,W))/2;if(Math.abs(d)>0.5)(all['LOGO 세로 가운데 어긋남 '+d.toFixed(2)+'px']=all['LOGO 세로 가운데 어긋남 '+d.toFixed(2)+'px']||[]).push(w+':/');await p.close()}
const real=Object.entries(all).filter(([k])=>!k.includes('sr-only'));for(const [k,v] of real)console.log(k,'\n   @',[...new Set(v)].slice(0,8).join(' '));if(!real.length)console.log('이상 없음');process.exitCode=real.length?1:0;await b.close()})();
