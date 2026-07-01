import { v4 as uuidv4 } from 'uuid';
import { query, queryOne } from '../db/pool';
import {
  Run,
  CreateRunDto,
  Language,
  RunStatus,
  RunMetrics,
  PaginatedResponse,
} from '../types';
import logger from './logger';

export class RunService {
  async create(data: CreateRunDto, userId?: string): Promise<Run> {
    const runId = uuidv4();

    const result = await queryOne<Run>(
      `INSERT INTO runs (id, snippet_id, user_id, language, code, dependencies, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'queued')
       RETURNING *`,
      [
        runId,
        data.snippet_id || null,
        userId || null,
        data.language,
        data.code,
        JSON.stringify(data.dependencies || {}),
      ]
    );

    if (!result) {
      throw new Error('Failed to create run');
    }

    logger.info('Run created', { runId, language: data.language, userId });

    return result;
  }

  async findById(id: string): Promise<Run | null> {
    const run = await queryOne<Run>('SELECT * FROM runs WHERE id = $1', [id]);
    return run;
  }

  async list(
    page: number = 1,
    limit: number = 20,
    userId?: string,
    language?: Language,
    status?: RunStatus
  ): Promise<PaginatedResponse<Run>> {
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

    if (status) {
      conditions.push(`status = $${paramIndex++}`);
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const runs = await query<Run>(
      `SELECT * FROM runs ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...params, limit, offset]
    );

    const totalResult = await queryOne<{ count: string }>(
      `SELECT COUNT(*) as count FROM runs ${whereClause}`,
      params
    );

    const total = parseInt(totalResult?.count || '0', 10);

    return {
      data: runs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateStatus(id: string, status: RunStatus): Promise<void> {
    await query('UPDATE runs SET status = $1 WHERE id = $2', [status, id]);
    logger.info('Run status updated', { runId: id, status });
  }

  async complete(
    id: string,
    data: {
      status: RunStatus;
      exit_code: number | null;
      stdout?: string;
      stderr?: string;
      metrics?: RunMetrics;
    }
  ): Promise<Run> {
    const result = await queryOne<Run>(
      `UPDATE runs
       SET status = $1,
           exit_code = $2,
           stdout = $3,
           stderr = $4,
           metrics = $5,
           completed_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [
        data.status,
        data.exit_code,
        data.stdout || null,
        data.stderr || null,
        JSON.stringify(data.metrics || {}),
        id,
      ]
    );

    if (!result) {
      throw new Error('Run not found');
    }

    logger.info('Run completed', { runId: id, status: data.status, exitCode: data.exit_code });

    return result;
  }

  async appendOutput(id: string, output: { stdout?: string; stderr?: string }): Promise<void> {
    if (output.stdout) {
      await query(
        'UPDATE runs SET stdout = COALESCE(stdout, \'\') || $1 WHERE id = $2',
        [output.stdout, id]
      );
    }
    if (output.stderr) {
      await query(
        'UPDATE runs SET stderr = COALESCE(stderr, \'\') || $1 WHERE id = $2',
        [output.stderr, id]
      );
    }
  }

  async listAll(page: number = 1, limit: number = 20): Promise<PaginatedResponse<Run>> {
    const offset = (page - 1) * limit;

    const runs = await query<Run>(
      'SELECT * FROM runs ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );

    const totalResult = await queryOne<{ count: string }>('SELECT COUNT(*) as count FROM runs');

    const total = parseInt(totalResult?.count || '0', 10);

    return {
      data: runs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getStats(): Promise<{
    totalRuns: number;
    runsToday: number;
    runsByLanguage: { language: Language; count: string }[];
    averageExecutionTime: number;
  }> {
    const totalRuns = await queryOne<{ count: string }>('SELECT COUNT(*) as count FROM runs');
    const runsToday = await queryOne<{ count: string }>(
      "SELECT COUNT(*) as count FROM runs WHERE created_at >= CURRENT_DATE"
    );
    const runsByLanguage = await query<{ language: Language; count: string }>(
      'SELECT language, COUNT(*) as count FROM runs GROUP BY language'
    );
    const avgExecTime = await queryOne<{ avg: string }>(
      "SELECT AVG((metrics->>'wall_time_ms')::numeric) as avg FROM runs WHERE metrics IS NOT NULL AND status = 'completed'"
    );

    return {
      totalRuns: parseInt(totalRuns?.count || '0', 10),
      runsToday: parseInt(runsToday?.count || '0', 10),
      runsByLanguage,
      averageExecutionTime: parseInt(avgExecTime?.avg || '0', 10),
    };
  }
}

export default new RunService();
