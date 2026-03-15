import axios from "axios";
import { API_URL } from "../config/index.js";

// ── token / user helpers ──────────────────────────────────────────────────────

export const getToken = () =>
  typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;

export const setToken = (t) =>
  typeof window !== "undefined" && localStorage.setItem("accessToken", t);

export const clearToken = () =>
  typeof window !== "undefined" && localStorage.removeItem("accessToken");

export const getUser = () => {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
};

export const setUser = (u) =>
  typeof window !== "undefined" && localStorage.setItem("user", JSON.stringify(u));

export const clearUser = () =>
  typeof window !== "undefined" && localStorage.removeItem("user");

// ── axios instance ────────────────────────────────────────────────────────────

const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,          // send refresh cookie on every request
});

// ── request interceptor — attach current token ───────────────────────────────

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

// ── response interceptor ─────────────────────────────────────────────────────

let _isRefreshing = false;
let _retryQueue   = [];           // requests waiting while refresh is in flight

const _processQueue = (error) => {
  _retryQueue.forEach((p) => (error ? p.reject(error) : p.resolve()));
  _retryQueue = [];
};

apiClient.interceptors.response.use(
  // ── success — persist new token, unwrap ApiResponse ────────────────────────
  (response) => {
    const authHeader = response.headers["authorization"];
    if (authHeader) {
      const newToken = authHeader.split(" ")[1];
      if (newToken) setToken(newToken);
    }
    // Backend ApiResponse shape: { statusCode, data, message }
    return response.data?.data ?? response.data;
  },

  // ── error — attempt silent token refresh on 401 / 403 ──────────────────────
  async (error) => {
    const original = error.config;

    const status = error.response?.status;
    const isAuthError = status === 401 || status === 403;
    const isRefreshCall = original.url?.includes("/user/refresh");

    // If not an auth error, or already retried, or this IS the refresh call — bail
    if (!isAuthError || original._retried || isRefreshCall) {
      return Promise.reject(_normalizeError(error));
    }

    // If a refresh is already in flight, queue this request until it resolves
    if (_isRefreshing) {
      return new Promise((resolve, reject) => {
        _retryQueue.push({ resolve, reject });
      })
        .then(() => apiClient(original))
        .catch((err) => Promise.reject(err));
    }

    original._retried  = true;
    _isRefreshing      = true;

    try {
      // Call refresh — backend sets new token in Authorization response header,
      // which our success interceptor above will automatically persist via setToken
      await apiClient.get("/user/refresh");

      _processQueue(null);
      return apiClient(original);           // retry original request with new token
    } catch (refreshErr) {
      // Refresh failed — session is dead, send user to login
      _processQueue(refreshErr);
      clearToken();
      clearUser();
      if (typeof window !== "undefined") window.location.href = "/login";
      return Promise.reject(_normalizeError(refreshErr));
    } finally {
      _isRefreshing = false;
    }
  }
);

// ── error normalizer ──────────────────────────────────────────────────────────

const _normalizeError = (error) => {
  const errBody = error.response?.data?.error;

  let message = "Something went wrong";

  if (errBody) {
    if (typeof errBody.message === "string") {
      message = errBody.message;
    } else if (typeof errBody.message === "object" && errBody.message !== null) {
      message = Object.entries(errBody.message)
        .map(([field, msgs]) => {
          const label = field.charAt(0).toUpperCase() + field.slice(1);
          const lines = Array.isArray(msgs) ? msgs : [msgs];
          return `${label}\n${lines.map((m) => `• ${m}`).join("\n")}`;
        })
        .join("\n\n");
    }
  } else if (error.response?.data?.message) {
    message = error.response.data.message;
  } else if (error.message) {
    message = error.message;
  }

  return new Error(message);
};

export default apiClient;