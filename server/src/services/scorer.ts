/**
 * MBTI / SBTI / 通用问卷计分
 *
 * 设计原则:
 * 1. 服务端权威计分, 前端只展示
 * 2. 中位数切割法: E vs I, T vs F, 等
 * 3. 输出维度比例 (0-100) 和 dominant 字母
 * 4. 通用问卷支持 subscale (如 attachment 的 4 个 subscale)
 */

import type {
  Answer, MBTIQuestion, SBTIQuestion, GenericQuestion,
  DimensionScore, QuizResult, QuizType
} from '@yourself/shared/types';

const MBTI_NAMES: Record<string, string> = {
  ISTJ: '物流师', ISFJ: '守卫者', INFJ: '提倡者', INTJ: '建筑师',
  ISTP: '鉴赏家', ISFP: '探险家', INFP: '调停者', INTP: '逻辑学家',
  ESTP: '企业家', ESFP: '表演者', ENFP: '竞选者', ENTP: '辩论家',
  ESTJ: '总经理', ESFJ: '执政官', ENFJ: '主人公', ENTJ: '指挥官',
};

const MBTI_DIM_LABELS: Array<[string, string]> = [
  ['E 外向', 'I 内向'],
  ['S 实感', 'N 直觉'],
  ['T 思考', 'F 情感'],
  ['J 判断', 'P 感知'],
];

// =====================================================
// MBTI 计分
// =====================================================

export function scoreMBTI(answers: Answer[], pool: MBTIQuestion[]): {
  code: string;
  dimensions: DimensionScore[];
} {
  const map = new Map(pool.map(q => [q.id, q]));
  const counts: Record<string, number> = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };

  for (const a of answers) {
    const q = map.get(a.qid);
    if (!q) continue;
    if (a.choice !== 0 && a.choice !== 1) continue;
    const weight = q.weight ?? 1;
    const dim = q.dimension;
    const letter = dim[a.choice];
    const sign = q.direction;
    counts[letter] += weight * sign;
  }

  const dims: Array<[string, string]> = [['E', 'I'], ['S', 'N'], ['T', 'F'], ['J', 'P']];
  const code = dims.map(([l, r]) => (counts[l] >= counts[r] ? l : r)).join('');
  const dimensions: DimensionScore[] = MBTI_DIM_LABELS.map(([lLabel, rLabel], i) => {
    const [l, r] = dims[i];
    // 累加正反向权重, 算绝对倾向 (不算方向)
    const lWeight = Math.max(0, counts[l]);   // 第一字母加分
    const rWeight = Math.max(0, counts[r]);   // 第二字母加分
    const lNeg = Math.abs(Math.min(0, counts[l]));  // 第一字母减分
    const rNeg = Math.abs(Math.min(0, counts[r]));  // 第二字母减分
    // l 实际倾向 = l 加分 - l 减分 (因为 l 减分其实是 r 加分)
    const lTotal = lWeight - rNeg;  // l 的"净得分"
    const rTotal = rWeight - lNeg;
    // 用绝对值算比例
    const lAbs = Math.abs(lTotal);
    const rAbs = Math.abs(rTotal);
    const total = lAbs + rAbs;
    const lPct = total === 0 ? 50 : Math.round((lAbs / total) * 100);
    const rPct = 100 - lPct;
    const dominant = lTotal > rTotal ? 'left' : lTotal < rTotal ? 'right' : 'middle';
    return {
      name: `${lLabel} / ${rLabel}`,
      left: lPct,
      right: rPct,
      dominant,
      // percent 始终是 dominant 侧的 0-100 比例
      percent: dominant === 'left' ? lPct : dominant === 'right' ? rPct : 50,
    };
  });

  return { code, dimensions };
}

// =====================================================
// SBTI 计分 (5 维度字母 + 中位数切割)
// =====================================================

const SBTI_DIM_LABELS: Array<[string, string]> = [
  ['A 主导', 'a 顺从'],
  ['B 主动', 'b 响应'],
  ['C 理性', 'c 感性'],
  ['D 计划', 'd 灵活'],
  ['E 广交', 'e 深度'],
];

