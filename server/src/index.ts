import Fastify from 'fastify';
import { startQuizRoute } from './routes/quiz.js';
import { submitQuizRoute } from './routes/submit.js';
import { loadAllPools } from './services/loader.js';
import { ComplianceError } from './services/compliancer.js';

const app = Fastify({ logger: { level: 'info' } });

// 启动时加载题库
loadAllPools();

// 注册路由
startQuizRoute(app);
submitQuizRoute(app);

// 健康检查
app.get('/health', async () => ({ ok: true, ts: Date.now() }));

// 全局错误处理: 合规错误返回 500 + 详细日志
app.setErrorHandler((err, _req, reply) => {
  if (err instanceof ComplianceError) {
    app.log.error({ err: err.message, term: err.term, context: err.context }, 'COMPLIANCE VIOLATION');
    return reply.code(500).send({ error: '合规检查失败, 请联系运营' });
  }
  app.log.error({ err }, 'unhandled error');
  return reply.code(500).send({ error: 'server error' });
});

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '0.0.0.0';

app.listen({ port: PORT, host: HOST })
  .then(() => app.log.info(`mbti-miniapp server listening on ${HOST}:${PORT}`))
  .catch(err => { app.log.error(err); process.exit(1); });
