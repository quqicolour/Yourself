import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { describe, expect, test } from 'vitest';

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitForHealth(port: number, proc: ChildProcessWithoutNullStreams): Promise<Response> {
  const deadline = Date.now() + 8_000;
  let lastError: unknown;

  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`server exited with code ${proc.exitCode}`);
    }

    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`);
      if (res.ok) return res;
      lastError = new Error(`health returned ${res.status}`);
    } catch (err) {
      lastError = err;
    }

    await wait(250);
  }

  throw lastError instanceof Error ? lastError : new Error('health check timed out');
}

describe('server startup', () => {
  test('starts and responds to health checks', async () => {
    const port = 3100;
    const proc = spawn('npm', ['run', 'start'], {
      cwd: process.cwd(),
      env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
      shell: true,
    });

    let stderr = '';
    proc.stderr.on('data', chunk => {
      stderr += chunk.toString();
    });

    try {
      const res = await waitForHealth(port, proc);
      await expect(res.json()).resolves.toMatchObject({ ok: true });
    } catch (err) {
      throw new Error(`${(err as Error).message}\n${stderr}`);
    } finally {
      proc.kill();
    }
  }, 12_000);
});
