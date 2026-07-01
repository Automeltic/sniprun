import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { getRedisClient } from '../../services/redis';
import logger from '../../services/logger';

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10);
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10);
const MAX_RUNS_PER_HOUR = parseInt(process.env.RATE_LIMIT_MAX_RUNS_PER_HOUR || '100', 10);

export const generalLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'You have exceeded the rate limit. Try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
    retryAfter: Math.ceil(WINDOW_MS / 1000),
  },
  handler: (req, res, next, options) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      userId: req.user?.userId,
    });
    res.status(429).json(options.message);
  },
});

export async function createRunsLimiter() {
  let redisStore: RedisStore | undefined;

  try {
    const redis = await getRedisClient();
    redisStore = new RedisStore({
      sendCommand: (...args: string[]) => redis.sendCommand(args as never),
    });
  } catch {
    logger.warn('Redis not available, using memory store for rate limiting');
  }

  return rateLimit({
    windowMs: 60 * 60 * 1000,
    max: MAX_RUNS_PER_HOUR,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      return req.user?.userId || req.ip || 'anonymous';
    },
    store: redisStore,
    message: {
      error: 'Too Many Requests',
      message: `You have exceeded the maximum of ${MAX_RUNS_PER_HOUR} runs per hour.`,
      code: 'RUN_RATE_LIMIT_EXCEEDED',
      retryAfter: 3600,
    },
    handler: (req, res, options) => {
      logger.warn('Run rate limit exceeded', {
        ip: req.ip,
        userId: req.user?.userId,
      });
      res.status(429).json(options.message);
    },
  });
}
