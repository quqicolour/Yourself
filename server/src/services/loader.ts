/**
 * 题库加载服务
 * - 启动时一次性加载到内存
 * - 提供按 type 查 pool
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type {
  Question, MBTIQuestion, SBTIQuestion, GenericQuestion, QuizType
} from '@yourself/shared/types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');

interface LoadedData<T> {
  questions: T[];
}

let MBTI_POOL: MBTIQuestion[] = [];
let SBTI_POOL: SBTIQuestion[] = [];
let ATT_POOL: GenericQuestion[] = [];
let SPL_POOL: GenericQuestion[] = [];
let SLP_POOL: GenericQuestion[] = [];
let WEL_POOL: GenericQuestion[] = [];

function loadJson<T>(file: string): LoadedData<T> {
  return JSON.parse(readFileSync(join(DATA_DIR, file), 'utf-8')) as LoadedData<T>;
}

export function loadAllPools(): void {
  MBTI_POOL = (loadJson<MBTIQuestion & { type?: string }>('mbti.json').questions as MBTIQuestion[])
    .map(q => ({ ...q, type: 'mbti' as const }));
  SBTI_POOL = (loadJson<SBTIQuestion & { type?: string }>('sbti.json').questions as SBTIQuestion[])
    .map(q => ({ ...q, type: 'sbti' as const }));
  ATT_POOL = loadJson<GenericQuestion>('attachment.json').questions
    .map(q => ({ ...q, type: 'attachment' as const }));
  SPL_POOL = loadJson<GenericQuestion>('split.json').questions
    .map(q => ({ ...q, type: 'split' as const }));
  SLP_POOL = loadJson<GenericQuestion>('sleep.json').questions
    .map(q => ({ ...q, type: 'sleep' as const }));
  WEL_POOL = loadJson<GenericQuestion>('wellness.json').questions
    .map(q => ({ ...q, type: 'wellness' as const }));
}

export function getPool(type: QuizType): Question[] {
  switch (type) {
    case 'mbti':       return MBTI_POOL;
    case 'sbti':       return SBTI_POOL;
    case 'attachment': return ATT_POOL;
    case 'split':      return SPL_POOL;
    case 'sleep':      return SLP_POOL;
    case 'wellness':   return WEL_POOL;
  }
  throw new Error(`Unknown quiz type: ${type}`);
}

export function getTypedPool(type: 'mbti'): MBTIQuestion[];
export function getTypedPool(type: 'sbti'): SBTIQuestion[];
export function getTypedPool(type: 'attachment' | 'split' | 'sleep' | 'wellness'): GenericQuestion[];
export function getTypedPool(type: QuizType): Question[] {
  return getPool(type);
}
