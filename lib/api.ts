import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

// ─── AI helpers (call NestJS /api/ai/*) ──────────────────────────────────────
// ── Safe fetch wrapper — catches HTML error pages ────────────────────────────
async function safePost(url: string, data: any) {
  const res = await api.post(url, data);
  return res.data;
}

export const aiApi = {
  transcribe: (audio: string, mimeType: string) =>
    safePost('/ai/transcribe', { audio, mimeType }),

  restructure: (payload: {
    transcript: string;
    mode: string;
    nodes: any[];
    templateId: string;
    styleProfileText?: string;
  }) => safePost('/ai/restructure', payload),

  command: (nodeText: string, command: string) =>
    safePost('/ai/command', { nodeText, command }),

  generateImpression: (nodes: any[], mode: string, styleProfileText?: string) =>
    safePost('/ai/generate-impression', { nodes, mode, styleProfileText }),

  analyzeTemplate: (fileBase64: string, fileName: string) =>
    safePost('/ai/analyze-template', { fileBase64, fileName }),

  analyzeTrainingReports: (files: { fileBase64: string; fileName: string }[]) =>
    safePost('/ai/analyze-training-reports', { files }),

  health: () => api.get('/ai/health').then((r) => r.data),
};

export default api;
