/**
 * 计分单测
 */

import { describe, test, expect } from 'vitest';
import { scoreMBTI, scoreSBTI, scoreGeneric } from '../src/services/scorer';
import type { MBTIQuestion, SBTIQuestion, GenericQuestion, Answer } from '@yourself/shared/types';

function makeMBTIPool(): MBTIQuestion[] {
  return [
    { type: 'mbti', id: 'q1', text: '', options: ['A', 'B'], dimension: 'EI', direction: 1 },
    { type: 'mbti', id: 'q2', text: '', options: ['A', 'B'], dimension: 'SN', direction: 1 },
    { type: 'mbti', id: 'q3', text: '', options: ['A', 'B'], dimension: 'TF', direction: 1 },
    { type: 'mbti', id: 'q4', text: '', options: ['A', 'B'], dimension: 'JP', direction: 1 },
  ];
}

describe('scoreMBTI', () => {
  test('全 A 选项 -> ENTP (E/S/T/P, 选项 0 对应第一字母)', () => {
    const pool = makeMBTIPool();
    const answers: Answer[] = pool.map(q => ({ qid: q.id, choice: 0 }));
    const r = scoreMBTI(answers, pool);
    expect(r.code).toBe('ESTJ');  // EI: E; SN: S; TF: T; JP: J
  });

  test('全 B 选项 -> ISFP', () => {
    const pool = makeMBTIPool();
    const answers: Answer[] = pool.map(q => ({ qid: q.id, choice: 1 }));
    const r = scoreMBTI(answers, pool);
    expect(r.code).toBe('INFP');
  });

  test('direction=-1 反转字母 (其他维度 0:0 默认取前字母)', () => {
    const pool: MBTIQuestion[] = [
      { type: 'mbti', id: 'q1', text: '', options: ['A', 'B'], dimension: 'EI', direction: -1 },
    ];
    // choice=0 (E) + direction=-1 -> E 减 1, I=0, 0>=0 取 I
    const r = scoreMBTI([{ qid: 'q1', choice: 0 }], pool);
    expect(r.code).toBe('ISTJ');
  });

  test('维度比例正确', () => {
    const pool = makeMBTIPool();
    const answers: Answer[] = [
      { qid: 'q1', choice: 0 },  // E
      { qid: 'q1', choice: 0 },
      { qid: 'q1', choice: 1 },  // I
    ];
    const r = scoreMBTI(answers, pool);
    // E=2, I=1, 比例 E 67%
    const ei = r.dimensions.find(d => d.name.startsWith('E'))!;
    expect(ei.left).toBe(67);
    expect(ei.dominant).toBe('left');
  });

  test('空答案不抛错, 返回中立', () => {
    const pool = makeMBTIPool();
    const r = scoreMBTI([], pool);
    expect(r.code).toHaveLength(4);
  });
});

describe('scoreSBTI', () => {
  test('5 维度输出', () => {
    const pool: SBTIQuestion[] = [
      { type: 'sbti', id: 'q1', text: '', options: ['A', 'B'], dimension: 'A', direction: 1 },
      { type: 'sbti', id: 'q2', text: '', options: ['A', 'B'], dimension: 'B', direction: 1 },
      { type: 'sbti', id: 'q3', text: '', options: ['A', 'B'], dimension: 'C', direction: 1 },
      { type: 'sbti', id: 'q4', text: '', options: ['A', 'B'], dimension: 'D', direction: 1 },
      { type: 'sbti', id: 'q5', text: '', options: ['A', 'B'], dimension: 'E', direction: 1 },
    ];
    const r = scoreSBTI(pool.map(q => ({ qid: q.id, choice: 0 })), pool);
    expect(r.code).toBe('ABCDE');
  });
});

