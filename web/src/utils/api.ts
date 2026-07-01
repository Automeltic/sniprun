import axios, { AxiosInstance, AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class ApiClient {
  private client: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use((config) => {
      if (this.token) {
        config.headers.Authorization = `Bearer ${this.token}`;
      }
      const apiKey = localStorage.getItem('apiKey');
      if (apiKey && !this.token) {
        config.headers['X-API-Key'] = apiKey;
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          this.token = null;
        }
        return Promise.reject(error);
      }
    );
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('token');
    }
    return this.token;
  }

  async signup(email: string, password: string) {
    const response = await this.client.post('/v1/auth/signup', { email, password });
    return response.data;
  }

  async login(email: string, password: string) {
    const response = await this.client.post('/v1/auth/login', { email, password });
    if (response.data.token) {
      this.setToken(response.data.token);
    }
    return response.data;
  }

  async getMe() {
    const response = await this.client.get('/v1/auth/me');
    return response.data;
  }

  async createRun(data: {
    language: string;
    code: string;
    dependencies?: Record<string, string>;
    timeout?: number;
    snippet_id?: string;
  }) {
    const response = await this.client.post('/v1/runs', data);
    return response.data;
  }

  async getRun(id: string) {
    const response = await this.client.get(`/v1/runs/${id}`);
    return response.data;
  }

  async listRuns(params?: {
    page?: number;
    limit?: number;
    language?: string;
    status?: string;
  }) {
    const response = await this.client.get('/v1/runs', { params });
    return response.data;
  }

  getStreamUrl(runId: string): string {
    return `${API_BASE_URL}/v1/runs/${runId}/stream`;
  }

  async createSnippet(data: {
    title: string;
    description?: string;
    language: string;
    code: string;
    dependencies?: Record<string, string>;
    visibility?: string;
  }) {
    const response = await this.client.post('/v1/snippets', data);
    return response.data;
  }

  async getSnippet(id: string) {
    const response = await this.client.get(`/v1/snippets/${id}`);
    return response.data;
  }

  async listSnippets(params?: {
    page?: number;
    limit?: number;
    language?: string;
    visibility?: string;
  }) {
    const response = await this.client.get('/v1/snippets', { params });
    return response.data;
  }

  async listPublicSnippets(params?: {
    page?: number;
    limit?: number;
    language?: string;
  }) {
    const response = await this.client.get('/v1/snippets/public', { params });
    return response.data;
  }

  async updateSnippet(id: string, data: Partial<{
    title: string;
    description: string;
    language: string;
    code: string;
    dependencies: Record<string, string>;
    visibility: string;
  }>) {
    const response = await this.client.put(`/v1/snippets/${id}`, data);
    return response.data;
  }

  async deleteSnippet(id: string) {
    await this.client.delete(`/v1/snippets/${id}`);
  }

  async getSnippetVersions(id: string) {
    const response = await this.client.get(`/v1/snippets/${id}/versions`);
    return response.data;
  }

  async getSnippetVersion(id: string, version: number) {
    const response = await this.client.get(`/v1/snippets/${id}/versions/${version}`);
    return response.data;
  }

  async createApiKey(name?: string) {
    const response = await this.client.post('/v1/auth/api-keys', { name });
    return response.data;
  }

  async listApiKeys() {
    const response = await this.client.get('/v1/auth/api-keys');
    return response.data;
  }

  async deleteApiKey(id: string) {
    await this.client.delete(`/v1/auth/api-keys/${id}`);
  }

  async getAdminStats() {
    const response = await this.client.get('/v1/admin/stats');
    return response.data;
  }

  async listAllRuns(params?: { page?: number; limit?: number }) {
    const response = await this.client.get('/v1/admin/runs', { params });
    return response.data;
  }

  async listAllUsers(params?: { page?: number; limit?: number }) {
    const response = await this.client.get('/v1/admin/users', { params });
    return response.data;
  }

  async updateUserRole(id: string, role: string) {
    const response = await this.client.patch(`/v1/admin/users/${id}`, { role });
    return response.data;
  }
}

export const api = new ApiClient();
export default api;
