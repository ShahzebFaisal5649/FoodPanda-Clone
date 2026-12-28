export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'zestrun', ...(body && { 'Content-Type': 'application/json' }) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('You appear to be offline. Check the connection and try again.', 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(data?.error || 'Something went wrong. Please try again.', res.status);
  return data;
}
