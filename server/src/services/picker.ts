/**
 * 抽题算法
 *
 * 核心要求:
 * 1. 强随机: 用 crypto.randomInt, 不用 Math.random
 * 2. 维度均衡: MBTI 4 维度每维度抽 1/4, SBTI 5 维度每维度抽 1/5
 * 3. Fisher-Yates 洗牌
 * 4. 输出顺序随机(避免用户背答案)
 */

import { randomInt } from 'node:crypto';
import type { BaseQuestion, MBTIQuestion, SBTIDimension, SBTIQuestion, Question, MBTIDimension, GenericQuestion } from '@yourself/shared/types';

// 强随机浮点 [0, 1)
export function cryptoRandom(): number {
  // randomInt(min, max) - max exclusive
  return randomInt(0, 1_000_000) / 1_000_000;
}

// Fisher-Yates 洗牌 (原地)
export function shuffle<T>(arr: T[], rng: () => number = cryptoRandom): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * MBTI 抽题
 * 池 200 题 (4 维度 × 50), 抽 size 道 (60 或 80)
 * 策略: 每维度先抽 floor(size/4) 道, 不足从池中补
 */
export function pickMBTI(pool: MBTIQuestion[], size: number): MBTIQuestion[] {
  if (size < 1 || size > pool.length) {
    throw new Error(`pickMBTI: size ${size} out of range (1..${pool.length})`);
  }

  const buckets: Record<MBTIDimension, MBTIQuestion[]> = { EI: [], SN: [], TF: [], JP: [] };
  for (const q of pool) {
    if (!buckets[q.dimension]) {
      throw new Error(`MBTI question ${q.id} has invalid dimension ${q.dimension}`);
    }
    buckets[q.dimension].push(q);
  }

  // 每个维度打乱
  for (const k of Object.keys(buckets) as MBTIDimension[]) {
    buckets[k] = shuffle(buckets[k]);
  }

  const perDim = Math.floor(size / 4);  // 60 -> 15, 80 -> 20
  const remainder = size - perDim * 4;  // 0

  const picked: MBTIQuestion[] = [];
  for (const k of ['EI', 'SN', 'TF', 'JP'] as MBTIDimension[]) {
    picked.push(...buckets[k].slice(0, perDim));
  }

  // 补余数 (60/4=15 整除, 80/4=20 整除, 这里一般不会进)
  if (remainder > 0) {
    const used = new Set(picked.map(q => q.id));
    const rest = shuffle(pool.filter(q => !used.has(q.id)));
    picked.push(...rest.slice(0, remainder));
  }

  // 最终再洗一次, 维度乱序
  return shuffle(picked);
}

/**
 * SBTI 抽题
 * 池 150 题 (5 维度 × 30), 抽 50 道
 */
export function pickSBTI(pool: SBTIQuestion[], size: number = 50): SBTIQuestion[] {
  if (size < 1 || size > pool.length) {
    throw new Error(`pickSBTI: size ${size} out of range`);
  }

  const buckets: Record<SBTIDimension, SBTIQuestion[]> = { A: [], B: [], C: [], D: [], E: [] };
  for (const q of pool) {
    if (!buckets[q.dimension]) {
      throw new Error(`SBTI question ${q.id} has invalid dimension ${q.dimension}`);
    }
    buckets[q.dimension].push(q);
  }

  for (const k of Object.keys(buckets) as SBTIDimension[]) {
    buckets[k] = shuffle(buckets[k]);
  }

  // 5 维度均衡
  const perDim = Math.floor(size / 5);  // 50/5 = 10
  const picked: SBTIQuestion[] = [];
  for (const k of Object.keys(buckets) as SBTIDimension[]) {
    picked.push(...buckets[k].slice(0, perDim));
  }

  return shuffle(picked);
}

/**
 * 通用题抽题 (attachment / split / sleep / wellness)
 * 池随机抽 size 道, 无维度均衡需求
 */
export function pickGeneric(pool: GenericQuestion[], size: number): GenericQuestion[] {
  if (size < 1 || size > pool.length) {
    throw new Error(`pickGeneric: size ${size} out of range`);
  }
  return shuffle(pool).slice(0, size);
}

// =====================================================
// 推送给前端的瘦身题目 (去掉答案字段, 减小 payload)
// =====================================================

/**
 * 给前端的题目只含 id/text/options/scale
 * 不含 dimension/direction/weight/reversed 这些计分信息
 * 计分由服务端在 submit 时根据原题池重新计算
 */
export function toClientQuestion(q: Question): BaseQuestion & { scale?: number } {
  const base: BaseQuestion & { scale?: number } = {
    id: q.id,
    text: q.text,
    options: q.options,
  };
  if ('scale' in q && q.scale) base.scale = q.scale;
  return base;
}