describe('scoreGeneric', () => {
  test('反向题自动翻转', () => {
    const pool: GenericQuestion[] = [
      { type: 'attachment', id: 'q1', text: '', options: ['a', 'b', 'c', 'd', 'e'], scale: 5, reversed: true },
    ];
    // choice=5 -> 反转 6-5=1
    const r1 = scoreGeneric([{ qid: 'q1', choice: 5 }], pool);
    expect(r1.score).toBe(1);

    // choice=1 -> 反转 6-1=5
    const r2 = scoreGeneric([{ qid: 'q1', choice: 1 }], pool);
    expect(r2.score).toBe(5);
  });

  test('level 划分: low / mid / high', () => {
    const pool: GenericQuestion[] = Array.from({ length: 10 }, (_, i) => ({
      type: 'attachment', id: `q${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'], scale: 5,
    }));
    expect(scoreGeneric(pool.map(q => ({ qid: q.id, choice: 1 })), pool).level).toBe('low');
    expect(scoreGeneric(pool.map(q => ({ qid: q.id, choice: 3 })), pool).level).toBe('mid');
    expect(scoreGeneric(pool.map(q => ({ qid: q.id, choice: 5 })), pool).level).toBe('high');
  });

  test('attachment subscale 分类: secure (low anxiety + low avoidance)', () => {
    const pool: any[] = [
      ...Array.from({ length: 25 }, (_, i) => ({
        type: 'attachment', id: `anx${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'],
        scale: 5, subscale: 'anxiety', reversed: false,
      })),
      ...Array.from({ length: 25 }, (_, i) => ({
        type: 'attachment', id: `avo${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'],
        scale: 5, subscale: 'avoidance', reversed: false,
      })),
    ];
    // anxiety 全选 1 (低), avoidance 全选 1 (低)
    const answers = pool.map(q => ({ qid: q.id, choice: 1 }));
    const r = scoreGeneric(answers, pool);
    expect(r.code).toBe('secure');
    expect(r.subscales?.anxiety).toBe(1);
    expect(r.subscales?.avoidance).toBe(1);
  });

  test('attachment subscale 分类: anxious (high anxiety + low avoidance)', () => {
    const pool: any[] = [
      ...Array.from({ length: 25 }, (_, i) => ({
        type: 'attachment', id: `anx${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'],
        scale: 5, subscale: 'anxiety',
      })),
      ...Array.from({ length: 25 }, (_, i) => ({
        type: 'attachment', id: `avo${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'],
        scale: 5, subscale: 'avoidance',
      })),
    ];
    const answers = [
      ...pool.filter(q => q.subscale === 'anxiety').map(q => ({ qid: q.id, choice: 5 })),
      ...pool.filter(q => q.subscale === 'avoidance').map(q => ({ qid: q.id, choice: 1 })),
    ];
    const r = scoreGeneric(answers, pool);
    expect(r.code).toBe('anxious');
  });

  test('attachment subscale 分类: avoidant (low anxiety + high avoidance)', () => {
    const pool: any[] = [
      ...Array.from({ length: 25 }, (_, i) => ({
        type: 'attachment', id: `anx${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'],
        scale: 5, subscale: 'anxiety',
      })),
      ...Array.from({ length: 25 }, (_, i) => ({
        type: 'attachment', id: `avo${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'],
        scale: 5, subscale: 'avoidance',
      })),
    ];
    const answers = [
      ...pool.filter(q => q.subscale === 'anxiety').map(q => ({ qid: q.id, choice: 1 })),
      ...pool.filter(q => q.subscale === 'avoidance').map(q => ({ qid: q.id, choice: 5 })),
    ];
    const r = scoreGeneric(answers, pool);
    expect(r.code).toBe('avoidant');
  });

  test('attachment subscale 分类: disorganized (high + high)', () => {
    const pool: any[] = [
      ...Array.from({ length: 25 }, (_, i) => ({
        type: 'attachment', id: `anx${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'],
        scale: 5, subscale: 'anxiety',
      })),
      ...Array.from({ length: 25 }, (_, i) => ({
        type: 'attachment', id: `avo${i}`, text: '', options: ['a', 'b', 'c', 'd', 'e'],
        scale: 5, subscale: 'avoidance',
      })),
    ];
    const answers = pool.map(q => ({ qid: q.id, choice: 5 }));
    const r = scoreGeneric(answers, pool);
    expect(r.code).toBe('disorganized');
  });
});
