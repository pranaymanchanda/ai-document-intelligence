import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: `${API_BASE}/api/v1`,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem("refresh_token");
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_BASE}/api/v1/auth/refresh`, {
            refresh_token: refreshToken,
          });
          localStorage.setItem("access_token", data.access_token);
          localStorage.setItem("refresh_token", data.refresh_token);
          original.headers.Authorization = `Bearer ${data.access_token}`;
          return apiClient(original);
        } catch {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          window.location.href = "/login";
        }
      } else {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((d) => d.msg).join(", ");
  }
  if (error instanceof Error) return error.message;
  return "An unexpected error occurred";
}

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post("/auth/login", { email, password }),
  register: (data: { email: string; password: string; full_name: string; role?: string }) =>
    apiClient.post("/auth/register", data),
  me: () => apiClient.get("/auth/me"),
  changePassword: (current_password: string, new_password: string) =>
    apiClient.post("/auth/change-password", { current_password, new_password }),
};

// Documents
export const documentsApi = {
  list: (params?: { page?: number; size?: number; status_filter?: string }) =>
    apiClient.get("/documents", { params }),
  get: (id: string) => apiClient.get(`/documents/${id}`),
  getUrl: (id: string) => apiClient.get(`/documents/${id}/url`),
  upload: (formData: FormData) =>
    apiClient.post("/documents", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  update: (id: string, data: { title?: string; summary?: string }) =>
    apiClient.patch(`/documents/${id}`, data),
  delete: (id: string) => apiClient.delete(`/documents/${id}`),
  summarize: (id: string, prompt?: string) =>
    apiClient.post(`/documents/${id}/summarize`, { document_id: id, prompt }),
  ask: (id: string, question: string) =>
    apiClient.post(`/documents/${id}/ask`, null, { params: { question } }),
  addPermission: (id: string, data: { user_id?: string; role?: string; permission: string }) =>
    apiClient.post(`/documents/${id}/permissions`, data),
  listPermissions: (id: string) => apiClient.get(`/documents/${id}/permissions`),
  removePermission: (docId: string, permId: string) =>
    apiClient.delete(`/documents/${docId}/permissions/${permId}`),
};

// Search
export const searchApi = {
  fullText: (q: string, page = 1, size = 20) =>
    apiClient.get("/search/full-text", { params: { q, page, size } }),
  semantic: (q: string, limit = 10, threshold = 0.3) =>
    apiClient.get("/search/semantic", { params: { q, limit, threshold } }),
};

// Annotations
export const annotationsApi = {
  list: (documentId: string, page_number?: number) =>
    apiClient.get(`/annotations/documents/${documentId}/annotations`, {
      params: page_number !== undefined ? { page_number } : {},
    }),
  create: (documentId: string, data: object) =>
    apiClient.post(`/annotations/documents/${documentId}/annotations`, data),
  update: (annotationId: string, data: object) =>
    apiClient.patch(`/annotations/annotations/${annotationId}`, data),
  delete: (annotationId: string) =>
    apiClient.delete(`/annotations/annotations/${annotationId}`),
};

// Admin
export const adminApi = {
  listUsers: (params?: { page?: number; size?: number; role?: string }) =>
    apiClient.get("/admin/users", { params }),
  getUser: (id: string) => apiClient.get(`/admin/users/${id}`),
  updateUser: (id: string, data: object) => apiClient.patch(`/admin/users/${id}`, data),
  deleteUser: (id: string) => apiClient.delete(`/admin/users/${id}`),
  auditLogs: (params?: { page?: number; size?: number; action?: string; user_id?: string }) =>
    apiClient.get("/admin/audit-logs", { params }),
  stats: () => apiClient.get("/admin/stats"),
};
