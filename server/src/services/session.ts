/**
 * Quiz 会话存储
 *
 * 开发期用内存 Map (单实例)
 * 生产期换成 Redis (ioredis), 接口一致
 *
 * 关键: session 里只存 type + questions 的 id 数组 + size
 *       不存原题方向/权重, 防止用户拿到 session 后反向算出权重
 */

import { randomBytes } from 'node:crypto';
import type { QuizType, Answer } from '@yourself/shared/types';

export interface QuizSession {
  quizId: string;
  type: QuizType;
  size: number;
  qids: string[];     // 推给用户的题目 id 序列
  answers: Answer[];  // 答题时增量更新
  createdAt: number;
  expiresAt: number;  // 创建后 30 分钟
}

const TTL_MS = 30 * 60 * 1000;
const sessions = new Map<string, QuizSession>();

export function newQuizId(): string {
  return randomBytes(16).toString('hex');
}

export function createSession(type: QuizType, size: number, qids: string[]): QuizSession {
  const now = Date.now();
  const session: QuizSession = {
    quizId: newQuizId(),
    type, size, qids,
    answers: [],
    createdAt: now,
    expiresAt: now + TTL_MS,
  };
  sessions.set(session.quizId, session);
  return session;
}

export function getSession(quizId: string): QuizSession | undefined {
  const s = sessions.get(quizId);
  if (!s) return undefined;
  if (Date.now() > s.expiresAt) {
    sessions.delete(quizId);
    return undefined;
  }
  return s;
}

export function saveAnswers(quizId: string, answers: Answer[]): QuizSession | undefined {
  const s = getSession(quizId);
  if (!s) return undefined;
  s.answers = answers;
  return s;
}

export function deleteSession(quizId: string): void {
  sessions.delete(quizId);
}

// 定时清理过期
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of sessions) {
    if (now > v.expiresAt) sessions.delete(k);
  }
}, 5 * 60 * 1000).unref();

// =====================================================
// 生产期换成 Redis 时的接口 (TODO)
// =====================================================
//
// import Redis from 'ioredis';
// const redis = new Redis(process.env.REDIS_URL!);
// const KEY = (id: string) => `quiz:${id}`;
//
// export async function createSession(type, size, qids) {
//   const session = { ... };
//   await redis.set(KEY(session.quizId), JSON.stringify(session), 'PX', TTL_MS);
//   return session;
// }
// export async function getSession(quizId) {
//   const raw = await redis.get(KEY(quizId));
//   return raw ? JSON.parse(raw) : undefined;
// }
// ... 等等
// 接口语义一致, 调用方无感
