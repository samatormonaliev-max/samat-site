export const COLORS = {
  bg: '#080D0B',
  surface: '#111916',
  border: 'rgba(255,255,255,0.08)',
  emerald: '#10B981',
  yellow: '#FACC15',
  text: '#FFFFFF',
  textMuted: '#9CA3AF',
  danger: '#EF4444',
};

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export async function mobileRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatKgs(value: number): string {
  return `${new Intl.NumberFormat('en-US').format(value)} KGS`;
}
