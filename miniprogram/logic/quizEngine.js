const { QUIZ_META } = require('../types/quiz');
const mbtiData = require('../data/mbti');
const sbtiData = require('../data/sbti');
const attachmentData = require('../data/attachment');
const splitData = require('../data/split');
const sleepData = require('../data/sleep');
const wellnessData = require('../data/wellness');

const DISCLAIMER = '本测试结果仅供个人兴趣参考, 不构成医学诊断或心理治疗建议。如有持续困扰, 请咨询专业心理咨询师或医疗机构。';

const POOLS = {
  mbti: mbtiData.questions.map(q => ({ ...q, type: 'mbti' })),
  sbti: sbtiData.questions.map(q => ({ ...q, type: 'sbti' })),
  attachment: attachmentData.questions.map(q => ({ ...q, type: 'attachment' })),
  split: splitData.questions.map(q => ({ ...q, type: 'split' })),
  sleep: sleepData.questions.map(q => ({ ...q, type: 'sleep' })),
  wellness: wellnessData.questions.map(q => ({ ...q, type: 'wellness' })),
};

const MBTI_NAMES = {
  ISTJ: '物流师', ISFJ: '守卫者', INFJ: '提倡者', INTJ: '建筑师',
  ISTP: '鉴赏家', ISFP: '探险家', INFP: '调停者', INTP: '逻辑学家',
  ESTP: '企业家', ESFP: '表演者', ENFP: '竞选者', ENTP: '辩论家',
  ESTJ: '总经理', ESFJ: '执政官', ENFJ: '主人公', ENTJ: '指挥官',
};

const SBTI_NAMES = {
  ABCDE: '全能型领导者',
  ABCDe: '战略家',
  ABcDE: '行动派',
  ABcDe: '实干型',
  AbCDE: '审慎分析者',
  AbCDe: '内敛思想家',
  AbcDE: '稳定支持者',
  AbcDe: '温和守望者',
};

const GENERIC_NAMES = {
  secure: '安全型',
  anxious: '焦虑型',
  avoidant: '回避型',
  disorganized: '混乱型',
  low: '状态良好',
  mid: '存在困扰',
  high: '困扰较明显',
};

const ATTACHMENT_LABELS = {
  anxiety: '焦虑倾向 / 安全感',
  avoidance: '回避倾向 / 亲密感',
  security: '安全感 / 整体安全',
  disorganization: '混乱倾向 / 反应稳定',
};

const SESSION_KEY = id => `local_quiz_session_${id}`;
const RESULT_HISTORY_KEY = 'local_result_history';

function newQuizId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickBalanced(pool, size, dimensions) {
  const buckets = {};
  dimensions.forEach(dim => { buckets[dim] = []; });
  pool.forEach(q => {
    if (buckets[q.dimension]) buckets[q.dimension].push(q);
  });

  const perDim = Math.floor(size / dimensions.length);
  const picked = [];
  dimensions.forEach(dim => {
    picked.push(...shuffle(buckets[dim]).slice(0, perDim));
  });

  if (picked.length < size) {
    const used = new Set(picked.map(q => q.id));
    picked.push(...shuffle(pool.filter(q => !used.has(q.id))).slice(0, size - picked.length));
  }

  return shuffle(picked);
}

function pickQuestions(type, size) {
  const pool = POOLS[type] || [];
  if (type === 'mbti') return pickBalanced(pool, size, ['EI', 'SN', 'TF', 'JP']);
  if (type === 'sbti') return pickBalanced(pool, size, ['A', 'B', 'C', 'D', 'E']);
  return shuffle(pool).slice(0, size);
}

function toClientQuestion(q) {
  const item = {
    id: q.id,
    text: q.text,
    options: q.options,
  };
  if (q.scale) item.scale = q.scale;
  return item;
}

