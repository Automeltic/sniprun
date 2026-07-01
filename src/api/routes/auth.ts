import { Router, Request, Response } from 'express';
import userService from '../../services/userService';
import { requireAuth } from '../middleware/auth';
import { signupSchema, loginSchema, createApiKeySchema } from '../middleware/validation';
import logger from '../../services/logger';
import bcrypt from 'bcryptjs';
import { query } from '../../db/pool';

const router = Router();

router.post('/signup', async (req: Request, res: Response) => {
  try {
    const validation = signupSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid request body',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      });
      return;
    }

    const { email, password } = validation.data;

    const existing = await userService.findByEmail(email);
    if (existing) {
      res.status(409).json({
        error: 'Conflict',
        message: 'Email already registered',
        code: 'EMAIL_EXISTS',
      });
      return;
    }

    const user = await userService.create({ email, password });

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
      },
      api_key: (user as unknown as { api_key: string }).api_key,
    });
  } catch (error) {
    logger.error('Signup failed', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Signup failed',
      code: 'SIGNUP_FAILED',
    });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid request body',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      });
      return;
    }

    const { email, password } = validation.data;

    const result = await userService.login({ email, password });

    res.json({
      message: 'Login successful',
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    if (String(error) === 'Error: Invalid credentials') {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS',
      });
      return;
    }
    logger.error('Login failed', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Login failed',
      code: 'LOGIN_FAILED',
    });
  }
});

router.post('/api-keys', requireAuth, async (req: Request, res: Response) => {
  try {
    const validation = createApiKeySchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid request body',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      });
      return;
    }

    const apiKey = userService.generateApiKey();
    const apiKeyHash = await bcrypt.hash(apiKey, 10);
    const { name } = validation.data;

    await query(
      `INSERT INTO api_keys (user_id, key_hash, name)
       VALUES ($1, $2, $3)
       RETURNING id, name, created_at`,
      [req.user!.userId, apiKeyHash, name || null]
    );

    res.status(201).json({
      message: 'API key created',
      api_key: apiKey,
      name: name || null,
    });
  } catch (error) {
    logger.error('API key creation failed', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'API key creation failed',
      code: 'API_KEY_CREATION_FAILED',
    });
  }
});

router.get('/api-keys', requireAuth, async (req: Request, res: Response) => {
  try {
    const apiKeys = await query(
      `SELECT id, name, last_used_at, created_at
       FROM api_keys
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user!.userId]
    );

    res.json(apiKeys);
  } catch (error) {
    logger.error('Failed to list API keys', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to list API keys',
      code: 'API_KEY_LIST_FAILED',
    });
  }
});

router.delete('/api-keys/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM api_keys WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.user!.userId]
    );

    if (result.length === 0) {
      res.status(404).json({
        error: 'Not Found',
        message: 'API key not found',
        code: 'API_KEY_NOT_FOUND',
      });
      return;
    }

    res.status(204).send();
  } catch (error) {
    logger.error('Failed to delete API key', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to delete API key',
      code: 'API_KEY_DELETE_FAILED',
    });
  }
});

router.get('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = await userService.findById(req.user!.userId);

    if (!user) {
      res.status(404).json({
        error: 'Not Found',
        message: 'User not found',
        code: 'USER_NOT_FOUND',
      });
      return;
    }

    res.json(user);
  } catch (error) {
    logger.error('Failed to get user', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to get user',
      code: 'USER_FETCH_FAILED',
    });
  }
});

export default router;
