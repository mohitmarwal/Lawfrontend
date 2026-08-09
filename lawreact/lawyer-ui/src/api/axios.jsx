import axios from "axios";

// In local dev (npm run dev) this defaults to the backend's own port. In the
// containerized build, VITE_API_BASE_URL is set to "" at build time so
// requests go to /api and /auth on the SAME origin the frontend is served
// from — nginx then reverse-proxies those paths to the backend service,
// which avoids CORS entirely and needs no hardcoded backend hostname.
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL !== undefined
    ? import.meta.env.VITE_API_BASE_URL
    : "http://localhost:8080";

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Outbound request interception wrapper
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      // Secure authorization alignment injection rule
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Inbound response interceptor to handle expired tokens
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // A 401 from /auth/login itself just means "wrong password" - that's a
    // normal login failure the Login page already shows an error for, not
    // an expired session. Redirecting here would wipe that error off the
    // screen via a hard reload before the user ever saw why it failed.
    const isLoginAttempt = error.config?.url?.includes("/auth/login");
    if (error.response && error.response.status === 401 && !isLoginAttempt) {
      // Clear compromised storage references and redirect if a 401 Unauthorized errors triggers
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;