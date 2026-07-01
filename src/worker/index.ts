import dotenv from 'dotenv';
import Bull from 'bull';
import { getStreamManager } from '../services/redis';
import runService from '../services/runService';
import dockerService from '../services/dockerService';
import logger from '../services/logger';
import { Language, RunStatus } from '../types';

dotenv.config();

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

export interface RunJobData {
  runId: string;
  language: Language;
  code: string;
  dependencies: Record<string, string>;
  timeout: number;
  memoryLimit: string;
  cpuLimit: number;
}

const runQueue = new Bull<RunJobData>('run-execution', REDIS_URL, {
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: 100,
    removeOnFail: 100,
  },
});

async function processJob(job: Bull.Job<RunJobData>): Promise<{ success: boolean; runId: string; status: string }> {
  const { runId, language, code, dependencies, timeout, memoryLimit, cpuLimit } = job.data;

  logger.info(`Processing run job ${runId}`, { language });

  let streamManager;

  try {
    await runService.updateStatus(runId, 'running');

    streamManager = await getStreamManager();

    dockerService.on('output', async (data: { type: string; content: string }) => {
      if (streamManager) {
        await streamManager.publish(runId, 'output', {
          output_type: data.type,
          content: data.content,
        });
      }
    });

    dockerService.on('metrics', async (metrics) => {
      if (streamManager) {
        await streamManager.publish(runId, 'metrics', metrics);
      }
    });

    const result = await dockerService.execute({
      code,
      language,
      dependencies,
      timeout,
      memoryLimit,
      cpuLimit,
    });

    const status: RunStatus = result.timedOut ? 'timeout' : result.exitCode === 0 ? 'completed' : 'failed';

    await runService.complete(runId, {
      status,
      exit_code: result.exitCode,
      stdout: result.stdout,
      stderr: result.stderr,
      metrics: result.metrics,
    });

    if (streamManager) {
      await streamManager.publish(runId, 'done', {
        exit_code: result.exitCode,
        status,
      });
    }

    logger.info(`Run job ${runId} completed`, {
      status,
      exitCode: result.exitCode,
      wallTimeMs: result.metrics.wall_time_ms,
    });

    return { success: true, runId, status };
  } catch (error) {
    logger.error(`Run job ${runId} failed`, error);

    await runService.complete(runId, {
      status: 'failed',
      exit_code: 1,
      stderr: String(error),
    });

    if (streamManager) {
      await streamManager.publish(runId, 'error', { message: String(error) });
    }

    throw error;
  }
}

runQueue.process(async (job) => {
  return processJob(job);
});

runQueue.on('failed', (job, error) => {
  logger.error(`Job ${job.id} failed after ${job.attemptsMade} attempts`, {
    runId: job.data.runId,
    error: error.message,
  });
});

runQueue.on('completed', (job) => {
  logger.info(`Job ${job.id} completed successfully`, { runId: job.data.runId });
});

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, closing worker...');
  await runQueue.close();
  await dockerService.cleanup();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, closing worker...');
  await runQueue.close();
  await dockerService.cleanup();
  process.exit(0);
});

logger.info('SnipRun Worker started');
logger.info(`Connected to Redis: ${REDIS_URL}`);
