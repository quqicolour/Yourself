// 共享类型：前后端都用
// 注意：抖音小程序前端和 Node.js 后端都引用这里

// =====================================================
// 测试类型
// =====================================================

export type QuizType =
  | 'mbti'        // MBTI 16 型人格 (200 题池, 抽 60/80)
  | 'sbti'        // SBTI 5 维度人格 (150 题池, 抽 50)
  | 'attachment'  // 依赖型人格倾向 (100 题池, 抽 40)
  | 'split'       // 自我觉察倾向 (100 题池, 抽 40) - 改名版, 规避"人格分裂"合规
  | 'sleep'       // 失眠倾向 (80 题池, 抽 30)
  | 'wellness';   // 心理健康建议（短问卷, 20 题）

export const QUIZ_META: Record<QuizType, { name: string; poolSize: number; pickSize: number[]; desc: string }> = {
  mbti:       { name: 'MBTI 性格类型',   poolSize: 200, pickSize: [60, 80], desc: '基于 4 维度人格倾向的参考性测试' },
  sbti:       { name: 'SBTI 性格类型',   poolSize: 150, pickSize: [50],     desc: '5 维度人格倾向参考' },
  attachment: { name: '依恋类型倾向',    poolSize: 100, pickSize: [40],     desc: '亲密关系中的依恋模式倾向' },
  split:      { name: '自我觉察倾向',    poolSize: 100, pickSize: [40],     desc: '内在一致性倾向参考' },
  sleep:      { name: '睡眠质量评估',    poolSize: 80,  pickSize: [30],     desc: '近 2 周睡眠情况参考' },
  wellness:   { name: '心理健康建议',    poolSize: 20,  pickSize: [20],     desc: '短问卷, 给出日常建议' },
};

// =====================================================
// 题目
// =====================================================

export type MBTIDimension = 'EI' | 'SN' | 'TF' | 'JP';
export type SBTIDimension = 'A' | 'B' | 'C' | 'D' | 'E';

export interface BaseQuestion {
  id: string;
  text: string;
  // MBTI/SBTI 二选一: 2 元素
  // 通用问卷李克特: 3/5/7 元素
  options: string[];
  tags?: string[];
}

export interface MBTIQuestion extends BaseQuestion {
  type: 'mbti';
  dimension: MBTIDimension;
  direction: 1 | -1;
  weight?: number;
}

export interface SBTIQuestion extends BaseQuestion {
  type: 'sbti';
  dimension: SBTIDimension;
  direction: 1 | -1;
  weight?: number;
}

export interface GenericQuestion extends BaseQuestion {
  type: 'attachment' | 'split' | 'sleep' | 'wellness';
  scale?: 3 | 5 | 7;
  reversed?: boolean;
}

export type Question = MBTIQuestion | SBTIQuestion | GenericQuestion;

// =====================================================
// 答案 + 会话
// =====================================================

export interface Answer {
  qid: string;
  choice: number;
}

export interface StartQuizReq {
  type: QuizType;
  size: number;
  openid?: string;
}

export interface StartQuizRes {
  quizId: string;
  questions: BaseQuestion[];
  total: number;
}

export interface SubmitQuizReq {
  quizId: string;
  answers: Answer[];
  openid?: string;
}

export interface DimensionScore {
  name: string;
  left: number;
  right: number;
  dominant: 'left' | 'right' | 'middle';
  percent: number;
}

export interface QuizResult {
  quizId: string;
  type: QuizType;
  code: string;
  codeName: string;
  dimensions: DimensionScore[];
  analysis: string;
  suggestions: string[];
  disclaimer: string;
  shareText: string;
}

// =====================================================
// 合规文案
// =====================================================

export const BANNED_TERMS = [
  '诊断', '确诊', '治疗', '治愈', '康复',
  '精神病', '抑郁症', '焦虑症', '狂躁症', '双相',
  '精神分裂', '人格分裂', '变态', '反社会人格',
  '患者', '病态', '临床', '处方', '药物',
];

export const DISCLAIMER = '本测试结果仅供个人兴趣参考, 不构成医学诊断或心理治疗建议。如有持续困扰, 请咨询专业心理咨询师或医疗机构。';
