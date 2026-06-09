import { API_URL } from './config'

async function request(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (email, password, username) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, username }) }),
  me: () => request('/auth/me'),

  getPlans: () => request('/plans'),

  getServers: () => request('/servers'),
  getServer: (id) => request(`/servers/${id}`),
  createServer: (data) =>
    request('/servers', { method: 'POST', body: JSON.stringify(data) }),
  deployServer: (id) =>
    request(`/servers/${id}/deploy`, { method: 'POST' }),
  startServer: (id) =>
    request(`/servers/${id}/start`, { method: 'POST' }),
  stopServer: (id) =>
    request(`/servers/${id}/stop`, { method: 'POST' }),
  restartServer: (id) =>
    request(`/servers/${id}/restart`, { method: 'POST' }),
  deleteServer: (id) =>
    request(`/servers/${id}`, { method: 'DELETE' }),
  getLogs: (id, tail = 100) =>
    request(`/servers/${id}/logs?tail=${tail}`),
  sendCommand: (id, command) =>
    request(`/servers/${id}/command`, { method: 'POST', body: JSON.stringify({ command }) }),
  getStats: (id) =>
    request(`/servers/${id}/stats`),
  updateSettings: (id, data) =>
    request(`/servers/${id}/settings`, { method: 'PATCH', body: JSON.stringify(data) }),
};
