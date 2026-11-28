// src/api/axiosInstance.js
import axios from "axios";

const PUBLIC_OR_CREDENTIAL_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/resend-verification",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
  "/users/me/password",
];

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const isCredentialCheck = PUBLIC_OR_CREDENTIAL_PATHS.some((p) =>
      url.includes(p)
    );
    if (status === 401 && !isCredentialCheck && localStorage.getItem("token")) {
      window.dispatchEvent(new CustomEvent("whisp:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
