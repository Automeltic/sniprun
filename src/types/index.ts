export type Language = 'js' | 'ts' | 'py' | 'go';
export type RunStatus = 'queued' | 'running' | 'completed' | 'failed' | 'timeout';
export type Visibility = 'public' | 'private';
export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  api_key: string | null;
  role: UserRole;
  created_at: Date;
}

export interface Snippet {
  id: string;
  user_id: string | null;
  title: string;
  description: string | null;
  language: Language;
  code: string;
  dependencies: Record<string, string>;
  visibility: Visibility;
  created_at: Date;
  updated_at: Date;
}

export interface SnippetVersion {
  id: string;
  snippet_id: string;
  version_number: number;
  code: string;
  dependencies: Record<string, string>;
  created_at: Date;
}

export interface Run {
  id: string;
  snippet_id: string | null;
  user_id: string | null;
  language: Language;
  code: string;
  dependencies: Record<string, string>;
  status: RunStatus;
  exit_code: number | null;
  stdout: string | null;
  stderr: string | null;
  metrics: RunMetrics | null;
  created_at: Date;
  completed_at: Date | null;
}

export interface RunMetrics {
  cpu_time_ms: number;
  memory_peak_kb: number;
  wall_time_ms: number;
}

export interface ApiKey {
  id: string;
  user_id: string;
  key_hash: string;
  name: string | null;
  last_used_at: Date | null;
  created_at: Date;
}

export interface CreateRunDto {
  language: Language;
  code: string;
  dependencies?: Record<string, string>;
  timeout?: number;
  snippet_id?: string;
}

export interface CreateSnippetDto {
  title: string;
  description?: string;
  language: Language;
  code: string;
  dependencies?: Record<string, string>;
  visibility?: Visibility;
}

export interface CreateUserDto {
  email: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface SSEEvent {
  type: 'output' | 'metrics' | 'done' | 'error';
  data: string;
}

export interface StreamOutputEvent {
  type: 'output';
  data: {
    output_type: 'stdout' | 'stderr';
    content: string;
  };
}

export interface StreamMetricsEvent {
  type: 'metrics';
  data: RunMetrics;
}

export interface StreamDoneEvent {
  type: 'done';
  data: {
    exit_code: number;
    status: RunStatus;
  };
}

export interface StreamErrorEvent {
  type: 'error';
  data: {
    message: string;
  };
}

export type StreamEvent = StreamOutputEvent | StreamMetricsEvent | StreamDoneEvent | StreamErrorEvent;

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuthPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface JwtTokenPayload extends AuthPayload {
  iat: number;
  exp: number;
}
