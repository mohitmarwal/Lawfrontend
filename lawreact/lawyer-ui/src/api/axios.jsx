import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "http://localhost:8080", // Change this URL string to match your running production server port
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
    if (error.response && error.response.status === 401) {
      // Clear compromised storage references and redirect if a 401 Unauthorized errors triggers
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;