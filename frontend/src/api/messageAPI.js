// src/api/messageAPI.js
import axiosInstance from "./axiosInstance";

export const getConversations = () => axiosInstance.get("/messages/conversations");
export const getConversation = (friendId) =>
  axiosInstance.get(`/messages/${friendId}`);
export const sendMessage = (receiverId, content) =>
  axiosInstance.post("/messages", { receiverId, content });
export const getUnreadCounts = () => axiosInstance.get("/messages/unread");
export const markConversationRead = (friendId) =>
  axiosInstance.put(`/messages/${friendId}/read`);
