import type { Program } from '@/lib/data/lifelong';
import { AUDIENCE_LABEL, FIELD_LABEL, STATUS_LABEL } from '@/lib/data/lifelong';
import { fmtDate } from '@/lib/labels';

const won = (n: number | null) => (n == null ? '수강료 미확인' : n === 0 ? '무료' : `${n.toLocaleString('ko-KR')}원`);
const period = (p: Program) => (p.start || p.end ? `${fmtDate(p.start)} ~ ${fmtDate(p.end)}` : '기간 미확인');

/** 평생학습 강좌 한 개. 원문에 없는 값(분야·대상 묶음)은 ‘추정’ 표시 */
export function ProgramCard({ p }: { p: Program }) {
  const tone = p.status === 'recruiting' ? 'tag ok' : p.status === 'ended' ? 'tag warn' : 'tag info';
  const deadline = p.receipt.end ? `접수 ~${fmtDate(p.receipt.end).replace(/^\d{4}\./, '')}` : null;
  const when = [period(p), [p.days, p.time].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  return (
    <article className="acard pcard">
      <header className="acard-head">
        <h3>{p.homepage ? <a href={p.homepage} target="_blank" rel="noopener noreferrer">{p.title}</a> : p.title}</h3>
        <p className="acard-meta">{p.region}{p.zone ? ` ${p.zone}` : ''} · {p.org ?? p.provider ?? '운영기관 미확인'}</p>
      </header>
      <div className="pkey">
        <span className="pfee num">{won(p.fee)}</span>
        <span className={tone}>{STATUS_LABEL[p.status]}</span>
        {deadline && p.status !== 'ended' && <span className="small sub num">{deadline}</span>}
      </div>
      <p className="pwhen small num">{when}</p>
      <details className="pmore small">
        <summary>대상·장소·접수 방법</summary>
        <dl className="pmeta">
          <div><dt>대상</dt><dd>{p.targetRaw ?? '미확인'}{p.audiencesFromTitle.length > 0 && <span className="sub"> · 강좌명으로 {p.audiencesFromTitle.map((a) => AUDIENCE_LABEL[a]).join(', ')} 추정</span>}</dd></div>
          <div><dt>장소</dt><dd>{[p.place, p.address].filter(Boolean).join(' · ') || '미확인'}</dd></div>
          <div><dt>접수</dt><dd>{p.receipt.start || p.receipt.end ? `${fmtDate(p.receipt.start)} ~ ${fmtDate(p.receipt.end)}` : '기간 미확인'}{p.receipt.how ? ` · ${p.receipt.how}` : ''}{p.receipt.select ? ` · ${p.receipt.select}` : ''}</dd></div>
          <div><dt>분야</dt><dd>{FIELD_LABEL[p.field]}{p.online ? ' · 온라인' : ''}{p.credits.creditBank ? ' · 학점은행제 인정' : ''}{p.credits.learningAccount ? ' · 평생학습계좌제 인정' : ''}</dd></div>
          {p.capacity != null && p.capacity > 0 && <div><dt>정원</dt><dd className="num">{p.capacity}명</dd></div>}
          <div><dt>출처</dt><dd>자료 기준일 {fmtDate(p.referenceDate)}{p.phone ? ` · 문의 ${p.phone}` : ''}</dd></div>
        </dl>
      </details>
    </article>
  );
}
