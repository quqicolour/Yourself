// 端到端测试脚本
const base = 'http://localhost:3000';

async function req(path, body) {
  const r = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  return { status: r.status, data };
}

const t0 = Date.now();

// 1) health
const h = await fetch(base + '/health').then(r => r.json());
console.log('1) /health:', h);

// 2) start MBTI size=80 (池只 16, 应失败)
const a = await req('/api/quiz/start', { type: 'mbti', size: 80 });
console.log('2) MBTI size=80:', a.status, a.data.error || 'OK');

// 3) start attachment size=8 (用占位池)
const b = await req('/api/quiz/start', { type: 'attachment', size: 8 });
console.log('3) attachment size=8:', b.status, b.data.error || `got ${b.data.total} questions`);

if (b.data.questions) {
  // 4) submit 全选 choice=4
  const answers = b.data.questions.map(q => ({ qid: q.id, choice: 4 }));
  const c = await req('/api/quiz/submit', { quizId: b.data.quizId, answers });
  console.log('4) submit:', c.status);
  console.log('   code:', c.data.code, '(' + c.data.codeName + ')');
  console.log('   score:', c.data.dimensions[0].percent);
  console.log('   disclaimer:', c.data.disclaimer.slice(0, 40) + '...');
  console.log('   suggestions:', c.data.suggestions.length, '条');

  // 5) 重复 submit 应失败
  const d = await req('/api/quiz/submit', { quizId: b.data.quizId, answers });
  console.log('5) repeat submit:', d.status, d.data.error);
}

// 6) start split
const e = await req('/api/quiz/start', { type: 'split', size: 8 });
console.log('6) split size=8:', e.status, e.data.error || `got ${e.data.total}`);

// 7) 非法 type
const f = await req('/api/quiz/start', { type: 'foo', size: 10 });
console.log('7) invalid type:', f.status, f.data.error);

// 8) 非法 size
const g = await req('/api/quiz/start', { type: 'mbti', size: 16 });
console.log('8) invalid size:', g.status, g.data.error);

console.log(`\n总耗时 ${Date.now() - t0}ms`);
