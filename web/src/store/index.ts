import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';
import api from '../utils/api';

interface UserState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<{ apiKey?: string }>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const data = await api.login(email, password);
          set({
            user: data.user,
            token: data.token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error: unknown) {
          const err = error as { response?: { data?: { message?: string } } };
          set({
            error: err.response?.data?.message || 'Login failed',
            isLoading: false,
          });
          throw error;
        }
      },

      signup: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const data = await api.signup(email, password);
          set({
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
          });
          return { apiKey: data.api_key };
        } catch (error: unknown) {
          const err = error as { response?: { data?: { message?: string } } };
          set({
            error: err.response?.data?.message || 'Signup failed',
            isLoading: false,
          });
          throw error;
        }
      },

      logout: () => {
        api.clearToken();
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });
      },

      checkAuth: async () => {
        const token = get().token || api.getToken();
        if (!token) {
          set({ isAuthenticated: false });
          return;
        }

        try {
          const user = await api.getMe();
          set({ user, isAuthenticated: true, token });
        } catch {
          api.clearToken();
          set({ user: null, token: null, isAuthenticated: false });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'sniprun-user-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

interface RunState {
  runs: import('../types').Run[];
  currentRun: import('../types').Run | null;
  streamBuffer: string;
  isRunning: boolean;
  isStreaming: boolean;
  page: number;
  totalPages: number;
  totalRuns: number;
  fetchRuns: (params?: { page?: number; limit?: number; language?: string; status?: string }) => Promise<void>;
  fetchRun: (id: string) => Promise<void>;
  executeCode: (params: {
    language: string;
    code: string;
    dependencies?: Record<string, string>;
    timeout?: number;
    snippet_id?: string;
  }) => Promise<string>;
  subscribeToStream: (runId: string) => () => void;
  clearStreamBuffer: () => void;
  clearCurrentRun: () => void;
}

export const useRunStore = create<RunState>((set, get) => ({
  runs: [],
  currentRun: null,
  streamBuffer: '',
  isRunning: false,
  isStreaming: false,
  page: 1,
  totalPages: 1,
  totalRuns: 0,

  fetchRuns: async (params = {}) => {
    try {
      const result = await api.listRuns({
        page: params.page || 1,
        limit: params.limit || 20,
        language: params.language,
        status: params.status,
      });
      set({
        runs: result.data,
        page: result.page,
        totalPages: result.totalPages,
        totalRuns: result.total,
      });
    } catch (error) {
      console.error('Failed to fetch runs:', error);
    }
  },

  fetchRun: async (id: string) => {
    try {
      const run = await api.getRun(id);
      set({ currentRun: run });
    } catch (error) {
      console.error('Failed to fetch run:', error);
    }
  },

  executeCode: async (params) => {
    set({ isRunning: true, streamBuffer: '' });
    try {
      const result = await api.createRun(params);
      return result.run_id;
    } catch (error) {
      set({ isRunning: false });
      throw error;
    }
  },

  subscribeToStream: (runId: string) => {
    set({ isStreaming: true });

    const eventSource = new EventSource(api.getStreamUrl(runId));

    eventSource.addEventListener('output', (event) => {
      const data = JSON.parse(event.data);
      set((state) => ({
        streamBuffer: state.streamBuffer + data.content,
      }));
    });

    eventSource.addEventListener('metrics', (event) => {
      const data = JSON.parse(event.data);
      set((state) => ({
        currentRun: state.currentRun
          ? { ...state.currentRun, metrics: data }
          : null,
      }));
    });

    eventSource.addEventListener('done', () => {
      set({ isStreaming: false, isRunning: false });
      eventSource.close();
      get().fetchRun(runId);
    });

    eventSource.addEventListener('error', (event) => {
      console.error('Stream error:', event);
      set({ isStreaming: false, isRunning: false });
      eventSource.close();
    });

    return () => {
      eventSource.close();
      set({ isStreaming: false });
    };
  },

  clearStreamBuffer: () => set({ streamBuffer: '' }),
  clearCurrentRun: () => set({ currentRun: null }),
}));

interface SnippetState {
  snippets: import('../types').Snippet[];
  currentSnippet: import('../types').Snippet | null;
  versions: import('../types').SnippetVersion[];
  page: number;
  totalPages: number;
  totalSnippets: number;
  isLoading: boolean;
  fetchSnippets: (params?: {
    page?: number;
    limit?: number;
    language?: string;
    visibility?: string;
  }) => Promise<void>;
  fetchSnippet: (id: string) => Promise<void>;
  createSnippet: (data: {
    title: string;
    description?: string;
    language: string;
    code: string;
    dependencies?: Record<string, string>;
    visibility?: string;
  }) => Promise<import('../types').Snippet>;
  updateSnippet: (
    id: string,
    data: Partial<{
      title: string;
      description: string;
      language: string;
      code: string;
      dependencies: Record<string, string>;
      visibility: string;
    }>
  ) => Promise<void>;
  deleteSnippet: (id: string) => Promise<void>;
  fetchVersions: (id: string) => Promise<void>;
  clearCurrentSnippet: () => void;
}

export const useSnippetStore = create<SnippetState>((set) => ({
  snippets: [],
  currentSnippet: null,
  versions: [],
  page: 1,
  totalPages: 1,
  totalSnippets: 0,
  isLoading: false,

  fetchSnippets: async (params = {}) => {
    set({ isLoading: true });
    try {
      const result = await api.listSnippets({
        page: params.page || 1,
        limit: params.limit || 20,
        language: params.language,
        visibility: params.visibility,
      });
      set({
        snippets: result.data,
        page: result.page,
        totalPages: result.totalPages,
        totalSnippets: result.total,
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to fetch snippets:', error);
      set({ isLoading: false });
    }
  },

  fetchSnippet: async (id: string) => {
    set({ isLoading: true });
    try {
      const snippet = await api.getSnippet(id);
      set({ currentSnippet: snippet, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch snippet:', error);
      set({ isLoading: false });
    }
  },

  createSnippet: async (data) => {
    const snippet = await api.createSnippet(data);
    set((state) => ({
      snippets: [snippet, ...state.snippets],
    }));
    return snippet;
  },

  updateSnippet: async (id, data) => {
    const updated = await api.updateSnippet(id, data);
    set((state) => ({
      snippets: state.snippets.map((s) => (s.id === id ? updated : s)),
      currentSnippet: state.currentSnippet?.id === id ? updated : state.currentSnippet,
    }));
  },

  deleteSnippet: async (id) => {
    await api.deleteSnippet(id);
    set((state) => ({
      snippets: state.snippets.filter((s) => s.id !== id),
    }));
  },

  fetchVersions: async (id) => {
    try {
      const versions = await api.getSnippetVersions(id);
      set({ versions });
    } catch (error) {
      console.error('Failed to fetch versions:', error);
    }
  },

  clearCurrentSnippet: () => set({ currentSnippet: null, versions: [] }),
}));