function startQuiz(type, size) {
  const numericSize = Number(size);
  const meta = QUIZ_META[type];
  if (!meta) throw new Error('未知测试类型');
  if (!meta.pickSize.includes(numericSize)) {
    throw new Error(`题数必须是 ${meta.pickSize.join(',')}`);
  }

  const pool = POOLS[type] || [];
  if (pool.length < numericSize) {
    throw new Error(`题库尚未补齐, 当前 ${pool.length} 题, 需要至少 ${numericSize} 题`);
  }

  const picked = pickQuestions(type, numericSize);
  const quizId = newQuizId();
  tt.setStorageSync(SESSION_KEY(quizId), {
    quizId,
    type,
    size: numericSize,
    qids: picked.map(q => q.id),
    createdAt: Date.now(),
  });

  return {
    quizId,
    questions: picked.map(toClientQuestion),
    total: picked.length,
  };
}

function scoreMBTI(answers, pool) {
  const map = new Map(pool.map(q => [q.id, q]));
  const counts = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };

  answers.forEach(a => {
    const q = map.get(a.qid);
    if (!q || (a.choice !== 0 && a.choice !== 1)) return;
    const letter = q.dimension[a.choice];
    counts[letter] += (q.weight || 1) * q.direction;
  });

  const dims = [['E', 'I'], ['S', 'N'], ['T', 'F'], ['J', 'P']];
  const labels = [['E 外向', 'I 内向'], ['S 实感', 'N 直觉'], ['T 思考', 'F 情感'], ['J 判断', 'P 感知']];
  const code = dims.map(([l, r]) => (counts[l] >= counts[r] ? l : r)).join('');
  const dimensions = dims.map(([l, r], i) => {
    const lTotal = Math.max(0, counts[l]) - Math.abs(Math.min(0, counts[r]));
    const rTotal = Math.max(0, counts[r]) - Math.abs(Math.min(0, counts[l]));
    const lAbs = Math.abs(lTotal);
    const rAbs = Math.abs(rTotal);
    const total = lAbs + rAbs;
    const left = total === 0 ? 50 : Math.round((lAbs / total) * 100);
    const right = 100 - left;
    const dominant = lTotal > rTotal ? 'left' : lTotal < rTotal ? 'right' : 'middle';
    return {
      name: `${labels[i][0]} / ${labels[i][1]}`,
      left,
      right,
      dominant,
      percent: dominant === 'left' ? left : dominant === 'right' ? right : 50,
    };
  });

  return { code, dimensions };
}

function scoreSBTI(answers, pool) {
  const map = new Map(pool.map(q => [q.id, q]));
  const counts = { A: 0, a: 0, B: 0, b: 0, C: 0, c: 0, D: 0, d: 0, E: 0, e: 0 };

  answers.forEach(a => {
    const q = map.get(a.qid);
    if (!q || (a.choice !== 0 && a.choice !== 1)) return;
    const letter = q.direction === 1 ? q.dimension[a.choice] : q.dimension[1 - a.choice];
    counts[letter] += q.weight || 1;
  });

  const dims = [['A', 'a'], ['B', 'b'], ['C', 'c'], ['D', 'd'], ['E', 'e']];
  const labels = [['A 主导', 'a 顺从'], ['B 主动', 'b 响应'], ['C 理性', 'c 感性'], ['D 计划', 'd 灵活'], ['E 广交', 'e 深度']];
  const code = dims.map(([l, r]) => (counts[l] >= counts[r] ? l : r)).join('');
  const dimensions = dims.map(([l, r], i) => {
    const total = counts[l] + counts[r];
    const left = total === 0 ? 50 : Math.round((counts[l] / total) * 100);
    const right = 100 - left;
    const dominant = counts[l] > counts[r] ? 'left' : counts[l] < counts[r] ? 'right' : 'middle';
    return {
      name: `${labels[i][0]} / ${labels[i][1]}`,
      left,
      right,
      dominant,
      percent: dominant === 'left' ? left : dominant === 'right' ? right : 50,
    };
  });

  return { code, dimensions };
}

