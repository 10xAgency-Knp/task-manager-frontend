import axios from "axios";
import { getAuthToken } from "./httpApi.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8001/api";

const chatClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: "application/json" }
});

chatClient.interceptors.request.use(config => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const chatApi = {
  listUsers: () => chatClient.get("/chat/users").then(r => r.data.data || []),
  listConversations: () => chatClient.get("/conversations").then(r => r.data.data || []),
  startDirect: userId => chatClient.post(`/conversations/direct/${userId}`).then(r => r.data.data),
  createGroup: payload => chatClient.post("/conversations/group", payload).then(r => r.data.data),
  updateParticipants: (convId, payload) =>
    chatClient.post(`/conversations/${convId}/participants`, payload).then(r => r.data.participants || []),
  updateGroupName: (convId, name) =>
    chatClient.patch(`/conversations/${convId}/name`, { name }).then(r => r.data.data),
  getMessages: (convId, page = 1) =>
    chatClient.get(`/conversations/${convId}/messages`, { params: { page } }).then(r => r.data),
  sendMessage: (convId, { body, attachment, replyToId, mentionedUserIds = [] }) => {
    if (attachment) {
      const fd = new FormData();
      if (body) fd.append("body", body);
      if (replyToId) fd.append("reply_to_id", String(replyToId));
      mentionedUserIds.forEach(id => fd.append("mentioned_user_ids[]", String(id)));
      fd.append("attachment", attachment);
      return chatClient.post(`/conversations/${convId}/messages`, fd).then(r => r.data.data);
    }
    return chatClient.post(`/conversations/${convId}/messages`, {
      body,
      reply_to_id: replyToId || null,
      mentioned_user_ids: mentionedUserIds,
    }).then(r => r.data.data);
  },
  updateMessage: (convId, msgId, body) =>
    chatClient.patch(`/conversations/${convId}/messages/${msgId}`, { body }).then(r => r.data.data),
  togglePin: (convId, msgId) =>
    chatClient.post(`/conversations/${convId}/messages/${msgId}/pin`).then(r => r.data.data),
  reactMessage: (convId, msgId, emoji) =>
    chatClient.post(`/conversations/${convId}/messages/${msgId}/react`, { emoji }).then(r => r.data.data),
  deleteMessage: (convId, msgId) =>
    chatClient.delete(`/conversations/${convId}/messages/${msgId}`).then(r => r.data),
  markRead: convId => chatClient.post(`/conversations/${convId}/read`).then(r => r.data)
};
