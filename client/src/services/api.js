const rawApiUrl = import.meta.env.VITE_API_URL;
const API_BASE_URL = rawApiUrl ? rawApiUrl.replace(/\/+$/, "") : "";

export const apiRequest = async (endpoint, options = {}) => {
  if (!API_BASE_URL) {
    throw new Error("VITE_API_URL is not configured in client environment");
  }

  const { headers = {}, ...restOptions } = options;
  const isFormData = restOptions.body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...restOptions,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

export const checkServerHealth = () => apiRequest("/health");
