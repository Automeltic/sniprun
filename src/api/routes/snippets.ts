import { Router, Request, Response } from 'express';
import snippetService from '../../services/snippetService';
import { authMiddleware, requireAuth } from '../middleware/auth';
import { createSnippetSchema, updateSnippetSchema, listSnippetsSchema } from '../middleware/validation';
import logger from '../../services/logger';
import { Language, Visibility } from '../../types';

const router = Router();

router.post('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const validation = createSnippetSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid request body',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      });
      return;
    }

    const { title, description, language, code, dependencies, visibility } = validation.data;

    const snippet = await snippetService.create(req.user!.userId, {
      title,
      description,
      language,
      code,
      dependencies,
      visibility,
    });

    res.status(201).json(snippet);
  } catch (error) {
    logger.error('Failed to create snippet', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to create snippet',
      code: 'SNIPPET_CREATION_FAILED',
    });
  }
});

router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const language = req.query.language as Language | undefined;
    const visibility = req.query.visibility as Visibility | undefined;

    const userId = req.user?.userId;

    const result = await snippetService.list(page, limit, userId, language, visibility);

    res.json(result);
  } catch (error) {
    logger.error('Failed to list snippets', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to list snippets',
      code: 'SNIPPET_LIST_FAILED',
    });
  }
});

router.get('/public', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const language = req.query.language as Language | undefined;

    const result = await snippetService.list(page, limit, undefined, language, 'public');

    res.json(result);
  } catch (error) {
    logger.error('Failed to list public snippets', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to list public snippets',
      code: 'SNIPPET_LIST_FAILED',
    });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const snippet = await snippetService.findByIdWithUser(id);

    if (!snippet) {
      res.status(404).json({
        error: 'Not Found',
        message: 'Snippet not found',
        code: 'SNIPPET_NOT_FOUND',
      });
      return;
    }

    if (snippet.visibility === 'private' && snippet.user_id !== req.user?.userId) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'This snippet is private',
        code: 'SNIPPET_PRIVATE',
      });
      return;
    }

    res.json(snippet);
  } catch (error) {
    logger.error('Failed to get snippet', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to get snippet',
      code: 'SNIPPET_FETCH_FAILED',
    });
  }
});

router.put('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const validation = updateSnippetSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid request body',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      });
      return;
    }

    const snippet = await snippetService.update(id, req.user!.userId, validation.data);

    res.json(snippet);
  } catch (error) {
    if (String(error) === 'Error: Snippet not found') {
      res.status(404).json({
        error: 'Not Found',
        message: 'Snippet not found',
        code: 'SNIPPET_NOT_FOUND',
      });
      return;
    }
    logger.error('Failed to update snippet', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to update snippet',
      code: 'SNIPPET_UPDATE_FAILED',
    });
  }
});

router.delete('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await snippetService.delete(id, req.user!.userId);
    res.status(204).send();
  } catch (error) {
    if (String(error) === 'Error: Snippet not found') {
      res.status(404).json({
        error: 'Not Found',
        message: 'Snippet not found',
        code: 'SNIPPET_NOT_FOUND',
      });
      return;
    }
    logger.error('Failed to delete snippet', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to delete snippet',
      code: 'SNIPPET_DELETE_FAILED',
    });
  }
});

router.get('/:id/versions', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const snippet = await snippetService.findById(id);

    if (!snippet) {
      res.status(404).json({
        error: 'Not Found',
        message: 'Snippet not found',
        code: 'SNIPPET_NOT_FOUND',
      });
      return;
    }

    if (snippet.visibility === 'private' && snippet.user_id !== req.user?.userId) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'This snippet is private',
        code: 'SNIPPET_PRIVATE',
      });
      return;
    }

    const versions = await snippetService.getVersions(id);
    res.json(versions);
  } catch (error) {
    logger.error('Failed to get snippet versions', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to get snippet versions',
      code: 'VERSIONS_FETCH_FAILED',
    });
  }
});

router.get('/:id/versions/:version', async (req: Request, res: Response) => {
  try {
    const { id, version } = req.params;
    const versionNumber = parseInt(version, 10);

    if (isNaN(versionNumber)) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid version number',
        code: 'INVALID_VERSION',
      });
      return;
    }

    const snippet = await snippetService.findById(id);

    if (!snippet) {
      res.status(404).json({
        error: 'Not Found',
        message: 'Snippet not found',
        code: 'SNIPPET_NOT_FOUND',
      });
      return;
    }

    if (snippet.visibility === 'private' && snippet.user_id !== req.user?.userId) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'This snippet is private',
        code: 'SNIPPET_PRIVATE',
      });
      return;
    }

    const versionData = await snippetService.getVersion(id, versionNumber);

    if (!versionData) {
      res.status(404).json({
        error: 'Not Found',
        message: 'Version not found',
        code: 'VERSION_NOT_FOUND',
      });
      return;
    }

    res.json(versionData);
  } catch (error) {
    logger.error('Failed to get snippet version', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to get snippet version',
      code: 'VERSION_FETCH_FAILED',
    });
  }
});

export default router;
