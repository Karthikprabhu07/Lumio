import { apiRequest } from "./api";

export const registerRequest = (payload) =>
  apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const loginRequest = (payload) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getMeRequest = () => apiRequest("/auth/me");

export const logoutRequest = () =>
  apiRequest("/auth/logout", {
    method: "POST",
  });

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
