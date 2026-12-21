import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const TOKEN_STORAGE_KEY = "codeguard_tokens";

export function getStoredTokens() {
  const raw =
    localStorage.getItem(TOKEN_STORAGE_KEY) ||
    sessionStorage.getItem(TOKEN_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens, remember = true) {
  clearStoredTokens();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

export function clearStoredTokens() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const tokens = getStoredTokens();
  if (tokens?.access) {
    config.headers.Authorization = `Bearer ${tokens.access}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes("/auth/login/") &&
      !original.url?.includes("/auth/refresh/")
    ) {
      const tokens = getStoredTokens();
      if (tokens?.refresh) {
        original._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios.post(`${API_BASE_URL}/auth/refresh/`, {
              refresh: tokens.refresh,
            });
          }
          const res = await refreshPromise;
          refreshPromise = null;
          const updatedTokens = {
            access: res.data.access,
            refresh: res.data.refresh || tokens.refresh,
          };
          const remembered = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
          setStoredTokens(updatedTokens, remembered);
          original.headers.Authorization = `Bearer ${updatedTokens.access}`;
          return api(original);
        } catch {
          refreshPromise = null;
          clearStoredTokens();
        }
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = "An unexpected error occurred.") {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data.message === "string" && data.message !== "Validation or request error.") {
    return data.message;
  }
  if (data.details && typeof data.details === "object") {
    const firstKey = Object.keys(data.details)[0];
    const val = data.details[firstKey];
    if (Array.isArray(val) && val.length > 0) return `${firstKey}: ${val[0]}`;
    if (typeof val === "string") return val;
  }
  if (typeof data.detail === "string") return data.detail;
  return data.message || fallback;
}

export const authApi = {
  register: (payload) => api.post("/auth/register/", payload),
  login: (payload) => api.post("/auth/login/", payload),
  logout: (refresh) => api.post("/auth/logout/", { refresh }),
  getProfile: () => api.get("/auth/profile/"),
  updateProfile: (payload) => api.patch("/auth/profile/", payload),
  changePassword: (payload) => api.post("/auth/change-password/", payload),
  forgotPassword: (email) => api.post("/auth/forgot-password/", { email }),
  resetPassword: (payload) => api.post("/auth/reset-password/", payload),
};

export const analysisApi = {
  getLanguages: () => api.get("/analysis/languages/"),
  detectLanguage: (filename) => api.post("/analysis/detect-language/", { filename }),
  submitFile: (file, language) => {
    const formData = new FormData();
    formData.append("file", file);
    if (language) formData.append("language", language);
    return api.post("/analysis/submit/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  submitCode: ({ code, language, filename }) =>
    api.post("/analysis/submit/", { code, language, filename }),
};

export const reportsApi = {
  list: (params) => api.get("/reports/", { params }),
  get: (analysisId) => api.get(`/reports/${analysisId}/`),
  remove: (analysisId) => api.delete(`/reports/${analysisId}/`),
  compare: (left, right) => api.get("/reports/compare/", { params: { left, right } }),
  exportJson: (analysisId) =>
    api.get(`/reports/${analysisId}/export/`, { responseType: "blob" }),
  explainFinding: (analysisId, findingId, refresh = false) =>
    api.post(`/reports/${analysisId}/findings/${findingId}/explain/`, { refresh }),
};

export const dashboardApi = {
  summary: () => api.get("/dashboard/summary/"),
};

export default api;
