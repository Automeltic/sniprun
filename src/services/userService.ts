import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne } from '../db/pool';
import { User, CreateUserDto, LoginDto, AuthPayload, UserRole } from '../types';
import logger from './logger';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export class UserService {
  async create(data: CreateUserDto): Promise<User> {
    const passwordHash = await bcrypt.hash(data.password, 12);
    const apiKey = this.generateApiKey();
    const apiKeyHash = await bcrypt.hash(apiKey, 10);

    const result = await queryOne<User>(
      `INSERT INTO users (email, password_hash, api_key)
       VALUES ($1, $2, $3)
       RETURNING id, email, password_hash, api_key, role, created_at`,
      [data.email, passwordHash, apiKeyHash]
    );

    if (!result) {
      throw new Error('Failed to create user');
    }

    logger.info('User created', { userId: result.id, email: result.email });

    return {
      ...result,
      password_hash: '',
      api_key: apiKey,
    } as User & { api_key: string };
  }

  async login(data: LoginDto): Promise<{ user: Omit<User, 'password_hash' | 'api_key'>; token: string }> {
    const user = await queryOne<User & { password_hash: string }>(
      'SELECT * FROM users WHERE email = $1',
      [data.email]
    );

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValidPassword = await bcrypt.compare(data.password, user.password_hash);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    const { password_hash, api_key, ...userWithoutSecrets } = user;

    return { user: userWithoutSecrets, token };
  }

  async findById(id: string): Promise<Omit<User, 'password_hash'> | null> {
    const user = await queryOne<User>(
      'SELECT id, email, api_key, role, created_at FROM users WHERE id = $1',
      [id]
    );
    return user;
  }

  async findByEmail(email: string): Promise<Omit<User, 'password_hash'> | null> {
    const user = await queryOne<User>(
      'SELECT id, email, api_key, role, created_at FROM users WHERE email = $1',
      [email]
    );
    return user;
  }

  async findByApiKey(apiKey: string): Promise<Omit<User, 'password_hash'> | null> {
    const users = await query<User & { password_hash: string }>(
      'SELECT * FROM users WHERE api_key IS NOT NULL'
    );

    for (const user of users) {
      if (user.api_key) {
        const isValid = await bcrypt.compare(apiKey, user.api_key);
        if (isValid) {
          const { password_hash, api_key, ...result } = user;
          return result;
        }
      }
    }

    return null;
  }

  verifyToken(token: string): AuthPayload {
    try {
      return jwt.verify(token, JWT_SECRET) as AuthPayload;
    } catch {
      throw new Error('Invalid token');
    }
  }

  generateApiKey(): string {
    return `snr_${uuidv4().replace(/-/g, '')}${uuidv4().replace(/-/g, '').slice(0, 32)}`;
  }

  async listUsers(page: number = 1, limit: number = 20): Promise<{ users: Omit<User, 'password_hash'>[]; total: number }> {
    const offset = (page - 1) * limit;

    const users = await query<User>(
      'SELECT id, email, api_key, role, created_at FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );

    const totalResult = await queryOne<{ count: string }>('SELECT COUNT(*) as count FROM users');

    return {
      users: users.map(u => {
        const { password_hash, ...rest } = u;
        return rest;
      }),
      total: parseInt(totalResult?.count || '0', 10),
    };
  }

  async updateUserRole(userId: string, role: UserRole): Promise<void> {
    await query('UPDATE users SET role = $1 WHERE id = $2', [role, userId]);
    logger.info('User role updated', { userId, role });
  }
}

export default new UserService();
