/**
 * 合规文案过滤
 *
 * 上线前最后一道防线: 所有推送给用户的文案必须过这里
 * - 命中 BANNED_TERMS 抛错 (开发期能马上发现)
 * - 返回 WARNING (运营期可人工确认)
 */

// 严禁出现的词（命中即被过滤/拒绝）
// 复制自 shared/types.ts, 避免相对路径 import 引发 vitest alias 问题
const BANNED_TERMS: string[] = [
  '诊断', '确诊', '治疗', '治愈', '康复',
  '精神病', '抑郁症', '焦虑症', '狂躁症', '双相',
  '精神分裂', '人格分裂', '变态', '反社会人格',
  '患者', '病态', '临床', '处方', '药物',
];

const DISCLAIMER = '本测试结果仅供个人兴趣参考, 不构成医学诊断或心理治疗建议。如有持续困扰, 请咨询专业心理咨询师或医疗机构。';

export class ComplianceError extends Error {
  constructor(public term: string, public context: string) {
    super(`合规违规: 在 [${context}] 中发现违禁词 "${term}"`);
    this.name = 'ComplianceError';
  }
}

export function checkText(text: string, context: string): void {
  for (const term of BANNED_TERMS) {
    if (text.includes(term)) {
      throw new ComplianceError(term, context);
    }
  }
}

export function checkAll(texts: Record<string, string>): void {
  for (const [ctx, t] of Object.entries(texts)) {
    checkText(t, ctx);
  }
}

export function withDisclaimer<T extends Record<string, any>>(result: T): T & { disclaimer: string } {
  return { ...result, disclaimer: DISCLAIMER };
}