function scoreGeneric(answers, pool) {
  const map = new Map(pool.map(q => [q.id, q]));
  const totals = {};
  const counts = {};
  let total = 0;
  let count = 0;

  answers.forEach(a => {
    const q = map.get(a.qid);
    if (!q) return;
    const raw = Number(a.choice);
    const value = q.reversed ? 6 - raw : raw;
    total += value;
    count++;
    if (q.subscale) {
      totals[q.subscale] = (totals[q.subscale] || 0) + value;
      counts[q.subscale] = (counts[q.subscale] || 0) + 1;
    }
  });

  const score = count === 0 ? 0 : Math.round((total / count) * 100) / 100;
  const level = score < 2.5 ? 'low' : score < 3.8 ? 'mid' : 'high';
  const subscales = {};
  Object.keys(totals).forEach(k => {
    subscales[k] = Math.round((totals[k] / counts[k]) * 100) / 100;
  });

  let code = level;
  if (subscales.anxiety !== undefined && subscales.avoidance !== undefined) {
    const highAnxiety = subscales.anxiety >= 3.5;
    const highAvoidance = subscales.avoidance >= 3.5;
    if (highAnxiety && highAvoidance) code = 'disorganized';
    else if (highAnxiety) code = 'anxious';
    else if (highAvoidance) code = 'avoidant';
    else code = 'secure';
  }

  return { code, score, level, subscales };
}

function dimensionsFromSubscales(subscales) {
  return Object.keys(subscales).map(key => ({
    name: ATTACHMENT_LABELS[key] || key,
    left: 0,
    right: 0,
    dominant: 'middle',
    percent: subscales[key],
  }));
}

function attachmentSuggestions(code) {
  const map = {
    secure: ['继续维持健康的边界和沟通', '在关系中保持好奇和开放', '你的安全感可以成为他人的支持'],
    anxious: ['练习自我安抚, 减少对外界确认的依赖', '在关系中表达需求, 而不是猜测', '关注自己的内在价值, 而非伴侣的反应'],
    avoidant: ['练习适度示弱, 体验被支持的感觉', '提醒自己: 亲密不等于失去自我', '给伴侣一些情感回应, 哪怕不习惯'],
    disorganized: ['认识到自己的反应模式, 给自己空间', '考虑寻求专业支持, 探索内在冲突', '在安全的关系中, 慢慢练习稳定表达'],
  };
  return map[code] || ['继续了解自己'];
}

function sleepSuggestions(level) {
  const map = {
    low: ['保持规律作息, 你的睡眠状态良好', '继续避免睡前使用电子设备', '适度运动有助睡眠质量'],
    mid: ['尝试固定上床和起床时间', '睡前 30 分钟避免屏幕和咖啡', '营造安静、凉爽、黑暗的睡眠环境', '如持续困扰, 建议寻求专业支持'],
    high: ['建议关注睡眠问题, 寻求专业评估', '建立规律的睡眠仪式', '限制日间咖啡因摄入', '考虑咨询专业心理咨询师或医生'],
  };
  return map[level] || ['保持健康生活方式'];
}

