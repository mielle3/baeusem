// 이 기기에 저장된 기록 견본 (lib/my/schema.ts 형식)
const fee = { value: 1, unit: 'month' };
const MY = { version: 1, child: { nickname: '견본', birthYear: 2015, gradeOffset: 0 },
  enrollments: [{ id: 'e1', academyId: 'B10-10015', name: '견본 수학', subject: '수학', fee: 250000, feePeriod: fee, extraFees: 20000, startOn: '2026-11-02', endOn: null, sessions: [{ day: 0, start: '16:00', end: '17:30' }, { day: 2, start: '16:00', end: '17:30' }], memo: '메모' }, { id: 'e2', academyId: null, name: '견본 영어', subject: '영어', fee: 230000, feePeriod: fee, extraFees: null, startOn: '2026-11-02', endOn: null, sessions: [{ day: 0, start: '17:00', end: '18:00' }], memo: '' }],
  consultations: [{ id: 'c1', academyId: null, academyName: '견본 학원', date: '2026-12-01', course: '초5 수학', quotedFee: 280000, period: fee, totalMinutes: 720, requiredExtras: 30000, optionalExtras: 10000, schedule: '월·수 5시', memo: '메모', toCheck: '환불 기준' }],
  journal: [{ id: 'j1', date: '2026-12-02', title: '견본 일기', body: '내용', tags: ['상담'] }, { id: 'j2', date: '2026-12-03', title: '두 번째 일기', body: '내용', tags: [] }],
  todos: [{ id: 't1', text: '할 일', due: '2026-12-30', done: false }, { id: 't2', text: '끝낸 일', due: null, done: true }], compare: [{ academyId: 'B10-10015', name: '견본', courseId: null }],
  school: [{ year: 2026, classNo: '3', number: '7', teacher: '담임', care: '돌봄', afterSchool: '방과후' }], memos: [{ id: 'm1', title: '메모', body: '내용', updatedAt: '2026-12-01T00:00:00Z' }], updatedAt: '2026-12-01T00:00:00Z' };

module.exports = { MY };
