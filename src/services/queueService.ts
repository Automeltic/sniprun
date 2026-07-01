import Bull from 'bull';
import { getStreamManager } from './redis';
import runService from './runService';
import dockerService from './dockerService';
import logger from './logger';
import { Language, RunStatus } from '../types';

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

runQueue.on('failed', (job, error) => {
  logger.error(`Job ${job.id} failed after ${job.attemptsMade} attempts`, {
    runId: job.data.runId,
    error: error.message,
  });
});

runQueue.on('completed', (job) => {
  logger.info(`Job ${job.id} completed successfully`, { runId: job.data.runId });
});

export async function enqueueRun(
  language: Language,
  code: string,
  dependencies: Record<string, string> = {},
  options: {
    timeout?: number;
    memoryLimit?: string;
    cpuLimit?: number;
    userId?: string;
    snippetId?: string;
  } = {}
): Promise<string> {
  const run = await runService.create(
    { language, code, dependencies, snippet_id: options.snippetId },
    options.userId
  );

  const jobData: RunJobData = {
    runId: run.id,
    language,
    code,
    dependencies,
    timeout: (options.timeout || 30) * 1000,
    memoryLimit: options.memoryLimit || process.env.DEFAULT_MEMORY_MB || '256',
    cpuLimit: options.cpuLimit || parseInt(process.env.DEFAULT_CPU_SHARES || '512', 10),
  };

  await runQueue.add(jobData);

  logger.info(`Run ${run.id} enqueued`);

  return run.id;
}

export async function getQueueStats(): Promise<{
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}> {
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    runQueue.getWaitingCount(),
    runQueue.getActiveCount(),
    runQueue.getCompletedCount(),
    runQueue.getFailedCount(),
    runQueue.getDelayedCount(),
  ]);

  return { waiting, active, completed, failed, delayed };
}

export { runQueue };
