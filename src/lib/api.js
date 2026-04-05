import axios from "axios";

function normalizeBaseUrl(value) {
  return value ? value.replace(/\/+$/, "") : value;
}

const ENV_API_BASE = import.meta.env.VITE_API_BASE || import.meta.env.VITE_APP_URL;
const DEFAULT_API_BASE =
  typeof window !== "undefined" ? `${window.location.origin}/backend` : "http://localhost/backend";
const API_BASE = normalizeBaseUrl(ENV_API_BASE || DEFAULT_API_BASE);

const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    Accept: "application/json"
  },
  withCredentials: false,
  validateStatus: () => true
});

function isJsonResponse(data) {
  return data !== null && (typeof data === "object" || Array.isArray(data));
}

async function requestJson(path, options = {}) {
  const { headers: extraHeaders, data, body, method = "GET", ...rest } = options;
  const payload = data ?? body;
  const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;

  const headers = {
    ...(extraHeaders || {})
  };

  if (!isFormData && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await apiClient.request({
    url: path,
    method,
    data: payload,
    headers,
    ...rest
  });

  const { status } = response;
  const ok = status >= 200 && status < 300;
  const responseLike = { ok, status };

  if (!isJsonResponse(response.data)) {
    const snippet =
      typeof response.data === "string" ? response.data.trim().slice(0, 200) : "";
    throw new Error(
      snippet
        ? `Server returned non-JSON response: ${snippet}`
        : "Server returned an empty response."
    );
  }

  return { response: responseLike, data: response.data };
}

export { API_BASE, requestJson, apiClient };
