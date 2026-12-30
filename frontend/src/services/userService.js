import api from "./api";

// Get logged-in user's profile
export const getMyProfile = async () => {
  const response = await api.get("/users/profile");
  return response.data.user;
};

// Update profile information
export const updateMyProfile = async (profileData) => {
  const response = await api.put("/users/profile", profileData);
  return response.data.user;
};

// Change account password
export const changeMyPassword = async (passwordData) => {
  const response = await api.patch("/users/change-password", passwordData);

  return response.data;
};
