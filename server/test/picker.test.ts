/**
 * 抽题算法单测
 * 覆盖:
 * 1. 维度均衡
 * 2. 数量正确
 * 3. 强随机性
 * 4. 异常输入
 */

import { describe, test, expect } from 'vitest';
import { pickMBTI, pickSBTI, pickGeneric, shuffle, cryptoRandom } from '../src/services/picker';
import type { MBTIQuestion, SBTIQuestion, GenericQuestion } from '@yourself/shared/types';

// 造一个 200 题的 MBTI 池
function makeMBTIPool(n = 200): MBTIQuestion[] {
  const dims: Array<'EI' | 'SN' | 'TF' | 'JP'> = ['EI', 'SN', 'TF', 'JP'];
  const arr: MBTIQuestion[] = [];
  for (let i = 0; i < n; i++) {
    const d = dims[i % 4];
    arr.push({
      type: 'mbti',
      id: `mbti-${String(i).padStart(3, '0')}`,
      text: `题 ${i}`,
      options: ['A', 'B'],
      dimension: d,
      direction: 1,
    });
  }
  return arr;
}

function makeSBTIPool(n = 150): SBTIQuestion[] {
  const dims: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];
  const arr: SBTIQuestion[] = [];
  for (let i = 0; i < n; i++) {
    const d = dims[i % 5];
    arr.push({
      type: 'sbti',
      id: `sbti-${String(i).padStart(3, '0')}`,
      text: `题 ${i}`,
      options: ['A', 'B'],
      dimension: d,
      direction: 1,
    });
  }
  return arr;
}

function makeGenericPool(n = 100): GenericQuestion[] {
  return Array.from({ length: n }, (_, i) => ({
    type: 'attachment',
    id: `gen-${i}`,
    text: `题 ${i}`,
    options: ['a', 'b', 'c', 'd', 'e'],
    scale: 5,
  }));
}

describe('cryptoRandom', () => {
  test('范围 [0, 1)', () => {
    for (let i = 0; i < 1000; i++) {
      const v = cryptoRandom();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  test('分布大致均匀 (10000 次抽样)', () => {
    const buckets = new Array(10).fill(0);
    for (let i = 0; i < 10000; i++) {
      buckets[Math.floor(cryptoRandom() * 10)]++;
    }
    for (const c of buckets) {
      expect(c).toBeGreaterThan(800);
      expect(c).toBeLessThan(1200);
    }
  });
});

describe('shuffle', () => {
  test('不改变元素', () => {
    const a = [1, 2, 3, 4, 5];
    const b = shuffle(a);
    expect(b.sort()).toEqual(a.sort());
  });

  test('两次洗牌结果不同 (100 元素)', () => {
    const a = Array.from({ length: 100 }, (_, i) => i);
    const b1 = shuffle(a);
    const b2 = shuffle(a);
    // 100 元素完全洗到相同位置的概率约 1/100!, 实际上不可能
    expect(b1).not.toEqual(b2);
  });
});

describe('pickMBTI', () => {
  test('60 题: 每维度 15 道', () => {
    const picked = pickMBTI(makeMBTIPool(200), 60);
    expect(picked).toHaveLength(60);
    const counts: Record<string, number> = { EI: 0, SN: 0, TF: 0, JP: 0 };
    for (const q of picked) counts[q.dimension]++;
    expect(counts.EI).toBe(15);
    expect(counts.SN).toBe(15);
    expect(counts.TF).toBe(15);
    expect(counts.JP).toBe(15);
  });

  test('80 题: 每维度 20 道', () => {
    const picked = pickMBTI(makeMBTIPool(200), 80);
    expect(picked).toHaveLength(80);
    const counts: Record<string, number> = { EI: 0, SN: 0, TF: 0, JP: 0 };
    for (const q of picked) counts[q.dimension]++;
    expect(counts.EI).toBe(20);
    expect(counts.SN).toBe(20);
    expect(counts.TF).toBe(20);
    expect(counts.JP).toBe(20);
  });

  test('两次抽题结果不同 (随机性)', () => {
    const pool = makeMBTIPool(200);
    const a = pickMBTI(pool, 60).map(q => q.id);
    const b = pickMBTI(pool, 60).map(q => q.id);
    expect(a).not.toEqual(b);
  });

  test('50 次抽题不重复 (大致不同, 概率 0)', () => {
    const pool = makeMBTIPool(200);
    const seen = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const ids = pickMBTI(pool, 60).map(q => q.id).sort().join(',');
      seen.add(ids);
    }
    // 50 次里至少 49 次应该不同 (允许极少次巧合)
    expect(seen.size).toBeGreaterThanOrEqual(49);
  });

  test('size 越界报错', () => {
    expect(() => pickMBTI(makeMBTIPool(200), 0)).toThrow();
    expect(() => pickMBTI(makeMBTIPool(200), 201)).toThrow();
  });

  test('小池子也能跑 (60 题, 60 道可用)', () => {
    // 每维度 15 道
    const small = makeMBTIPool(60);
    const picked = pickMBTI(small, 60);
    expect(picked).toHaveLength(60);
  });
});

describe('pickSBTI', () => {
  test('50 题: 每维度 10 道', () => {
    const picked = pickSBTI(makeSBTIPool(150), 50);
    expect(picked).toHaveLength(50);
    const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
    for (const q of picked) counts[q.dimension]++;
    for (const v of Object.values(counts)) expect(v).toBe(10);
  });
});

describe('pickGeneric', () => {
  test('40 题随机抽', () => {
    const picked = pickGeneric(makeGenericPool(100), 40);
    expect(picked).toHaveLength(40);
  });

  test('两次抽题不同', () => {
    const pool = makeGenericPool(100);
    const a = pickGeneric(pool, 40).map(q => q.id);
    const b = pickGeneric(pool, 40).map(q => q.id);
    expect(a).not.toEqual(b);
  });
});
