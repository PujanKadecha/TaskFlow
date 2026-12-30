import api from "./api";

// Get activity history for a specific task
export const getTaskActivities = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}/activities`);

  return response.data;
};

// Get activity history for a specific project
export const getProjectActivities = async (projectId) => {
  const response = await api.get(`/projects/${projectId}/activities`);

  return response.data;
};
