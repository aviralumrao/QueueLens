// Auth is HTTP Basic: the header is kept in sessionStorage so a refresh keeps you logged in,
// and is cleared when the tab closes.

const KEY = 'queueless.auth';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
let authHeader = sessionStorage.getItem(KEY);
let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export function hasCredentials() {
  return Boolean(authHeader);
}

export function getAuthorizationHeader() {
  return authHeader;
}

export function setCredentials(email, password) {
  const bytes = new TextEncoder().encode(`${email}:${password}`);
  authHeader = 'Basic ' + btoa(String.fromCharCode(...bytes));
  sessionStorage.setItem(KEY, authHeader);
}

export function clearCredentials() {
  authHeader = null;
  sessionStorage.removeItem(KEY);
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, silent401 = false } = {}) {
  const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
  if (authHeader) headers.Authorization = authHeader;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_BASE_URL}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the backend. Check the API base URL and your connection.', 0);
  }

  if (res.status === 401) {
    if (!silent401) onUnauthorized();
    throw new ApiError('Email or password is incorrect.', 401);
  }
  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    if (data?.error) throw new ApiError(data.error, res.status);
    if (res.status === 403) throw new ApiError("You don't have permission to do that.", 403);
    if (res.status >= 500) throw new ApiError("The server isn't responding. Is the backend running?", res.status);
    throw new ApiError(`Request failed (${res.status})`, res.status);
  }
  return data;
}

export const api = {
  me: () => request('/me', { silent401: true }),
  register: (body) => request('/auth/register', { method: 'POST', body }),

  equipment: () => request('/equipment'),
  equipmentById: (id) => request(`/equipment/${id}`),
  addEquipment: (body) => request('/equipment', { method: 'POST', body }),
  updateEquipment: (id, body) => request(`/equipment/${id}`, { method: 'PUT', body }),
  deleteEquipment: (id) => request(`/equipment/${id}`, { method: 'DELETE' }),

  schedule: (date) => request(`/schedule?date=${date}`),
  upcomingBookings: (equipmentId) => request(`/equipment/${equipmentId}/bookings`),

  createBooking: (body) => request('/bookings', { method: 'POST', body }),
  myBookings: () => request('/bookings/my'),
  allBookings: () => request('/bookings'),
  cancel: (id) => request(`/bookings/${id}/cancel`, { method: 'PATCH' }),
  approve: (id) => request(`/bookings/${id}/approve`, { method: 'PATCH' }),
  complete: (id) => request(`/bookings/${id}/complete`, { method: 'PATCH' }),

  dashboard: () => request('/admin/dashboard'),
};
