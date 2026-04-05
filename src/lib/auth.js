function getAuthToken() {
  return localStorage.getItem("authToken") || "";
}

function authHeaders(extraHeaders = {}) {
  const token = getAuthToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders
  };
}

export {
  authHeaders,
  getAuthToken
};