function submitQuiz(req) {
  const session = tt.getStorageSync(SESSION_KEY(req.quizId));
  if (!session) throw new Error('测试已过期, 请重新开始');
  if (!Array.isArray(req.answers) || req.answers.length !== session.size) {
    throw new Error(`需要 ${session.size} 个答案, 当前 ${req.answers ? req.answers.length : 0} 个`);
  }

  const validQids = new Set(session.qids);
  req.answers.forEach(a => {
    if (!validQids.has(a.qid)) throw new Error(`题目数据异常: ${a.qid}`);
  });

  const pool = POOLS[session.type] || [];
  let result;

  if (session.type === 'mbti') {
    const scored = scoreMBTI(req.answers, pool);
    const name = MBTI_NAMES[scored.code] || '未分类';
    result = {
      quizId: req.quizId,
      type: 'mbti',
      code: scored.code,
      codeName: name,
      dimensions: scored.dimensions,
      analysis: `${scored.code} (${name}) 是一种常见的人格倾向参考. 解读请结合维度比例而非仅看字母.`,
      suggestions: ['人格倾向无优劣, 不必强求改变', '结果仅供参考, 真正认识自己需要长期实践', '在不同场景下, 你的倾向可能表现不同'],
    };
  } else if (session.type === 'sbti') {
    const scored = scoreSBTI(req.answers, pool);
    const name = SBTI_NAMES[scored.code] || `SBTI-${scored.code}`;
    result = {
      quizId: req.quizId,
      type: 'sbti',
      code: scored.code,
      codeName: name,
      dimensions: scored.dimensions,
      analysis: `你的 SBTI 倾向为 ${scored.code}. 5 维度比例可作为日常决策的参考, 解读请结合具体维度.`,
      suggestions: ['5 个维度无优劣, 都是人格的不同面向', '高维度的特征可以成为你的优势', '结果仅供参考, 不要给自己贴标签'],
    };
  } else if (session.type === 'attachment') {
    const scored = scoreGeneric(req.answers, pool);
    const name = GENERIC_NAMES[scored.code] || scored.code;
    result = {
      quizId: req.quizId,
      type: 'attachment',
      code: scored.code,
      codeName: name,
      dimensions: dimensionsFromSubscales(scored.subscales),
      analysis: `你的依恋类型倾向为 ${name}. 依恋类型是亲密关系中的倾向, 不是固定标签, 可以通过自我觉察成长.`,
      suggestions: attachmentSuggestions(scored.code),
    };
  } else if (session.type === 'split') {
    const scored = scoreGeneric(req.answers, pool);
    const name = GENERIC_NAMES[scored.code] || scored.code;
    result = {
      quizId: req.quizId,
      type: 'split',
      code: scored.code,
      codeName: name,
      dimensions: dimensionsFromSubscales(scored.subscales),
      analysis: `你的自我觉察倾向为 ${name}. 这反映的是日常自我观察的整合度, 所有人都可以提升.`,
      suggestions: ['保持自我觉察, 留意行为和价值观的一致', '记录情绪日记, 提升自我了解', '定期反思, 看见自己的变化'],
    };
  } else {
    const scored = scoreGeneric(req.answers, pool);
    const name = GENERIC_NAMES[scored.level] || scored.level;
    result = {
      quizId: req.quizId,
      type: session.type,
      code: scored.level,
      codeName: name,
      dimensions: [{ name: '得分', left: 0, right: 0, dominant: 'middle', percent: scored.score }],
      analysis: `基于本次短问卷, 你的得分 ${scored.score}/5. 仅供参考, 不构成任何专业建议.`,
      suggestions: sleepSuggestions(scored.level),
    };
  }

  const final = {
    ...result,
    completedAt: new Date().toISOString(),
    disclaimer: DISCLAIMER,
    shareText: `我的测试结果是 ${result.code} (${result.codeName}). 来测一下你的`,
  };

  tt.removeStorageSync(SESSION_KEY(req.quizId));
  saveResult(final);
  return final;
}

function saveResult(result) {
  const history = tt.getStorageSync(RESULT_HISTORY_KEY) || [];
  const next = [result, ...history.filter(item => item.quizId !== result.quizId)].slice(0, 20);
  tt.setStorageSync(RESULT_HISTORY_KEY, next);
  tt.setStorageSync(`result_${result.quizId}`, result);
}

function resultToText(result) {
  const meta = QUIZ_META[result.type] || { name: result.type };
  const lines = [
    '自我探索测试结果',
    '',
    `测试类型: ${meta.name}`,
    `完成时间: ${result.completedAt ? new Date(result.completedAt).toLocaleString() : new Date().toLocaleString()}`,
    `结果: ${result.code} (${result.codeName})`,
    '',
    '维度分数:',
    ...(result.dimensions || []).map(d => `- ${d.name}: ${d.percent}${d.left || d.right ? `% (left ${d.left}, right ${d.right})` : '/5'}`),
    '',
    '结果解读:',
    result.analysis,
    '',
    '参考建议:',
    ...(result.suggestions || []).map((s, i) => `${i + 1}. ${s}`),
    '',
    '免责声明:',
    result.disclaimer,
  ];
  return lines.join('\n');
}

function exportResultText(result) {
  const text = resultToText(result);
  const filename = `result-${result.quizId}.txt`;

  try {
    const fs = tt.getFileSystemManager && tt.getFileSystemManager();
    const base = tt.env && tt.env.USER_DATA_PATH;
    if (fs && base) {
      const filePath = `${base}/${filename}`;
      fs.writeFileSync(filePath, text, 'utf8');
      return { ok: true, filePath, text };
    }
  } catch (err) {
    return { ok: false, error: err.message || String(err), text };
  }

  return { ok: false, error: '当前环境不支持写入文件', text };
}

module.exports = {
  startQuiz,
  submitQuiz,
  resultToText,
  exportResultText,
};
