// src/api/authAPI.js
import axiosInstance from "./axiosInstance";

export const register = (data) => axiosInstance.post("/auth/register", data);
export const login = (data) => axiosInstance.post("/auth/login", data);
export const logout = () => axiosInstance.post("/auth/logout");
export const verifyEmail = (token) =>
  axiosInstance.get(`/auth/verify-email/${token}`);
export const resendVerification = (email) =>
  axiosInstance.post("/auth/resend-verification", { email });
export const forgotPassword = (email) =>
  axiosInstance.post("/auth/forgot-password", { email });
export const resetPassword = (token, newPassword) =>
  axiosInstance.post(`/auth/reset-password/${token}`, { newPassword });
