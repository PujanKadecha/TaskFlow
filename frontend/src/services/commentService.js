import api from "./api";

// Get all comments for a task
export const getTaskComments = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}/comments`);
  return response.data;
};

// Add a comment to a task
export const createTaskComment = async (taskId, commentData) => {
  const response = await api.post(`/tasks/${taskId}/comments`, commentData);

  return response.data;
};

// Update an existing comment
export const updateComment = async (commentId, commentData) => {
  const response = await api.put(`/comments/${commentId}`, commentData);

  return response.data;
};

// Delete a comment
export const deleteComment = async (commentId) => {
  const response = await api.delete(`/comments/${commentId}`);
  return response.data;
};
