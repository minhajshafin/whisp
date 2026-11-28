// src/api/whisperAPI.js
import axiosInstance from "./axiosInstance";

export const getTimeline = (params = {}) =>
  axiosInstance.get("/whispers/timeline", { params });
export const getAllWhispers = (params = {}) =>
  axiosInstance.get("/whispers", { params });
export const getWhispersByUser = (userId, params = {}) =>
  axiosInstance.get(`/whispers/user/${userId}`, { params });
export const getWhisperById = (id) => axiosInstance.get(`/whispers/${id}`);
export const createWhisper = (content) =>
  axiosInstance.post("/whispers", { content });
export const updateWhisper = (id, content) =>
  axiosInstance.put(`/whispers/${id}`, { content });
export const deleteWhisper = (id) => axiosInstance.delete(`/whispers/${id}`);
export const likeWhisper = (id) => axiosInstance.post(`/whispers/${id}/like`);
export const dislikeWhisper = (id) =>
  axiosInstance.post(`/whispers/${id}/dislike`);

// Comments
export const addComment = (whisperId, text) =>
  axiosInstance.post(`/whispers/${whisperId}/comment`, { text });
export const editComment = (whisperId, commentId, text) =>
  axiosInstance.put(`/whispers/${whisperId}/comment/${commentId}`, { text });
export const deleteComment = (whisperId, commentId) =>
  axiosInstance.delete(`/whispers/${whisperId}/comment/${commentId}`);
export const likeComment = (whisperId, commentId) =>
  axiosInstance.post(`/whispers/${whisperId}/comment/${commentId}/like`);
export const dislikeComment = (whisperId, commentId) =>
  axiosInstance.post(`/whispers/${whisperId}/comment/${commentId}/dislike`);

// Replies
export const addReply = (whisperId, commentId, text) =>
  axiosInstance.post(
    `/whispers/${whisperId}/comment/${commentId}/reply`,
    { text }
  );
export const editReply = (whisperId, commentId, replyId, text) =>
  axiosInstance.put(
    `/whispers/${whisperId}/comment/${commentId}/reply/${replyId}`,
    { text }
  );
export const deleteReply = (whisperId, commentId, replyId) =>
  axiosInstance.delete(
    `/whispers/${whisperId}/comment/${commentId}/reply/${replyId}`
  );
export const likeReply = (whisperId, commentId, replyId) =>
  axiosInstance.post(
    `/whispers/${whisperId}/comment/${commentId}/reply/${replyId}/like`
  );
export const dislikeReply = (whisperId, commentId, replyId) =>
  axiosInstance.post(
    `/whispers/${whisperId}/comment/${commentId}/reply/${replyId}/dislike`
  );