export function scoreSBTI(answers: Answer[], pool: SBTIQuestion[]): {
  code: string;
  dimensions: DimensionScore[];
} {
  const map = new Map(pool.map(q => [q.id, q]));
  const counts: Record<string, number> = { A: 0, a: 0, B: 0, b: 0, C: 0, c: 0, D: 0, d: 0, E: 0, e: 0 };

  for (const a of answers) {
    const q = map.get(a.qid);
    if (!q) continue;
    if (a.choice !== 0 && a.choice !== 1) continue;
    const weight = q.weight ?? 1;
    const letter = q.dimension[a.choice];
    counts[letter] = (counts[letter] ?? 0) + weight * q.direction;
  }

  const dims: Array<[string, string]> = [['A', 'a'], ['B', 'b'], ['C', 'c'], ['D', 'd'], ['E', 'e']];
  const code = dims.map(([l, r]) => (counts[l] >= counts[r] ? l.toUpperCase() : r.toUpperCase())).join('');
  const dimensions: DimensionScore[] = SBTI_DIM_LABELS.map(([lLabel, rLabel], i) => {
    const [l, r] = dims[i];
    // 同 MBTI: 净得分 = 加分 - 反向减分
    const lWeight = Math.max(0, counts[l] ?? 0);
    const rWeight = Math.max(0, counts[r] ?? 0);
    const lNeg = Math.abs(Math.min(0, counts[l] ?? 0));
    const rNeg = Math.abs(Math.min(0, counts[r] ?? 0));
    const lTotal = lWeight - rNeg;
    const rTotal = rWeight - lNeg;
    const lAbs = Math.abs(lTotal);
    const rAbs = Math.abs(rTotal);
    const total = lAbs + rAbs;
    const lPct = total === 0 ? 50 : Math.round((lAbs / total) * 100);
    const rPct = 100 - lPct;
    const dominant = lTotal > rTotal ? 'left' : lTotal < rTotal ? 'right' : 'middle';
    return {
      name: `${lLabel} / ${rLabel}`,
      left: lPct,
      right: rPct,
      dominant,
      percent: dominant === 'left' ? lPct : dominant === 'right' ? rPct : 50,
    };
  });

  return { code, dimensions };
}

// =====================================================
// 通用问卷计分 (1-5 李克特, 反向题自动翻转)
// 支持 subscale: 同一问卷可以分多个维度
// =====================================================

const ATTACHMENT_LABELS: Record<string, string> = {
  anxiety: '焦虑倾向 / 安全感',
  avoidance: '回避倾向 / 亲密感',
  security: '安全感 / 整体安全',
  disorganization: '混乱倾向 / 反应稳定',
};

const ATTACHMENT_TYPES: Record<string, string> = {
  // anxiety 低 + avoidance 低 = 安全型
  // anxiety 高 + avoidance 低 = 焦虑型
  // anxiety 低 + avoidance 高 = 回避型
  // anxiety 高 + avoidance 高 = 混乱型
  secure: '安全型',
  anxious: '焦虑型',
  avoidant: '回避型',
  disorganized: '混乱型',
};

export interface GenericScore {
  code: string;
  score: number;
  level: 'low' | 'mid' | 'high';
  subscales?: Record<string, number>;
}

export function scoreGeneric(answers: Answer[], pool: GenericQuestion[]): GenericScore {
  const map = new Map(pool.map(q => [q.id, q]));

  // 按 subscale 统计
  const subscaleTotals: Record<string, number> = {};
  const subscaleCounts: Record<string, number> = {};
  let total = 0;
  let count = 0;

  for (const a of answers) {
    const q = map.get(a.qid);
    if (!q) continue;
    const v = q.reversed ? (6 - a.choice) : a.choice;
    total += v;
    count++;
    const sub = (q as any).subscale as string | undefined;
    if (sub) {
      subscaleTotals[sub] = (subscaleTotals[sub] ?? 0) + v;
      subscaleCounts[sub] = (subscaleCounts[sub] ?? 0) + 1;
    }
  }

  const avg = count === 0 ? 0 : total / count;
  const level: 'low' | 'mid' | 'high' = avg < 2.5 ? 'low' : avg < 3.8 ? 'mid' : 'high';
  let code: string = level;

  // 计算 subscales 平均分
  const subscales: Record<string, number> = {};
  for (const k of Object.keys(subscaleTotals)) {
    subscales[k] = Math.round((subscaleTotals[k] / subscaleCounts[k]) * 100) / 100;
  }

  // attachment 特殊处理: 4 个 subscale → 4 类依恋
  // 判定逻辑 (基于 ECR 研究):
  // - anxiety >= 3.5 = 高焦虑, < 3.5 = 低焦虑
  // - avoidance >= 3.5 = 高回避, < 3.5 = 低回避
  if (subscales.anxiety !== undefined && subscales.avoidance !== undefined) {
    const highAnxiety = subscales.anxiety >= 3.5;
    const highAvoidance = subscales.avoidance >= 3.5;
    if (highAnxiety && highAvoidance) code = 'disorganized';
    else if (highAnxiety) code = 'anxious';
    else if (highAvoidance) code = 'avoidant';
    else code = 'secure';
  }

  return {
    code,
    score: Math.round(avg * 100) / 100,
    level,
    subscales,
  };
}

// 暴露给 routes 用的辅助
export { ATTACHMENT_LABELS, ATTACHMENT_TYPES };
