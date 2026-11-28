// src/api/userAPI.js
import axiosInstance from "./axiosInstance";

export const getUserProfile = (id) => axiosInstance.get(`/users/${id}`);
export const updateProfile = (data) => axiosInstance.put("/users/me", data);
export const changePassword = (currentPassword, newPassword) =>
  axiosInstance.put("/users/me/password", { currentPassword, newPassword });
export const deleteAccount = () => axiosInstance.delete("/users/me");
export const searchUsers = (q) =>
  axiosInstance.get("/users/search", { params: { q } });
export const searchUserByUsername = (username) =>
  axiosInstance.get(`/users/search/${encodeURIComponent(username)}`);
export const blockUser = (userId) =>
  axiosInstance.post(`/users/block/${userId}`);
export const unblockUser = (userId) =>
  axiosInstance.post(`/users/unblock/${userId}`);
export const getBlockedUsers = () => axiosInstance.get("/users/blocked");
