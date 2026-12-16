// Cloudflare Pages 흉내: 파일 → .html(예쁜 주소) → 폴더/index.html → 없으면 index.html (SPA 대체)
const http=require('http'),fs=require('fs'),path=require('path'); const dir=process.argv[2]; const port=+process.argv[3];
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.txt':'text/plain','.xml':'application/xml','.svg':'image/svg+xml'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); const tries=[p, p+'.html', path.join(p,'index.html')]; let f=null;
 for(const t of tries){const fp=path.join(dir,t); if(fs.existsSync(fp)&&fs.statSync(fp).isFile()){f=fp;break;}}
 if(!f) f=path.join(dir,'index.html'); r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r);}).listen(port);
