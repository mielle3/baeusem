/**
 * 옛 엑셀(.xls, BIFF8) 읽기 — 시트 이름과 칸 값(문자열)만. 외부 라이브러리 없이.
 * 서울시교육청 교습비 공개 파일이 .xls라 만듦(2026-12-22). 병합·서식·수식은 다루지 않는다(수식은 저장된 숫자 값만).
 */
const EOC = 0xfffffffe;

/** 복합 문서(CFB)에서 Workbook 흐름을 꺼낸다 */
function workbookStream(b: Buffer): Buffer {
  if (b.readUInt32BE(0) !== 0xd0cf11e0) throw new Error('.xls 형식이 아님');
  const size = 1 << b.readUInt16LE(30);
  const sector = (n: number) => b.subarray((n + 1) * size, (n + 2) * size);
  const per = size / 4;
  const difat: number[] = [];
  for (let i = 0; i < 109; i++) difat.push(b.readUInt32LE(76 + i * 4));
  for (let s = b.readUInt32LE(68), n = b.readUInt32LE(72); n > 0 && s < EOC; n--) {
    const x = sector(s);
    for (let i = 0; i < per - 1; i++) difat.push(x.readUInt32LE(i * 4));
    s = x.readUInt32LE((per - 1) * 4);
  }
  const fat: number[] = [];
  for (const s of difat.slice(0, difat.length)) {
    if (s >= EOC - 2) continue;
    const x = sector(s);
    for (let i = 0; i < per; i++) fat.push(x.readUInt32LE(i * 4));
  }
  const chain = (start: number) => {
    const parts: Buffer[] = [];
    for (let s = start; s < EOC - 2; s = fat[s]!) {
      parts.push(sector(s));
      if (parts.length > fat.length) throw new Error('.xls 구역 연결이 끊어짐');
    }
    return Buffer.concat(parts);
  };
  const dir = chain(b.readUInt32LE(48));
  for (let o = 0; o + 128 <= dir.length; o += 128) {
    const name = dir.toString('utf16le', o, o + Math.max(0, dir.readUInt16LE(o + 64) - 2));
    if (name === 'Workbook') return chain(dir.readUInt32LE(o + 116)).subarray(0, dir.readUInt32LE(o + 120));
  }
  throw new Error('.xls 안에 Workbook이 없음');
}

const rk = (v: number) => {
  let n: number;
  if (v & 2) n = v >> 2;
  else {
    const d = Buffer.alloc(8);
    d.writeInt32LE(v & ~3, 4);
    n = d.readDoubleLE(0);
  }
  return v & 1 ? n / 100 : n;
};
const num = (n: number) => String(Number(n.toPrecision(15)));

/** 공유 문자열 표. 한 문자열이 CONTINUE 레코드에 걸치면 이어지는 첫 바이트가 글자 폭을 다시 알린다 */
function sharedStrings(chunks: Buffer[]): string[] {
  let ci = 0;
  let p = 8;
  const total = chunks[0]!.readUInt32LE(4);
  const next = () => (p >= chunks[ci]!.length && ci + 1 < chunks.length ? ((ci++), (p = 0), true) : false);
  const skip = (n: number) => {
    while (n > 0) {
      next();
      const k = Math.min(n, chunks[ci]!.length - p);
      if (k <= 0) throw new Error('.xls 문자열 표가 끊어짐');
      p += k;
      n -= k;
    }
  };
  const out: string[] = [];
  for (let i = 0; i < total; i++) {
    next();
    let left = chunks[ci]!.readUInt16LE(p);
    const flags = chunks[ci]![p + 2]!;
    p += 3;
    let runs = 0;
    let ext = 0;
    if (flags & 8) (runs = chunks[ci]!.readUInt16LE(p)), (p += 2);
    if (flags & 4) (ext = chunks[ci]!.readUInt32LE(p)), (p += 4);
    let wide = flags & 1;
    let s = '';
    while (left > 0) {
      if (next()) wide = chunks[ci]![p++]! & 1;
      const k = Math.min(left, Math.floor((chunks[ci]!.length - p) / (wide ? 2 : 1)));
      if (k <= 0) throw new Error('.xls 문자열이 끊어짐');
      const end = p + k * (wide ? 2 : 1);
      s += chunks[ci]!.toString(wide ? 'utf16le' : 'latin1', p, end);
      p = end;
      left -= k;
    }
    skip(runs * 4 + ext);
    out.push(s);
  }
  return out;
}

/** 시트 이름 → 행 배열(문자열). 빈 칸은 '' (readXlsx와 같은 꼴) */
export function readXls(buf: Buffer): { name: string; rows: string[][] }[] {
  const w = workbookStream(buf);
  const sheets: { name: string; at: number }[] = [];
  let sst: string[] = [];
  const rec = (o: number) => ({ id: w.readUInt16LE(o), len: w.readUInt16LE(o + 2), d: o + 4 });
  for (let o = 0; o + 4 <= w.length; ) {
    const r = rec(o);
    o = r.d + r.len;
    if (r.id === 0x0a) break;
    if (r.id === 0x2f) throw new Error('암호가 걸린 .xls');
    if (r.id === 0x85 && w[r.d + 5] === 0) {
      const n = w[r.d + 6]!;
      const wide = w[r.d + 7]! & 1;
      sheets.push({ at: w.readUInt32LE(r.d), name: w.toString(wide ? 'utf16le' : 'latin1', r.d + 8, r.d + 8 + n * (wide ? 2 : 1)) });
    }
    if (r.id === 0xfc) {
      const chunks = [w.subarray(r.d, r.d + r.len)];
      while (w.readUInt16LE(o) === 0x3c) {
        const c = rec(o);
        chunks.push(w.subarray(c.d, c.d + c.len));
        o = c.d + c.len;
      }
      sst = sharedStrings(chunks);
    }
  }
  return sheets.map(({ name, at }) => {
    const rows: string[][] = [];
    const set = (d: number, col: number, v: string) => {
      const y = w.readUInt16LE(d);
      while (rows.length <= y) rows.push([]);
      const row = rows[y]!;
      while (row.length < col) row.push('');
      row[col] = v;
    };
    for (let o = at; o + 4 <= w.length; ) {
      const { id, len, d } = rec(o);
      o = d + len;
      if (id === 0x0a) break;
      const col = len >= 4 ? w.readUInt16LE(d + 2) : 0;
      if (id === 0xfd) set(d, col, sst[w.readUInt32LE(d + 6)] ?? '');
      else if (id === 0x203) set(d, col, num(w.readDoubleLE(d + 6)));
      else if (id === 0x27e) set(d, col, num(rk(w.readInt32LE(d + 6))));
      else if (id === 0xbd) for (let i = 0; i < (len - 6) / 6; i++) set(d, col + i, num(rk(w.readInt32LE(d + 4 + i * 6 + 2))));
      else if (id === 0x06 && w.readUInt16LE(d + 12) !== 0xffff) set(d, col, num(w.readDoubleLE(d + 6)));
    }
    return { name, rows };
  });
}
