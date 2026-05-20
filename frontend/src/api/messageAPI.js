// src/api/messageAPI.js
import axiosInstance from "./axiosInstance";

export const getConversation = (friendId) =>
  axiosInstance.get(`/messages/${friendId}`);
export const sendMessage = (receiverId, content) =>
  axiosInstance.post("/messages", { receiverId, content });
