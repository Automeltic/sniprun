import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getStreamManager } from '../../services/redis';
import { enqueueRun, getQueueStats } from '../../services/queueService';
import runService from '../../services/runService';
import { authMiddleware } from '../middleware/auth';
import { createRunSchema } from '../middleware/validation';
import logger from '../../services/logger';
import { Language, RunStatus } from '../../types';

const router = Router();

router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const validation = createRunSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid request body',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      });
      return;
    }

    const { language, code, dependencies, timeout, snippet_id } = validation.data;

    const runId = await enqueueRun(language, code, dependencies, {
      timeout,
      userId: req.user?.userId,
      snippetId: snippet_id,
    });

    res.status(202).json({
      run_id: runId,
      status: 'queued',
      stream_url: `/v1/runs/${runId}/stream`,
    });
  } catch (error) {
    logger.error('Failed to create run', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to create run',
      code: 'RUN_CREATION_FAILED',
    });
  }
});

router.get('/:id/stream', async (req: Request, res: Response) => {
  const { id } = req.params;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const run = await runService.findById(id);
  if (!run) {
    res.write(`event: error\ndata: ${JSON.stringify({ message: 'Run not found' })}\n\n`);
    res.end();
    return;
  }

  if (run.status === 'completed' || run.status === 'failed' || run.status === 'timeout') {
    if (run.stdout) {
      res.write(`event: output\ndata: ${JSON.stringify({ output_type: 'stdout', content: run.stdout })}\n\n`);
    }
    if (run.stderr) {
      res.write(`event: output\ndata: ${JSON.stringify({ output_type: 'stderr', content: run.stderr })}\n\n`);
    }
    if (run.metrics) {
      res.write(`event: metrics\ndata: ${JSON.stringify(run.metrics)}\n\n`);
    }
    res.write(`event: done\ndata: ${JSON.stringify({ exit_code: run.exit_code, status: run.status })}\n\n`);
    res.end();
    return;
  }

  const streamManager = await getStreamManager();

  const unsubscribe = await streamManager.subscribe(id, (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  });

  req.on('close', () => {
    unsubscribe();
  });

  req.on('error', () => {
    unsubscribe();
  });
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const run = await runService.findById(id);

    if (!run) {
      res.status(404).json({
        error: 'Not Found',
        message: 'Run not found',
        code: 'RUN_NOT_FOUND',
      });
      return;
    }

    res.json(run);
  } catch (error) {
    logger.error('Failed to get run', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to get run',
      code: 'RUN_FETCH_FAILED',
    });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const language = req.query.language as Language | undefined;
    const status = req.query.status as RunStatus | undefined;

    const userId = req.user?.userId;

    const result = await runService.list(page, limit, userId, language, status);

    res.json(result);
  } catch (error) {
    logger.error('Failed to list runs', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to list runs',
      code: 'RUN_LIST_FAILED',
    });
  }
});

router.get('/stats/queue', async (req: Request, res: Response) => {
  try {
    const stats = await getQueueStats();
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get queue stats', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to get queue stats',
      code: 'STATS_FETCH_FAILED',
    });
  }
});

export default router;
