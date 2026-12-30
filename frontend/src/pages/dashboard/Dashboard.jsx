import { useCallback, useEffect, useState } from "react";
import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Activity,
  CalendarDays,
  ClipboardList,
  KanbanSquare,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "../../context/AuthContext";
import { getDashboardSummary } from "../../services/dashboardService";
import { getProjects } from "../../services/projectService";
import { getProjectTasks } from "../../services/taskService";
import DashboardCharts from "./DashboardCharts";

const formatDate = (date) => {
  if (!date) return "No due date";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const Dashboard = () => {
  const { user } = useAuth();

  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

  const [summary, setSummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [upcomingTasks, setUpcomingTasks] = useState([]);
  const [overdueTasks, setOverdueTasks] = useState([]);

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [dashboardData, projectData] = await Promise.all([
        getDashboardSummary(),
        getProjects(),
      ]);

      setSummary(dashboardData);

      // Calculate individual project completion using actual tasks.
      const projectResults = await Promise.allSettled(
        (projectData || []).map(async (project) => {
          const taskResponse = await getProjectTasks(project._id);

          const tasks = taskResponse.tasks || [];

          const completed = tasks.filter(
            (task) => task.status === "completed",
          ).length;

          const progress =
            tasks.length === 0
              ? 0
              : Math.round((completed / tasks.length) * 100);

          return {
            ...project,
            progress,
            totalTasks: tasks.length,
            completedTasks: completed,
            tasks,
          };
        }),
      );

      const calculatedProjects = projectResults
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

      setProjects(calculatedProjects);

      const allTasks = projectResults
        .filter((result) => result.status === "fulfilled")
        .flatMap((result) =>
          result.value.tasks.map((task) => ({
            ...task,
            projectName: result.value.name,
          })),
        );

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const upcoming = allTasks
        .filter(
          (task) =>
            task.dueDate &&
            task.status !== "completed" &&
            new Date(task.dueDate) >= today,
        )
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .slice(0, 5);

      setUpcomingTasks(upcoming);

      const overdue = allTasks
        .filter(
          (task) =>
            task.dueDate &&
            task.status !== "completed" &&
            new Date(task.dueDate) < today,
        )
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .slice(0, 5);

      setOverdueTasks(overdue);

      if (projectResults.some((result) => result.status === "rejected")) {
        toast.error("Some project progress could not be loaded.");
      }
    } catch (error) {
      console.error("Dashboard fetch error:", error);

      toast.error(
        error.response?.data?.message ||
          "Unable to load dashboard information.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const stats = [
    {
      title: "Total Projects",
      value: summary?.summary?.totalProjects ?? 0,
      change: "Your accessible projects",
      icon: FolderKanban,
      color: "purple",
    },
    {
      title: "Completed Tasks",
      value: summary?.summary?.completedTasks ?? 0,
      change: "Successfully completed",
      icon: CheckCircle2,
      color: "green",
    },
    {
      title: "Pending Tasks",
      value: summary?.summary?.pendingTasks ?? 0,
      change: "Across all projects",
      icon: Clock3,
      color: "orange",
    },
    {
      title: "Overdue Tasks",
      value: summary?.summary?.overdueTasks ?? 0,
      change: "Needs attention",
      icon: AlertCircle,
      color: "red",
    },
  ];

  const recentActivities = summary?.recentActivities || [];

  const completionRate = summary?.summary?.completionRate ?? 0;

  const tasksByStatus = summary?.tasksByStatus || {
    todo: 0,
    "in-progress": 0,
    "in-review": 0,
    completed: 0,
  };

  const totalTasks = summary?.summary?.totalTasks ?? 0;

  const formatActivityDate = (date) => {
    if (!date) return "Unknown date";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <RefreshCw size={22} className="spin" />
        <span>Loading your dashboard...</span>
      </div>
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Good morning, {firstName}</h1>
          <p>Here's what's happening with your workspace today.</p>
        </div>

        <div className="dashboard-header-actions">
          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? "spin" : ""} />
            Refresh
          </button>

          <Link to="/projects" className="primary-button">
            <Plus size={17} />
            New Project
          </Link>
        </div>
      </div>

      {/* Dashboard Statistics */}

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="stat-card card" key={stat.title}>
              <div className="stat-top">
                <span className={`stat-icon ${stat.color}`}>
                  <Icon size={20} />
                </span>
              </div>

              <p className="stat-title">{stat.title}</p>

              <h2>{stat.value}</h2>

              <span className="stat-change">{stat.change}</span>
            </article>
          );
        })}
      </section>

      {/* Quick Actions */}

      <section className="dashboard-quick-actions">
        <div className="dashboard-quick-actions-heading">
          <h2>Quick Actions</h2>
          <p>Get things done faster.</p>
        </div>

        <div className="dashboard-quick-actions-grid">
          <Link to="/projects?action=create" className="quick-action-card">
            <span className="quick-action-icon purple">
              <Plus size={21} />
            </span>

            <div>
              <h3>Create Project</h3>
              <p>Start a new project</p>
            </div>

            <ArrowUpRight size={17} />
          </Link>

          <Link to="/projects" className="quick-action-card">
            <span className="quick-action-icon blue">
              <ClipboardList size={21} />
            </span>

            <div>
              <h3>Create Task</h3>
              <p>Choose a project and add a task</p>
            </div>

            <ArrowUpRight size={17} />
          </Link>

          <Link to="/kanban" className="quick-action-card">
            <span className="quick-action-icon green">
              <KanbanSquare size={21} />
            </span>

            <div>
              <h3>Kanban Board</h3>
              <p>Manage your task workflow</p>
            </div>

            <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>

      {/* Projects Overview */}

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>Projects Overview</h2>
            <p>Track the progress of your team's projects.</p>
          </div>

          <Link to="/projects" className="text-button">
            View all projects <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="project-list card">
          {projects.length === 0 ? (
            <div className="dashboard-empty">
              No projects available. Create your first project!
            </div>
          ) : (
            projects.slice(0, 5).map((project) => (
              <Link
                to={`/projects/${project._id}`}
                className="project-row dashboard-project-row"
                key={project._id}
              >
                <div className="project-info">
                  <div className="project-symbol purple">
                    <FolderKanban size={20} />
                  </div>

                  <div className="dashboard-project-details">
                    <h3>{project.name}</h3>

                    <div className="dashboard-project-meta">
                      <span>
                        <ClipboardList size={12} />
                        {project.totalTasks} tasks
                      </span>

                      <span>
                        <Users size={12} />
                        {project.members?.length || 0} members
                      </span>
                    </div>
                  </div>
                </div>

                <div className="project-progress">
                  <div className="progress-label">
                    <span>
                      {project.completedTasks} of {project.totalTasks} completed
                    </span>

                    <strong>{project.progress}%</strong>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill purple"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                <div className="dashboard-project-status">
                  <span
                    className={`project-status-badge ${project.status || "planning"}`}
                  >
                    {(project.status || "planning").replace("-", " ")}
                  </span>

                  <div className="project-due">
                    <span>Due date</span>
                    <strong>{formatDate(project.dueDate)}</strong>
                  </div>
                </div>

                <ArrowUpRight size={18} className="dashboard-project-arrow" />
              </Link>
            ))
          )}
        </div>
      </section>

      <DashboardCharts
        tasksByStatus={summary?.tasksByStatus}
        tasksByPriority={summary?.tasksByPriority}
      />

      {/* Upcoming Deadlines */}

      <section className="dashboard-section upcoming-deadlines-section">
        <div className="section-heading">
          <div>
            <h2>Upcoming Deadlines</h2>
            <p>Keep track of tasks that need your attention.</p>
          </div>

          <Link to="/tasks" className="text-button">
            View all tasks <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="upcoming-deadlines-list card">
          {upcomingTasks.length === 0 ? (
            <div className="dashboard-empty">
              <CalendarDays size={24} />
              <p>No upcoming deadlines. You're all caught up!</p>
            </div>
          ) : (
            upcomingTasks.map((task) => {
              const daysLeft = Math.ceil(
                (new Date(task.dueDate).setHours(0, 0, 0, 0) -
                  new Date().setHours(0, 0, 0, 0)) /
                  (1000 * 60 * 60 * 24),
              );

              return (
                <Link
                  to={`/tasks/${task._id}`}
                  className="upcoming-deadline-item"
                  key={task._id}
                >
                  <div className="upcoming-deadline-icon">
                    <CalendarDays size={19} />
                  </div>

                  <div className="upcoming-deadline-info">
                    <h4>{task.title}</h4>
                    <p>{task.projectName}</p>
                  </div>

                  <div className="upcoming-deadline-date">
                    <strong>{formatDate(task.dueDate)}</strong>

                    <span className={daysLeft <= 2 ? "deadline-urgent" : ""}>
                      {daysLeft === 0
                        ? "Due today"
                        : daysLeft === 1
                          ? "Due tomorrow"
                          : `Due in ${daysLeft} days`}
                    </span>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* Overdue Tasks */}

      <section className="dashboard-section overdue-tasks-section">
        <div className="section-heading">
          <div>
            <h2>Overdue Tasks</h2>
            <p>Tasks that have passed their due dates and need attention.</p>
          </div>

          <Link to="/tasks" className="text-button">
            View all tasks <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="overdue-tasks-list card">
          {overdueTasks.length === 0 ? (
            <div className="dashboard-empty">
              <CheckCircle2 size={24} />
              <p>Great work! You have no overdue tasks.</p>
            </div>
          ) : (
            overdueTasks.map((task) => (
              <Link
                to={`/tasks/${task._id}`}
                className="overdue-task-item"
                key={task._id}
              >
                <div className="overdue-task-icon">
                  <AlertCircle size={19} />
                </div>

                <div className="overdue-task-info">
                  <h4>{task.title}</h4>
                  <p>{task.projectName}</p>
                </div>

                <div className="overdue-task-date">
                  <strong>{formatDate(task.dueDate)}</strong>
                  <span>Overdue</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Productivity and Activity */}

      <section className="dashboard-bottom-grid">
        <article className="card productivity-card">
          <div className="section-heading">
            <div>
              <h2>Task Completion</h2>
              <p>Your overall productivity</p>
            </div>

            <span className="completion-badge">Overall</span>
          </div>

          <div className="completion-content">
            <div
              className="completion-ring"
              style={{
                background: `conic-gradient(#6366f1 ${completionRate}%, #e9edf5 ${completionRate}% 100%)`,
              }}
            >
              <div className="completion-ring-inner">
                <strong>{completionRate}%</strong>
                <span>Completed</span>
              </div>
            </div>

            <div className="completion-legend">
              <div>
                <span className="legend-dot purple-dot" />
                Completed
                <strong>{tasksByStatus.completed}</strong>
              </div>

              <div>
                <span className="legend-dot orange-dot" />
                In Progress
                <strong>{tasksByStatus["in-progress"]}</strong>
              </div>

              <div>
                <span className="legend-dot grey-dot" />
                To Do
                <strong>{tasksByStatus.todo}</strong>
              </div>

              <div>
                <span className="legend-dot orange-dot" />
                In Review
                <strong>{tasksByStatus["in-review"]}</strong>
              </div>

              <div className="dashboard-total-tasks">
                Total Tasks
                <strong>{totalTasks}</strong>
              </div>
            </div>
          </div>
        </article>

        <article className="card activity-card">
          <div className="section-heading">
            <div>
              <h2>Recent Activity</h2>
              <p>Latest workspace updates</p>
            </div>

            <Link to="/activity" className="text-button">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="dashboard-empty">
              <Activity size={22} />
              <p>No recent activity yet.</p>
            </div>
          ) : (
            recentActivities.slice(0, 5).map((item) => (
              <div className="activity-item" key={item._id}>
                <span className="activity-avatar purple">
                  {(item.actor?.name || "U")
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")
                    .toUpperCase()}
                </span>

                <div>
                  <p>
                    <strong>{item.actor?.name || "A team member"}</strong>{" "}
                    {item.description || item.action || "performed an action"}
                  </p>

                  <span>
                    {item.project?.name || "Project"} ·{" "}
                    {formatActivityDate(item.createdAt)}
                  </span>
                </div>
              </div>
            ))
          )}
        </article>
      </section>
    </>
  );
};

export default Dashboard;
