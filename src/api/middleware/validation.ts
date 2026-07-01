import { z } from 'zod';

export const createRunSchema = z.object({
  language: z.enum(['js', 'ts', 'py', 'go']),
  code: z.string().min(1).max(50000),
  dependencies: z.record(z.string()).optional().default({}),
  timeout: z.number().int().min(1).max(300).optional().default(30),
  snippet_id: z.string().uuid().optional(),
});

export const createSnippetSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  language: z.enum(['js', 'ts', 'py', 'go']),
  code: z.string().min(1).max(50000),
  dependencies: z.record(z.string()).optional().default({}),
  visibility: z.enum(['public', 'private']).optional().default('private'),
});

export const updateSnippetSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional(),
  language: z.enum(['js', 'ts', 'py', 'go']).optional(),
  code: z.string().min(1).max(50000).optional(),
  dependencies: z.record(z.string()).optional(),
  visibility: z.enum(['public', 'private']).optional(),
});

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(100),
});

export const createApiKeySchema = z.object({
  name: z.string().min(1).max(100).optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const listRunsSchema = paginationSchema.extend({
  language: z.enum(['js', 'ts', 'py', 'go']).optional(),
  status: z.enum(['queued', 'running', 'completed', 'failed', 'timeout']).optional(),
});

export const listSnippetsSchema = paginationSchema.extend({
  language: z.enum(['js', 'ts', 'py', 'go']).optional(),
  visibility: z.enum(['public', 'private']).optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['admin', 'user']),
});

export type CreateRunInput = z.infer<typeof createRunSchema>;
export type CreateSnippetInput = z.infer<typeof createSnippetSchema>;
export type UpdateSnippetInput = z.infer<typeof updateSnippetSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type ListRunsInput = z.infer<typeof listRunsSchema>;
export type ListSnippetsInput = z.infer<typeof listSnippetsSchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
