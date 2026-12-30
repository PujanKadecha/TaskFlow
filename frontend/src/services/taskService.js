import api from "./api";

// Get all tasks with optional filters
export const getTasks = async (params = {}) => {
  const response = await api.get("/tasks", { params });
  return response.data;
};

// Get tasks belonging to a specific project
export const getProjectTasks = async (projectId, params = {}) => {
  const response = await api.get("/tasks", {
    params: {
      ...params,
      project: projectId,
    },
  });

  return response.data;
};

// Get a single task
export const getTaskById = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}`);
  return response.data.task;
};

// Create a task
export const createTask = async (taskData) => {
  const response = await api.post("/tasks", taskData);
  return response.data.task;
};

// Update a task
export const updateTask = async (taskId, taskData) => {
  const response = await api.put(`/tasks/${taskId}`, taskData);
  return response.data.task;
};

// Update task status
export const updateTaskStatus = async (taskId, status) => {
  const response = await api.patch(`/tasks/${taskId}/status`, {
    status,
  });

  return response.data;
};

// Delete a task
export const deleteTask = async (taskId) => {
  const response = await api.delete(`/tasks/${taskId}`);
  return response.data;
};

// Get my assigned tasks
export const getMyTasks = async (params = {}) => {
  const response = await api.get("/tasks/my-tasks", { params });
  return response.data;
};

// Get overdue tasks
export const getOverdueTasks = async (params = {}) => {
  const response = await api.get("/tasks/overdue", { params });
  return response.data;
};
