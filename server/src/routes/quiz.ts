/**
 * /api/quiz/start
 * - 接收 type + size
 * - 服务端抽题
 * - 创建 session
 * - 返回 quizId + 推送给前端的瘦身题目
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { QUIZ_META, type QuizType, type StartQuizRes } from '@yourself/shared/types';
import { getPool } from '../services/loader';
import { pickMBTI, pickSBTI, pickGeneric, toClientQuestion } from '../services/picker';
import { createSession } from '../services/session';

interface StartBody {
  type: QuizType;
  size: number;
  openid?: string;
}

export async function startQuizRoute(app: FastifyInstance) {
  app.post<{ Body: StartBody }>('/api/quiz/start', async (req: FastifyRequest<{ Body: StartBody }>, reply: FastifyReply) => {
    const { type, size, openid } = req.body;

    // 1. 校验 type
    if (!type || !(type in QUIZ_META)) {
      return reply.code(400).send({ error: 'invalid type' });
    }

    // 2. 校验 size
    const meta = QUIZ_META[type];
    if (!meta.pickSize.includes(size)) {
      return reply.code(400).send({ error: `size must be one of ${meta.pickSize.join(',')}` });
    }

    // 3. 校验池大小
    const pool = getPool(type);
    if (pool.length < size) {
      return reply.code(503).send({ error: `题库尚未补齐, 当前 ${pool.length} 题, 需要至少 ${size} 题` });
    }

    // 4. 抽题
    let picked;
    if (type === 'mbti') picked = pickMBTI(pool as any, size);
    else if (type === 'sbti') picked = pickSBTI(pool as any, size);
    else picked = pickGeneric(pool as any, size);

    // 5. 创建 session
    const session = createSession(type, size, picked.map(q => q.id));

    // 6. 推送给前端
    const res: StartQuizRes = {
      quizId: session.quizId,
      questions: picked.map(toClientQuestion),
      total: picked.length,
    };

    // openid 只 log, 不强依赖
    if (openid) app.log.info({ openid, type, size, quizId: session.quizId }, 'quiz start');

    return reply.send(res);
  });
}
