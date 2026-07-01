import { Router, Request, Response } from 'express';
import { requireAdmin } from '../middleware/auth';
import userService from '../../services/userService';
import runService from '../../services/runService';
import { getQueueStats } from '../../services/queueService';
import dockerService from '../../services/dockerService';
import { updateUserRoleSchema, paginationSchema } from '../middleware/validation';
import logger from '../../services/logger';

const router = Router();

router.get('/stats', requireAdmin, async (req: Request, res: Response) => {
  try {
    const [runStats, queueStats, containerStats] = await Promise.all([
      runService.getStats(),
      getQueueStats(),
      dockerService.getContainerStats(),
    ]);

    res.json({
      runs: runStats,
      queue: queueStats,
      containers: containerStats,
    });
  } catch (error) {
    logger.error('Failed to get admin stats', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to get admin stats',
      code: 'STATS_FETCH_FAILED',
    });
  }
});

router.get('/runs', requireAdmin, async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await runService.listAll(page, limit);

    res.json(result);
  } catch (error) {
    logger.error('Failed to list all runs', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to list all runs',
      code: 'RUN_LIST_FAILED',
    });
  }
});

router.get('/users', requireAdmin, async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await userService.listUsers(page, limit);

    res.json({
      data: result.users,
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    });
  } catch (error) {
    logger.error('Failed to list users', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to list users',
      code: 'USER_LIST_FAILED',
    });
  }
});

router.patch('/users/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const validation = updateUserRoleSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid request body',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      });
      return;
    }

    const { role } = validation.data;

    await userService.updateUserRole(id, role);

    res.json({ message: 'User role updated', user_id: id, role });
  } catch (error) {
    logger.error('Failed to update user', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to update user',
      code: 'USER_UPDATE_FAILED',
    });
  }
});

export default router;
