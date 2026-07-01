import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, transaction } from '../db/pool';
import {
  Snippet,
  SnippetVersion,
  CreateSnippetDto,
  Language,
  Visibility,
  PaginatedResponse,
} from '../types';
import logger from './logger';

export class SnippetService {
  async create(userId: string, data: CreateSnippetDto): Promise<Snippet> {
    return transaction(async (client) => {
      const snippetId = uuidv4();

      const snippetResult = await client.query<Snippet>(
        `INSERT INTO snippets (id, user_id, title, description, language, code, dependencies, visibility)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          snippetId,
          userId,
          data.title,
          data.description || null,
          data.language,
          data.code,
          JSON.stringify(data.dependencies || {}),
          data.visibility || 'private',
        ]
      );

      const snippet = snippetResult.rows[0];

      await client.query(
        `INSERT INTO snippet_versions (snippet_id, version_number, code, dependencies)
         VALUES ($1, 1, $2, $3)`,
        [snippetId, data.code, JSON.stringify(data.dependencies || {})]
      );

      logger.info('Snippet created', { snippetId, userId, language: data.language });

      return snippet;
    });
  }

  async findById(id: string): Promise<Snippet | null> {
    const snippet = await queryOne<Snippet>(
      'SELECT * FROM snippets WHERE id = $1',
      [id]
    );
    return snippet;
  }

  async findByIdWithUser(id: string): Promise<(Snippet & { user_email?: string }) | null> {
    const result = await queryOne<Snippet & { user_email?: string }>(
      `SELECT s.*, u.email as user_email
       FROM snippets s
       LEFT JOIN users u ON s.user_id = u.id
       WHERE s.id = $1`,
      [id]
    );
    return result;
  }

  async list(
    page: number = 1,
    limit: number = 20,
    userId?: string,
    language?: Language,
    visibility?: Visibility
  ): Promise<PaginatedResponse<Snippet>> {
    const offset = (page - 1) * limit;
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (userId) {
      conditions.push(`user_id = $${paramIndex++}`);
      params.push(userId);
    }

    if (language) {
      conditions.push(`language = $${paramIndex++}`);
      params.push(language);
    }

    if (visibility) {
      conditions.push(`visibility = $${paramIndex++}`);
      params.push(visibility);
    } else if (!userId) {
      conditions.push(`visibility = 'public'`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const snippets = await query<Snippet>(
      `SELECT * FROM snippets ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...params, limit, offset]
    );

    const totalResult = await queryOne<{ count: string }>(
      `SELECT COUNT(*) as count FROM snippets ${whereClause}`,
      params
    );

    const total = parseInt(totalResult?.count || '0', 10);

    return {
      data: snippets,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async update(id: string, userId: string, data: Partial<CreateSnippetDto>): Promise<Snippet> {
    return transaction(async (client) => {
      const current = await client.query<Snippet>(
        'SELECT * FROM snippets WHERE id = $1 AND user_id = $2',
        [id, userId]
      );

      if (!current.rows[0]) {
        throw new Error('Snippet not found');
      }

      const maxVersionResult = await client.query<{ max: number }>(
        'SELECT MAX(version_number) as max FROM snippet_versions WHERE snippet_id = $1',
        [id]
      );

      const newVersionNumber = (maxVersionResult.rows[0]?.max || 0) + 1;

      await client.query(
        `INSERT INTO snippet_versions (snippet_id, version_number, code, dependencies)
         VALUES ($1, $2, $3, $4)`,
        [
          id,
          newVersionNumber,
          data.code || current.rows[0].code,
          JSON.stringify(data.dependencies || current.rows[0].dependencies),
        ]
      );

      const updateFields: string[] = [];
      const updateParams: unknown[] = [];
      let idx = 1;

      if (data.title !== undefined) {
        updateFields.push(`title = $${idx++}`);
        updateParams.push(data.title);
      }
      if (data.description !== undefined) {
        updateFields.push(`description = $${idx++}`);
        updateParams.push(data.description);
      }
      if (data.language !== undefined) {
        updateFields.push(`language = $${idx++}`);
        updateParams.push(data.language);
      }
      if (data.code !== undefined) {
        updateFields.push(`code = $${idx++}`);
        updateParams.push(data.code);
      }
      if (data.dependencies !== undefined) {
        updateFields.push(`dependencies = $${idx++}`);
        updateParams.push(JSON.stringify(data.dependencies));
      }
      if (data.visibility !== undefined) {
        updateFields.push(`visibility = $${idx++}`);
        updateParams.push(data.visibility);
      }

      if (updateFields.length > 0) {
        updateParams.push(id);
        await client.query(
          `UPDATE snippets SET ${updateFields.join(', ')} WHERE id = $${idx}`,
          updateParams
        );
      }

      const updated = await client.query<Snippet>(
        'SELECT * FROM snippets WHERE id = $1',
        [id]
      );

      logger.info('Snippet updated', { snippetId: id, newVersion: newVersionNumber });

      return updated.rows[0];
    });
  }

  async delete(id: string, userId: string): Promise<void> {
    const result = await query(
      'DELETE FROM snippets WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (result.length === 0) {
      throw new Error('Snippet not found');
    }

    logger.info('Snippet deleted', { snippetId: id });
  }

  async getVersions(snippetId: string): Promise<SnippetVersion[]> {
    const versions = await query<SnippetVersion>(
      'SELECT * FROM snippet_versions WHERE snippet_id = $1 ORDER BY version_number DESC',
      [snippetId]
    );
    return versions;
  }

  async getVersion(snippetId: string, versionNumber: number): Promise<SnippetVersion | null> {
    const version = await queryOne<SnippetVersion>(
      'SELECT * FROM snippet_versions WHERE snippet_id = $1 AND version_number = $2',
      [snippetId, versionNumber]
    );
    return version;
  }

  async getLatestVersion(snippetId: string): Promise<SnippetVersion | null> {
    const version = await queryOne<SnippetVersion>(
      `SELECT * FROM snippet_versions
       WHERE snippet_id = $1
       ORDER BY version_number DESC
       LIMIT 1`,
      [snippetId]
    );
    return version;
  }
}

export default new SnippetService();
