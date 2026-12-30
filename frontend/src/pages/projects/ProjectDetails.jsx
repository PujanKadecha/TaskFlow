import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Users,
  UserRound,
  Clock3,
  Flag,
  FolderKanban,
  Mail,
  RefreshCw,
  Plus,
  X,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  getProjectTasks,
  updateTask,
  deleteTask,
  updateTaskStatus,
} from "../../services/taskService";
import { getProjectById } from "../../services/projectService";
import { toast } from "react-hot-toast";
import { createTask } from "../../services/taskService";
import {
  addTeamMember,
  removeTeamMember,
  searchUsers,
} from "../../services/teamService";

function formatDate(date) {
  if (!date) return "Not set";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function isTaskOverdue(task) {
  if (!task.dueDate || task.status === "completed") {
    return false;
  }

  const dueDate = new Date(task.dueDate);
  const today = new Date();

  dueDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return dueDate < today;
}

export default function ProjectDetails() {
  const { projectId } = useParams();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState("");
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberResults, setMemberResults] = useState([]);
  const [searchingMembers, setSearchingMembers] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [savingMember, setSavingMember] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState(null);
  const [taskSearch, setTaskSearch] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("all");
  const [taskSort, setTaskSort] = useState("newest");

  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    assignedTo: "",
    dueDate: "",
    labels: "",
  });
  const [assigneeSearch, setAssigneeSearch] = useState("");

  const fetchProject = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getProjectById(projectId);
      setProject(data);
    } catch (err) {
      console.error("Project details error:", err);

      setError(
        err.response?.data?.message || "Unable to load project details.",
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const fetchProjectTasks = useCallback(async () => {
    try {
      setTasksLoading(true);
      setTasksError("");

      const response = await getProjectTasks(projectId);

      setTasks(response.tasks || []);
    } catch (err) {
      console.error("Failed to fetch project tasks:", err);

      setTasksError(
        err.response?.data?.message || "Unable to load project tasks.",
      );
    } finally {
      setTasksLoading(false);
    }
  }, [projectId]);

  const handleAddMember = async (e) => {
    e.preventDefault();

    if (!selectedMember) {
      toast.error("Please select a member.");
      return;
    }

    try {
      setSavingMember(true);

      await addTeamMember(projectId, selectedMember._id);

      await fetchProject();

      setShowMemberModal(false);
      setMemberSearch("");
      setMemberResults([]);
      setSelectedMember(null);

      toast.success("Project member added successfully!");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to add project member.",
      );
    } finally {
      setSavingMember(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this member from the project?",
    );

    if (!confirmed) return;

    try {
      setRemovingMemberId(memberId);

      await removeTeamMember(projectId, memberId);

      await fetchProject();

      toast.success("Project member removed successfully!");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to remove project member.",
      );
    } finally {
      setRemovingMemberId(null);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();

    if (taskForm.title.trim().length < 2) {
      toast.error("Task title must contain at least 2 characters.");
      return;
    }

    try {
      setSavingTask(true);

      const taskData = {
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        project: projectId,
        status: taskForm.status,
        priority: taskForm.priority,
        ...(taskForm.assignedTo && {
          assignedTo: taskForm.assignedTo,
        }),
        ...(taskForm.dueDate && {
          dueDate: taskForm.dueDate,
        }),
        labels: taskForm.labels
          .split(",")
          .map((label) => label.trim())
          .filter(Boolean),
      };

      await createTask(taskData);

      await fetchProjectTasks();

      setTaskForm({
        title: "",
        description: "",
        status: "todo",
        priority: "medium",
        assignedTo: "",
        dueDate: "",
        labels: "",
      });

      setShowTaskModal(false);

      toast.success("Task created successfully!");
    } catch (err) {
      console.error("Create task error:", err);

      toast.error(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.msg ||
          "Unable to create task.",
      );
    } finally {
      setSavingTask(false);
    }
  };

  const handleEditTask = async (e) => {
    e.preventDefault();

    if (!editingTask) return;

    if (editingTask.title.trim().length < 2) {
      toast.error("Task title must contain at least 2 characters.");
      return;
    }

    try {
      setSavingTask(true);

      await updateTask(editingTask._id, {
        title: editingTask.title.trim(),
        description: editingTask.description.trim(),
        priority: editingTask.priority,
        dueDate: editingTask.dueDate || null,
        labels: editingTask.labels
          .split(",")
          .map((label) => label.trim())
          .filter(Boolean),
        assignedTo:
          editingTask.assignedTo?._id || editingTask.assignedTo || null,
      });

      await fetchProjectTasks();

      setEditingTask(null);
      toast.success("Task updated successfully!");
    } catch (error) {
      console.error("Update task error:", error);

      toast.error(
        error.response?.data?.message ||
          error.response?.data?.errors?.[0]?.msg ||
          "Unable to update task.",
      );
    } finally {
      setSavingTask(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?",
    );

    if (!confirmed) return;

    try {
      setDeletingTaskId(taskId);

      await deleteTask(taskId);

      setTasks((previousTasks) =>
        previousTasks.filter((task) => task._id !== taskId),
      );

      toast.success("Task deleted successfully!");
    } catch (error) {
      console.error("Delete task error:", error);

      toast.error(error.response?.data?.message || "Unable to delete task.");
    } finally {
      setDeletingTaskId(null);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await updateTaskStatus(taskId, newStatus);

      setTasks((previousTasks) =>
        previousTasks.map((task) =>
          task._id === taskId ? { ...task, status: newStatus } : task,
        ),
      );

      toast.success("Task status updated!");
    } catch (error) {
      console.error("Status update error:", error);

      toast.error(
        error.response?.data?.message || "Unable to update task status.",
      );
    }
  };

  useEffect(() => {
    const query = memberSearch.trim();

    if (query.length < 2) {
      setMemberResults([]);
      setSearchingMembers(false);
      return;
    }

    let active = true;

    const timer = setTimeout(async () => {
      try {
        setSearchingMembers(true);

        const results = await searchUsers(query);

        if (active) {
          const existingMemberIds = new Set(
            (project?.members || []).map((member) => member._id.toString()),
          );

          setMemberResults(
            results.filter(
              (member) => !existingMemberIds.has(member._id.toString()),
            ),
          );
        }
      } catch (error) {
        if (active) {
          toast.error("Unable to search users.");
        }
      } finally {
        if (active) setSearchingMembers(false);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [memberSearch, project]);

  useEffect(() => {
    if (projectId) {
      fetchProject();
      fetchProjectTasks();
    }
  }, [projectId, fetchProject, fetchProjectTasks]);

  if (loading) {
    return (
      <div className="project-details-message">
        <div className="loading-spinner" />
        <p>Loading project details...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="project-details-message">
        <FolderKanban size={35} />
        <h2>Project not found</h2>
        <p>{error || "This project could not be found."}</p>

        <button type="button" className="primary-btn" onClick={fetchProject}>
          <RefreshCw size={16} />
          Try Again
        </button>

        <Link to="/projects" className="details-back-link">
          Back to Projects
        </Link>
      </div>
    );
  }

  const owner = project.owner || {};
  const members = project.members || [];

  const taskStatistics = {
    total: tasks.length,
    todo: tasks.filter((task) => task.status === "todo").length,
    inProgress: tasks.filter((task) => task.status === "in-progress").length,
    completed: tasks.filter((task) => task.status === "completed").length,
  };

  const taskCompletionPercentage =
    taskStatistics.total === 0
      ? 0
      : Math.round((taskStatistics.completed / taskStatistics.total) * 100);

  const filteredProjectTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      ?.toLowerCase()
      .includes(taskSearch.toLowerCase());

    const matchesStatus =
      taskStatusFilter === "all" || task.status === taskStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const sortedProjectTasks = [...filteredProjectTasks].sort((a, b) => {
    if (taskSort === "dueDate") {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    }

    if (taskSort === "priority") {
      const priorityOrder = {
        urgent: 4,
        high: 3,
        medium: 2,
        low: 1,
      };

      return (
        (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0)
      );
    }

    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  const filteredAssigneeMembers = members.filter((member) => {
    const query = assigneeSearch.trim().toLowerCase();

    return (
      member.name?.toLowerCase().includes(query) ||
      member.email?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="project-details-page">
      <Link to="/projects" className="details-back-link">
        <ArrowLeft size={17} />
        Back to Projects
      </Link>

      <div
        className="project-details-banner"
        style={{
          borderTop: `5px solid ${project.color || "#6366f1"}`,
        }}
      >
        <div className="project-details-heading">
          <div
            className="project-details-icon"
            style={{
              color: project.color || "#6366f1",
              backgroundColor: `${project.color || "#6366f1"}18`,
            }}
          >
            <FolderKanban size={27} />
          </div>

          <div className="project-details-title">
            <div className="page-eyebrow">PROJECT OVERVIEW</div>
            <h1>{project.name}</h1>
            <p>{project.description || "No project description available."}</p>
          </div>
        </div>

        <div className="project-details-badges">
          <span className={`project-status status-${project.status}`}>
            {project.status?.replace("-", " ") || "Unknown"}
          </span>

          <span
            className={`project-priority-badge priority-${project.priority}`}
          >
            <Flag size={14} />
            {project.priority || "Not set"} priority
          </span>
        </div>
      </div>

      <div className="project-details-section-heading">
        <h2>Project Information</h2>
        <p>Important dates and project ownership.</p>
      </div>

      <div className="project-information-grid">
        <div className="project-info-card">
          <div className="project-info-icon purple">
            <CalendarDays size={20} />
          </div>
          <span>Start Date</span>
          <strong>{formatDate(project.startDate)}</strong>
        </div>

        <div className="project-info-card">
          <div className="project-info-icon orange">
            <Clock3 size={20} />
          </div>
          <span>Due Date</span>
          <strong>{formatDate(project.dueDate)}</strong>
        </div>

        <div className="project-info-card">
          <div className="project-info-icon blue">
            <Users size={20} />
          </div>
          <span>Team Members</span>
          <strong>{members.length} Members</strong>
        </div>

        <div className="project-info-card">
          <div className="project-info-icon green">
            <Flag size={20} />
          </div>
          <span>Priority</span>
          <strong className="capitalize">
            {project.priority || "Not set"}
          </strong>
        </div>
      </div>

      <div className="project-details-bottom-grid">
        <section className="project-details-panel">
          <div className="project-panel-heading">
            <div>
              <h2>Project Owner</h2>
              <p>Person responsible for this project.</p>
            </div>
            <UserRound size={20} />
          </div>

          <div className="project-owner-profile">
            <div className="project-member-avatar">
              {owner.avatar ? (
                <img src={owner.avatar} alt={owner.name || "Project owner"} />
              ) : (
                (owner.name || "U").charAt(0).toUpperCase()
              )}
            </div>

            <div>
              <strong>{owner.name || "Unknown Owner"}</strong>
              <span>{owner.email || "No email available"}</span>
            </div>
          </div>
        </section>

        <section className="project-details-panel">
          <div className="project-panel-heading">
            <div>
              <h2>Team Members</h2>
              <p>People working on this project.</p>
            </div>

            <button
              type="button"
              className="primary-btn project-add-member-btn"
              onClick={() => setShowMemberModal(true)}
            >
              <Plus size={15} />
              Add Member
            </button>
          </div>

          {members.length === 0 ? (
            <p className="project-no-members">No team members added yet.</p>
          ) : (
            <div className="project-members-list">
              {members.map((member) => (
                <div className="project-member-row" key={member._id}>
                  <div className="project-member-avatar">
                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name || "Team member"}
                      />
                    ) : (
                      (member.name || "U").charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="project-member-details">
                    <strong>{member.name || "Unknown Member"}</strong>
                    <span>
                      <Mail size={12} />
                      {member.email || "No email available"}
                    </span>
                  </div>

                  {owner._id?.toString() === member._id?.toString() ? (
                    <span className="owner-label">Owner</span>
                  ) : (
                    <button
                      type="button"
                      className="project-remove-member-btn"
                      disabled={removingMemberId === member._id}
                      onClick={() => handleRemoveMember(member._id)}
                    >
                      {removingMemberId === member._id
                        ? "Removing..."
                        : "Remove"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="project-tasks-section">
        <div className="project-tasks-header">
          <div>
            <h2>Project Tasks</h2>
            <p>Manage and track work for this project.</p>
          </div>

          <div className="project-task-header-actions">
            <span className="task-count">{tasks.length} Tasks</span>

            <input
              type="text"
              className="project-task-search"
              placeholder="Search tasks..."
              value={taskSearch}
              onChange={(e) => setTaskSearch(e.target.value)}
            />

            <select
              className="project-task-filter"
              value={taskStatusFilter}
              onChange={(e) => setTaskStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="in-review">In Review</option>
              <option value="completed">Completed</option>
            </select>

            <select
              className="project-task-filter"
              value={taskSort}
              onChange={(e) => setTaskSort(e.target.value)}
              aria-label="Sort project tasks"
            >
              <option value="newest">Newest First</option>
              <option value="dueDate">Due Date</option>
              <option value="priority">Highest Priority</option>
            </select>

            <button
              type="button"
              className="primary-btn"
              onClick={() => setShowTaskModal(true)}
            >
              <Plus size={17} />
              Create Task
            </button>
          </div>
        </div>

        {/* PROJECT TASK STATISTICS */}
        <div className="project-task-statistics">
          <div className="project-task-stat-card">
            <span>Total Tasks</span>
            <strong>{taskStatistics.total}</strong>
          </div>

          <div className="project-task-stat-card">
            <span>To Do</span>
            <strong>{taskStatistics.todo}</strong>
          </div>

          <div className="project-task-stat-card">
            <span>In Progress</span>
            <strong>{taskStatistics.inProgress}</strong>
          </div>

          <div className="project-task-stat-card">
            <span>Completed</span>
            <strong>{taskStatistics.completed}</strong>
          </div>
        </div>

        <div className="project-task-progress">
          <div className="project-task-progress-header">
            <div>
              <h3>Project Completion</h3>
              <p>Overall task completion progress</p>
            </div>

            <strong>{taskCompletionPercentage}%</strong>
          </div>

          <div className="project-task-progress-track">
            <div
              className="project-task-progress-fill"
              style={{ width: `${taskCompletionPercentage}%` }}
            />
          </div>
        </div>

        {tasksLoading ? (
          <div className="project-tasks-message">Loading project tasks...</div>
        ) : tasksError ? (
          <div className="project-tasks-message error">{tasksError}</div>
        ) : tasks.length === 0 ? (
          <div className="project-tasks-empty">
            <h3>No tasks yet</h3>
            <p>Tasks created for this project will appear here.</p>
          </div>
        ) : filteredProjectTasks.length === 0 ? (
          <div className="project-tasks-empty">
            <h3>No matching tasks found</h3>
            <p>
              Try changing your search or selecting a different status filter.
            </p>

            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                setTaskSearch("");
                setTaskStatusFilter("all");
              }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="project-tasks-list">
            {sortedProjectTasks.map((task) => (
              <div className="project-task-row" key={task._id}>
                <div className="project-task-info">
                  <h3>{task.title}</h3>

                  <p>{task.description || "No description provided."}</p>

                  <div className="project-task-assignee">
                    {task.assignedTo ? (
                      <>
                        <div className="task-assignee-avatar">
                          {task.assignedTo.avatar ? (
                            <img
                              src={task.assignedTo.avatar}
                              alt={task.assignedTo.name}
                            />
                          ) : (
                            (task.assignedTo.name || "U")
                              .charAt(0)
                              .toUpperCase()
                          )}
                        </div>

                        <span>{task.assignedTo.name}</span>
                      </>
                    ) : (
                      <span>Unassigned</span>
                    )}
                  </div>
                </div>

                <div className="project-task-meta">
                  <select
                    className={`task-status-select status-${task.status}`}
                    value={task.status}
                    onChange={(e) =>
                      handleStatusChange(task._id, e.target.value)
                    }
                    aria-label={`Change status for ${task.title}`}
                  >
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="in-review">In Review</option>
                    <option value="completed">Completed</option>
                  </select>

                  <span className={`task-priority priority-${task.priority}`}>
                    <span className="task-priority-dot" />
                    {(task.priority || "Not set").toUpperCase()}
                  </span>

                  <div className="project-task-date-wrapper">
                    <span className="project-task-date">
                      {task.dueDate ? formatDate(task.dueDate) : "No due date"}
                    </span>

                    {isTaskOverdue(task) && (
                      <span className="task-overdue-badge">OVERDUE</span>
                    )}
                  </div>

                  <div className="project-task-actions">
                    <button
                      type="button"
                      title="Edit task"
                      onClick={() => {
                        setAssigneeSearch("");
                        setEditingTask({
                          ...task,
                          description: task.description || "",
                          dueDate: task.dueDate
                            ? task.dueDate.substring(0, 10)
                            : "",
                          labels: (task.labels || []).join(", "),
                        });
                      }}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      title="Delete task"
                      className="delete-task-action"
                      disabled={deletingTaskId === task._id}
                      onClick={() => handleDeleteTask(task._id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showTaskModal && (
        <div className="task-modal-overlay">
          <div className="task-modal">
            <div className="task-modal-header">
              <div>
                <h2>Create New Task</h2>
                <p>Add a task to {project.name}</p>
              </div>

              <button
                type="button"
                className="task-modal-close"
                onClick={() => setShowTaskModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateTask}>
              <div className="task-form-group">
                <label>Task Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Design Login Page"
                  value={taskForm.title}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      title: e.target.value,
                    })
                  }
                  required
                  minLength={2}
                  maxLength={150}
                />
              </div>

              <div className="task-form-group">
                <label>Description</label>
                <textarea
                  placeholder="Describe what needs to be completed..."
                  rows={4}
                  value={taskForm.description}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      description: e.target.value,
                    })
                  }
                />
              </div>

              <div className="task-form-two-columns">
                <div className="task-form-group">
                  <label>Status</label>
                  <select
                    value={taskForm.status}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="in-review">In Review</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div className="task-form-group">
                  <label>Priority</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        priority: e.target.value,
                      })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="task-form-group">
                <label>Search Assignee</label>

                <input
                  type="text"
                  placeholder="Search member by name or email..."
                  value={assigneeSearch}
                  onChange={(e) => setAssigneeSearch(e.target.value)}
                />

                <select
                  value={taskForm.assignedTo}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      assignedTo: e.target.value,
                    })
                  }
                >
                  <option value="">Unassigned</option>

                  {filteredAssigneeMembers.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name} ({member.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="task-form-group">
                <label>Due Date</label>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      dueDate: e.target.value,
                    })
                  }
                />
              </div>

              <div className="task-form-group">
                <label>Labels</label>
                <input
                  type="text"
                  placeholder="Frontend, Design, UI"
                  value={taskForm.labels}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      labels: e.target.value,
                    })
                  }
                />
                <small>Separate multiple labels using commas.</small>
              </div>

              <div className="task-modal-actions">
                <button
                  type="button"
                  className="task-cancel-btn"
                  onClick={() => setShowTaskModal(false)}
                  disabled={savingTask}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={savingTask}
                >
                  {savingTask ? "Creating..." : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showMemberModal && (
        <div className="task-modal-overlay">
          <div className="task-modal">
            <div className="task-modal-header">
              <div>
                <h2>Add Project Member</h2>
                <p>Search for a registered user by name or email.</p>
              </div>

              <button
                type="button"
                className="task-modal-close"
                onClick={() => {
                  setShowMemberModal(false);
                  setMemberSearch("");
                  setMemberResults([]);
                  setSelectedMember(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddMember}>
              <div className="task-form-group">
                <label>Search Member</label>

                <input
                  type="text"
                  placeholder="Enter name or email..."
                  value={memberSearch}
                  onChange={(e) => {
                    setMemberSearch(e.target.value);
                    setSelectedMember(null);
                  }}
                />

                <small>Enter at least two characters.</small>
              </div>

              {searchingMembers && (
                <p className="project-member-search-message">
                  Searching users...
                </p>
              )}

              {!searchingMembers &&
                memberSearch.trim().length >= 2 &&
                !selectedMember &&
                memberResults.length === 0 && (
                  <p className="project-member-search-message">
                    No available users found.
                  </p>
                )}

              {memberResults.length > 0 && !selectedMember && (
                <div className="project-member-search-results">
                  {memberResults.map((member) => (
                    <button
                      type="button"
                      key={member._id}
                      className="project-member-search-result"
                      onClick={() => setSelectedMember(member)}
                    >
                      <div className="project-member-avatar">
                        {member.avatar ? (
                          <img src={member.avatar} alt={member.name} />
                        ) : (
                          (member.name || "U").charAt(0).toUpperCase()
                        )}
                      </div>

                      <div>
                        <strong>{member.name}</strong>
                        <span>{member.email}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {selectedMember && (
                <div className="project-selected-member">
                  <div className="project-member-avatar">
                    {selectedMember.avatar ? (
                      <img
                        src={selectedMember.avatar}
                        alt={selectedMember.name}
                      />
                    ) : (
                      selectedMember.name.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div>
                    <strong>{selectedMember.name}</strong>
                    <span>{selectedMember.email}</span>
                  </div>

                  <button type="button" onClick={() => setSelectedMember(null)}>
                    <X size={16} />
                  </button>
                </div>
              )}

              <div className="task-modal-actions">
                <button
                  type="button"
                  className="task-cancel-btn"
                  disabled={savingMember}
                  onClick={() => {
                    setShowMemberModal(false);
                    setMemberSearch("");
                    setMemberResults([]);
                    setSelectedMember(null);
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={savingMember || !selectedMember}
                >
                  {savingMember ? "Adding..." : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editingTask && (
        <div className="task-modal-overlay">
          <div className="task-modal">
            <div className="task-modal-header">
              <div>
                <h2>Edit Task</h2>
                <p>Update your task information.</p>
              </div>

              <button
                type="button"
                className="task-modal-close"
                onClick={() => setEditingTask(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditTask}>
              <div className="task-form-group">
                <label>Task Title *</label>
                <input
                  type="text"
                  value={editingTask.title}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      title: e.target.value,
                    })
                  }
                  required
                  minLength={2}
                  maxLength={150}
                />
              </div>

              <div className="task-form-group">
                <label>Description</label>
                <textarea
                  rows={4}
                  value={editingTask.description}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      description: e.target.value,
                    })
                  }
                />
              </div>

              <div className="task-form-group">
                <label>Priority</label>
                <select
                  value={editingTask.priority}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      priority: e.target.value,
                    })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div className="task-form-group">
                <label>Search Assignee</label>

                <input
                  type="text"
                  placeholder="Search member by name or email..."
                  value={assigneeSearch}
                  onChange={(e) => setAssigneeSearch(e.target.value)}
                />

                {assigneeSearch.trim().length > 0 && (
                  <div className="project-member-search-results">
                    {filteredAssigneeMembers.length > 0 ? (
                      filteredAssigneeMembers.map((member) => (
                        <button
                          type="button"
                          key={member._id}
                          className="project-member-search-result"
                          onClick={() => {
                            setEditingTask((previous) => ({
                              ...previous,
                              assignedTo: member._id,
                            }));
                            setAssigneeSearch("");
                          }}
                        >
                          <div>
                            <strong>{member.name}</strong>
                            <span>{member.email}</span>
                          </div>
                        </button>
                      ))
                    ) : (
                      <p>No matching project members found.</p>
                    )}
                  </div>
                )}

                <div className="project-selected-member">
                  <span>
                    Assigned to:{" "}
                    {members.find(
                      (member) =>
                        member._id ===
                        (typeof editingTask.assignedTo === "object"
                          ? editingTask.assignedTo?._id
                          : editingTask.assignedTo),
                    )?.name || "Unassigned"}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask((previous) => ({
                        ...previous,
                        assignedTo: null,
                      }));
                      setAssigneeSearch("");
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="task-form-group">
                <label>Due Date</label>
                <input
                  type="date"
                  value={editingTask.dueDate}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      dueDate: e.target.value,
                    })
                  }
                />
              </div>

              <div className="task-form-group">
                <label>Labels</label>
                <input
                  type="text"
                  value={editingTask.labels}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      labels: e.target.value,
                    })
                  }
                  placeholder="Frontend, Design"
                />
              </div>

              <div className="task-modal-actions">
                <button
                  type="button"
                  className="task-cancel-btn"
                  onClick={() => setEditingTask(null)}
                  disabled={savingTask}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={savingTask}
                >
                  {savingTask ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="project-details-footer">
        <span>Created: {formatDate(project.createdAt)}</span>

        <span>Last updated: {formatDate(project.updatedAt)}</span>
      </div>
    </div>
  );
}
