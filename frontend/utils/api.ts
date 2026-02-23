const BASE = process.env.EXPO_PUBLIC_BACKEND_URL ?? '';

const headers = (token?: string) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

const handle = async (res: Response) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).detail || 'Request failed');
  return data;
};

export const post = (path: string, body: unknown, token?: string) =>
  fetch(`${BASE}${path}`, { method: 'POST', headers: headers(token), body: JSON.stringify(body) }).then(handle);

export const get = (path: string, token?: string) =>
  fetch(`${BASE}${path}`, { method: 'GET', headers: headers(token) }).then(handle);

export const put = (path: string, body: unknown, token?: string) =>
  fetch(`${BASE}${path}`, { method: 'PUT', headers: headers(token), body: JSON.stringify(body) }).then(handle);

export const del = (path: string, token?: string) =>
  fetch(`${BASE}${path}`, { method: 'DELETE', headers: headers(token) }).then(handle);
