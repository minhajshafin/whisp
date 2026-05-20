// src/api/friendAPI.js
import axiosInstance from "./axiosInstance";

export const getFriends = () => axiosInstance.get("/friends/friends");
export const getIncomingRequests = () => axiosInstance.get("/friends/requests");
export const getOutgoingRequests = () => axiosInstance.get("/friends/outgoing");
export const getMutualFriends = (friendId) =>
  axiosInstance.get(`/friends/mutual/${friendId}`);
export const sendRequest = (receiverId) =>
  axiosInstance.post("/friends/request", { receiverId });
export const acceptRequest = (senderId) =>
  axiosInstance.post("/friends/accept", { senderId });
export const rejectRequest = (senderId) =>
  axiosInstance.post("/friends/reject", { senderId });
export const cancelRequest = (receiverId) =>
  axiosInstance.post("/friends/cancel", { receiverId });
export const removeFriend = (friendId) =>
  axiosInstance.delete(`/friends/${friendId}`);
