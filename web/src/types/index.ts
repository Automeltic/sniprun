export type Language = 'js' | 'ts' | 'py' | 'go';
export type RunStatus = 'queued' | 'running' | 'completed' | 'failed' | 'timeout';
export type Visibility = 'public' | 'private';
export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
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
  created_at: string;
  updated_at: string;
}

export interface SnippetVersion {
  id: string;
  snippet_id: string;
  version_number: number;
  code: string;
  dependencies: Record<string, string>;
  created_at: string;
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
  created_at: string;
  completed_at: string | null;
}

export interface RunMetrics {
  cpu_time_ms: number;
  memory_peak_kb: number;
  wall_time_ms: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuthResponse {
  token?: string;
  user: User;
  message: string;
  api_key?: string;
}

export interface CreateRunResponse {
  run_id: string;
  status: string;
  stream_url: string;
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

export const LANGUAGE_LABELS: Record<Language, string> = {
  js: 'JavaScript',
  ts: 'TypeScript',
  py: 'Python',
  go: 'Go',
};

export const LANGUAGE_FILE_EXTENSIONS: Record<Language, string> = {
  js: 'js',
  ts: 'ts',
  py: 'py',
  go: 'go',
};
