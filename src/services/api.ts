import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL ?? "https://ai-code-editor-server.onrender.com";

export const api = axios.create({
  baseURL: `${API_BASE}/api`,
});