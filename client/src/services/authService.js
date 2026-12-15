import { apiRequest, clearAuthToken, setAuthToken } from "./api";

export const registerRequest = async (payload) => {
  const data = await apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
};

export const loginRequest = async (payload) => {
  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
};

export const getMeRequest = () => apiRequest("/auth/me");

export const logoutRequest = async () => {
  try {
    return await apiRequest("/auth/logout", {
      method: "POST",
    });
  } finally {
    clearAuthToken();
  }
};

export const updateProfileRequest = (payload) =>
  apiRequest("/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const uploadAvatarRequest = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest("/auth/avatar", {
    method: "POST",
    body: formData,
  });
};
