/**
 * /api/quiz/submit
 * - 校验 quizId
 * - 校验答案完整性
 * - 服务端权威计分
 * - 返回结果 + 强制免责声明
 *
 * 关键安全点:
 * 1. 不信任客户端传来的题目 (防篡改)
 * 2. 从 session 里取 qid 序列, 重新从原题库查
 * 3. 计分逻辑全在服务端
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { DISCLAIMER, type DimensionScore, type QuizResult, type SubmitQuizReq } from '@yourself/shared/types';
import { getPool } from '../services/loader';
import { scoreMBTI, scoreSBTI, scoreGeneric, ATTACHMENT_LABELS, ATTACHMENT_TYPES } from '../services/scorer';
import { getSession, saveAnswers, deleteSession } from '../services/session';
import { checkText } from '../services/compliancer';

const MBTI_NAMES: Record<string, string> = {
  ISTJ: '物流师', ISFJ: '守卫者', INFJ: '提倡者', INTJ: '建筑师',
  ISTP: '鉴赏家', ISFP: '探险家', INFP: '调停者', INTP: '逻辑学家',
  ESTP: '企业家', ESFP: '表演者', ENFP: '竞选者', ENTP: '辩论家',
  ESTJ: '总经理', ESFJ: '执政官', ENFJ: '主人公', ENTJ: '指挥官',
};

// SBTI 5 维 32 种组合的命名映射
// 用维度字母组合作为 key
const SBTI_NAMES: Record<string, string> = {
  ABCDE: '全能型领导者',  // 主导+主动+理性+计划+广交
  ABCDe: '战略家',
  ABcDE: '行动派',
  ABcDe: '实干型',
  AbCDE: '审慎分析者',
  AbCDe: '内敛思想家',
  AbcDE: '稳定支持者',
  AbcDe: '温和守望者',
  // 简化: 其它组合走默认
};

const GENERIC_NAMES: Record<string, string> = {
  secure: '安全型',
  anxious: '焦虑型',
  avoidant: '回避型',
  disorganized: '混乱型',
  low: '状态良好',
  mid: '存在困扰',
  high: '困扰较明显',
};

function buildDimensionsFromSubscales(subscales: Record<string, number>): DimensionScore[] {
  return Object.entries(subscales).map(([key, value]) => {
    const label = ATTACHMENT_LABELS[key] ?? key;
    // 把 1-5 分映射到 0-100
    const percent = Math.round(((value - 1) / 4) * 100);
    return {
      name: label,
      left: 0,
      right: 0,
      dominant: 'middle' as const,
      percent: value,  // 1-5 平均分
    };
  });
}

export async function submitQuizRoute(app: FastifyInstance) {
  app.post('/api/quiz/submit', async (req: any, reply: any) => {
    const { quizId, answers } = req.body as SubmitQuizReq;

    // 1. 查 session
    const session = getSession(quizId);
    if (!session) {
      return reply.code(404).send({ error: 'session 已过期或不存在, 请重新开始测试' });
    }

    // 2. 校验答案数量
    if (!Array.isArray(answers) || answers.length !== session.size) {
      return reply.code(400).send({ error: `需要 ${session.size} 个答案, 收到 ${answers?.length ?? 0}` });
    }

    // 3. 校验每个 qid 都在 session.qids 中
    const validQids = new Set(session.qids);
    for (const a of answers) {
      if (!validQids.has(a.qid)) {
        return reply.code(400).send({ error: `非法 qid: ${a.qid}` });
      }
    }

    // 4. 存答案
    saveAnswers(quizId, answers);

    // 5. 计分
    const pool = getPool(session.type);
    let result: Omit<QuizResult, 'disclaimer' | 'shareText'>;

    if (session.type === 'mbti') {
      const scored = scoreMBTI(answers, pool as any);
      const name = MBTI_NAMES[scored.code] ?? '未分类';
      const analysis = `${scored.code} (${name}) 是一种常见的人格倾向参考. 解读请结合维度比例而非仅看字母.`;
      checkText(analysis, 'mbti-analysis');
      result = {
        quizId,
        type: 'mbti',
        code: scored.code,
        codeName: name,
        dimensions: scored.dimensions,
        analysis,
        suggestions: [
          '人格倾向无优劣, 不必强求改变',
          '结果仅供参考, 真正认识自己需要长期实践',
          '在不同场景下, 你的倾向可能表现不同',
        ],
      };
    } else if (session.type === 'sbti') {
      const scored = scoreSBTI(answers, pool as any);
      const name = SBTI_NAMES[scored.code] ?? `SBTI-${scored.code}`;
      const analysis = `你的 SBTI 倾向为 ${scored.code}. 5 维度比例可作为日常决策的参考, 解读请结合具体维度.`;
      checkText(analysis, 'sbti-analysis');
      result = {
        quizId,
        type: 'sbti',
        code: scored.code,
        codeName: name,
        dimensions: scored.dimensions,
        analysis,
        suggestions: [
          '5 个维度无优劣, 都是人格的不同面向',
          '高维度的特征可以成为你的优势',
          '结果仅供参考, 不要给自己贴标签',
        ],
      };
    } else if (session.type === 'attachment') {
      const scored = scoreGeneric(answers, pool as any);
      const name = GENERIC_NAMES[scored.code] ?? scored.code;
      const subText = scored.subscales
        ? Object.entries(scored.subscales)
            .map(([k, v]) => `${ATTACHMENT_LABELS[k] || k}: ${v}/5`)
            .join(', ')
        : '';
      const analysis = `你的依恋类型倾向为 ${name}. ${subText ? `具体维度: ${subText}. ` : ''}依恋类型是亲密关系中的倾向, 不是固定标签, 可以通过自我觉察成长.`;
      checkText(analysis, 'attachment-analysis');
      result = {
        quizId,
        type: 'attachment',
        code: scored.code,
        codeName: name,
        dimensions: scored.subscales ? buildDimensionsFromSubscales(scored.subscales) : [{
          name: '依恋倾向', left: 0, right: 0, dominant: 'middle', percent: scored.score,
        }],
        analysis,
        suggestions: getAttachmentSuggestions(scored.code),
      };
    } else if (session.type === 'split') {
      const scored = scoreGeneric(answers, pool as any);
      const name = GENERIC_NAMES[scored.code] ?? scored.code;
      const subText = scored.subscales
        ? Object.entries(scored.subscales)
            .map(([k, v]) => `${k}: ${v}/5`)
            .join(', ')
        : '';
      const analysis = `你的自我觉察倾向为 ${name}. ${subText ? `具体维度: ${subText}. ` : ''}这反映的是日常自我观察的整合度, 所有人都可以提升.`;
      checkText(analysis, 'split-analysis');
      result = {
        quizId,
        type: 'split',
        code: scored.code,
        codeName: name,
        dimensions: scored.subscales ? buildDimensionsFromSubscales(scored.subscales) : [{
          name: '整合度', left: 0, right: 0, dominant: 'middle', percent: scored.score,
        }],
        analysis,
        suggestions: [
          '保持自我觉察, 留意行为和价值观的一致',
          '记录情绪日记, 提升自我了解',
          '定期反思, 看见自己的变化',
        ],
      };
    } else {
      // sleep / wellness
      const scored = scoreGeneric(answers, pool as any);
      const name = GENERIC_NAMES[scored.level] ?? scored.level;
      const analysis = `基于本次短问卷, 你的得分 ${scored.score}/5. 仅供参考, 不构成任何专业建议.`;
      checkText(analysis, `${session.type}-analysis`);
      result = {
        quizId,
        type: session.type,
        code: scored.level,
        codeName: name,
        dimensions: [{
          name: '得分', left: 0, right: 0, dominant: 'middle', percent: scored.score,
        }],
        analysis,
        suggestions: getSleepSuggestions(scored.level),
      };
    }

    // 6. 合规文案检查 + 强制免责
    const final: QuizResult = {
      ...result,
      disclaimer: DISCLAIMER,
      shareText: `我的测试结果是 ${result.code} (${result.codeName}). 来测一下你的`,
    };

    // 7. 提交后清 session, 防止重复提交
    deleteSession(quizId);

    return reply.send(final);
  });
}

function getAttachmentSuggestions(code: string): string[] {
  switch (code) {
    case 'secure':
      return [
        '继续维持健康的边界和沟通',
        '在关系中保持好奇和开放',
        '你的安全感可以成为他人的支持',
      ];
    case 'anxious':
      return [
        '练习自我安抚, 减少对外界确认的依赖',
        '在关系中表达需求, 而不是猜测',
        '关注自己的内在价值, 而非伴侣的反应',
      ];
    case 'avoidant':
      return [
        '练习适度示弱, 体验被支持的感觉',
        '提醒自己: 亲密不等于失去自我',
        '给伴侣一些情感回应, 哪怕不习惯',
      ];
    case 'disorganized':
      return [
        '认识到自己的反应模式, 给自己空间',
        '考虑寻求专业支持, 探索内在冲突',
        '在安全的关系中, 慢慢练习稳定表达',
      ];
    default:
      return ['继续了解自己'];
  }
}

function getSleepSuggestions(level: string): string[] {
  switch (level) {
    case 'low':
      return [
        '保持规律作息, 你的睡眠状态良好',
        '继续避免睡前使用电子设备',
        '适度运动有助睡眠质量',
      ];
    case 'mid':
      return [
        '尝试固定上床和起床时间',
        '睡前 30 分钟避免屏幕和咖啡',
        '营造安静、凉爽、黑暗的睡眠环境',
        '如持续困扰, 建议寻求专业支持',
      ];
    case 'high':
      return [
        '建议关注睡眠问题, 寻求专业评估',
        '建立规律的睡眠仪式',
        '限制日间咖啡因摄入',
        '考虑咨询专业心理咨询师或医生',
      ];
    default:
      return ['保持健康生活方式'];
  }
}
