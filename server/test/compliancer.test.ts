/**
 * 合规文案单测
 * 关键: 所有推给用户的结果文案必须过这一关
 */

import { describe, test, expect } from 'vitest';
import { checkText, checkAll, ComplianceError, withDisclaimer } from '../src/services/compliancer.js';

describe('checkText', () => {
  test('合规文案不抛错', () => {
    expect(() => checkText('这是一个参考性测试', 'test')).not.toThrow();
  });

  test('违禁词 "诊断" 抛错', () => {
    expect(() => checkText('你的诊断结果是', 'test')).toThrow(ComplianceError);
  });

  test('违禁词 "治疗" 抛错', () => {
    expect(() => checkText('建议接受治疗', 'test')).toThrow(ComplianceError);
  });

  test('违禁词 "抑郁症" 抛错', () => {
    expect(() => checkText('可能是抑郁症倾向', 'test')).toThrow(ComplianceError);
  });

  test('违禁词 "人格分裂" 抛错 (这正是我们改名要避开的)', () => {
    expect(() => checkText('测出人格分裂倾向', 'test')).toThrow(ComplianceError);
  });

  test('"精神病" 抛错', () => {
    expect(() => checkText('精神病倾向', 'test')).toThrow(ComplianceError);
  });
});

describe('checkAll', () => {
  test('所有文案合规', () => {
    expect(() => checkAll({
      a: '分析文本 1',
      b: '分析文本 2',
    })).not.toThrow();
  });

  test('任何一个不合规都抛错', () => {
    expect(() => checkAll({
      a: '合规文本',
      b: '你是抑郁症倾向',
    })).toThrow();
  });
});

describe('withDisclaimer', () => {
  test('注入 disclaimer 字段 (始终注入标准免责)', () => {
    const r = withDisclaimer({ foo: 'bar' });
    expect(r.disclaimer).toContain('不构成');
  });

  test('总是用标准 disclaimer 覆盖', () => {
    // 设计: 合规免责统一由服务端注入, 前端不能自定义
    const r = withDisclaimer({ disclaimer: '自定义' });
    expect(r.disclaimer).toContain('不构成');
  });
});
