import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  ClipboardList,
  Search,
  RefreshCw,
  AlertCircle,
  FolderKanban,
  CheckCircle2,
} from "lucide-react";
import toast from "react-hot-toast";

import { getMyTasks, updateTaskStatus } from "../../services/taskService";

const statuses = [
  { value: "all", label: "All Tasks" },
  { value: "todo", label: "To Do" },
  { value: "in-progress", label: "In Progress" },
  { value: "in-review", label: "In Review" },
  { value: "completed", label: "Completed" },
];

const priorities = [
  { value: "all", label: "All Priorities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const statusLabels = {
  todo: "To Do",
  "in-progress": "In Progress",
  "in-review": "In Review",
  completed: "Completed",
};

function formatDate(date) {
  if (!date) return "No due date";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [updatingTask, setUpdatingTask] = useState(null);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyTasks();

      setTasks(response.tasks || []);
    } catch (err) {
      console.error("My Tasks fetch error:", err);

      setError(err.response?.data?.message || "Unable to load your tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        task.title?.toLowerCase().includes(searchText) ||
        task.description?.toLowerCase().includes(searchText) ||
        task.project?.name?.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "all" || task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const handleStatusChange = async (taskId, newStatus) => {
    const previousTasks = tasks;

    setUpdatingTask(taskId);

    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task._id === taskId ? { ...task, status: newStatus } : task,
      ),
    );

    try {
      await updateTaskStatus(taskId, newStatus);
      toast.success("Task status updated!");
    } catch (err) {
      setTasks(previousTasks);

      toast.error(
        err.response?.data?.message || "Unable to update task status.",
      );
    } finally {
      setUpdatingTask(null);
    }
  };

  const completedCount = tasks.filter(
    (task) => task.status === "completed",
  ).length;

  const inProgressCount = tasks.filter(
    (task) => task.status === "in-progress",
  ).length;

  const overdueCount = tasks.filter(
    (task) =>
      task.dueDate &&
      new Date(task.dueDate) < new Date() &&
      task.status !== "completed",
  ).length;

  if (loading) {
    return (
      <div className="my-tasks-message">
        <div className="loading-spinner" />
        <p>Loading your tasks...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="my-tasks-message">
        <AlertCircle size={35} />
        <h2>Unable to load tasks</h2>
        <p>{error}</p>
        <button className="primary-btn" onClick={fetchTasks}>
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="my-tasks-page">
      <div className="my-tasks-header">
        <div>
          <span className="page-eyebrow">PERSONAL WORKSPACE</span>
          <h1>My Tasks</h1>
          <p>Manage your assignments and keep your work on track.</p>
        </div>

        <button className="my-tasks-refresh" onClick={fetchTasks}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="my-tasks-stats">
        <div className="my-tasks-stat-card">
          <div className="my-tasks-stat-icon">
            <ClipboardList size={20} />
          </div>
          <div>
            <span>Total Tasks</span>
            <h2>{tasks.length}</h2>
          </div>
        </div>

        <div className="my-tasks-stat-card">
          <div className="my-tasks-stat-icon progress">
            <RefreshCw size={20} />
          </div>
          <div>
            <span>In Progress</span>
            <h2>{inProgressCount}</h2>
          </div>
        </div>

        <div className="my-tasks-stat-card">
          <div className="my-tasks-stat-icon completed">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Completed</span>
            <h2>{completedCount}</h2>
          </div>
        </div>

        <div className="my-tasks-stat-card">
          <div className="my-tasks-stat-icon overdue">
            <CalendarDays size={20} />
          </div>
          <div>
            <span>Overdue</span>
            <h2>{overdueCount}</h2>
          </div>
        </div>
      </div>

      <div className="my-tasks-content">
        <div className="my-tasks-toolbar">
          <div className="my-tasks-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search tasks or projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {statuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            {priorities.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </select>
        </div>

        <div className="my-tasks-list-header">
          <h2>Your Assignments</h2>
          <span>{filteredTasks.length} tasks found</span>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="my-tasks-empty">
            <ClipboardList size={38} />
            <h3>No tasks found</h3>
            <p>
              Try changing your search or filters, or check back when tasks are
              assigned to you.
            </p>
          </div>
        ) : (
          <div className="my-tasks-list">
            {filteredTasks.map((task) => (
              <article className="my-task-card" key={task._id}>
                <div className="my-task-main">
                  <div className="my-task-title-row">
                    <h3>
                      <Link
                        to={`/tasks/${task._id}`}
                        className="my-task-title-link"
                      >
                        {task.title}
                      </Link>
                    </h3>

                    <span
                      className={`my-task-priority priority-${task.priority}`}
                    >
                      {task.priority || "No priority"}
                    </span>
                  </div>

                  <p className="my-task-description">
                    {task.description || "No description provided."}
                  </p>

                  <div className="my-task-meta">
                    <span>
                      <FolderKanban size={14} />
                      {task.project?.name || "No project"}
                    </span>

                    <span>
                      <CalendarDays size={14} />
                      {formatDate(task.dueDate)}
                    </span>
                  </div>
                </div>

                <div className="my-task-status">
                  <label>Status</label>

                  <select
                    value={task.status}
                    disabled={updatingTask === task._id}
                    onChange={(e) =>
                      handleStatusChange(task._id, e.target.value)
                    }
                  >
                    {statuses
                      .filter((status) => status.value !== "all")
                      .map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                  </select>
                  <Link
                    to={`/tasks/${task._id}`}
                    className="my-task-view-details"
                  >
                    View Details →
                  </Link>

                  <span
                    className={`my-task-status-label status-${task.status}`}
                  >
                    {statusLabels[task.status] || task.status}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
