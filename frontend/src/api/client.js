import { config } from "../config.js";
import { getAccessToken } from "./auth.js";

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

export function createApiClient({ baseUrl, getToken, onUnauthorized, fetch = globalThis.fetch }) {
  return async function request(path, { method = "GET", body, signal } = {}) {
    const token = await getToken();
    if (!token) {
      onUnauthorized?.();
      throw new ApiError("unauthorized", 401);
    }
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      signal,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401) onUnauthorized?.();
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new ApiError(data.error || `${method} ${path} a raspuns cu ${res.status}`, res.status, data.fields);
    }
    return res.status === 204 ? null : res.json();
  };
}

let unauthorizedHandler = null;
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export const apiRequest = createApiClient({
  baseUrl: config.apiBaseUrl,
  getToken: getAccessToken,
  onUnauthorized: () => unauthorizedHandler?.(),
  fetch: (...args) => globalThis.fetch(...args),
});
