import api from "./api";

// Get projects and collect their team members
export const getTeamMembers = async () => {
  const response = await api.get("/projects");

  const projects = response.data.projects || [];
  const membersMap = new Map();

  projects.forEach((project) => {
    (project.members || []).forEach((member) => {
      // Support populated member objects
      if (!member || !member._id) return;

      const memberId = member._id.toString();

      if (!membersMap.has(memberId)) {
        membersMap.set(memberId, {
          ...member,
          projects: [],
        });
      }

      const existingMember = membersMap.get(memberId);

      existingMember.projects.push({
        _id: project._id,
        name: project.name,
      });
    });
  });

  return Array.from(membersMap.values()).map((member) => ({
    ...member,
    projectsCount: member.projects.length,
  }));
};

// Add a member to a project
export const addTeamMember = async (projectId, userId) => {
  const response = await api.post(`/projects/${projectId}/members`, { userId });

  return response.data;
};

// Remove a member from a project
export const removeTeamMember = async (projectId, userId) => {
  const response = await api.delete(`/projects/${projectId}/members/${userId}`);

  return response.data;
};

// Search registered users by name or email
export const searchUsers = async (searchTerm) => {
  const response = await api.get("/users/search", {
    params: {
      q: searchTerm,
    },
  });

  return response.data.users || [];
};
