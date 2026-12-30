import { useEffect, useMemo, useState } from "react";
import {
  FolderKanban,
  Plus,
  Search,
  CalendarDays,
  Users,
  ArrowUpRight,
  RefreshCw,
  X,
  Pencil,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Link, useSearchParams } from "react-router-dom";

import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from "../../services/projectService";

const initialForm = {
  name: "",
  description: "",
  status: "planning",
  priority: "medium",
  startDate: "",
  dueDate: "",
  color: "#6366f1",
};

const statusOptions = ["all", "planning", "active", "on-hold", "completed"];

function formatDate(date) {
  if (!date) return "Not set";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingProject, setEditingProject] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Projects loading error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load projects. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        project.name?.toLowerCase().includes(search.toLowerCase()) ||
        project.description?.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        activeStatus === "all" || project.status === activeStatus;

      return matchesSearch && matchesStatus;
    });
  }, [projects, search, activeStatus]);

  const statusCounts = useMemo(
    () => ({
      all: projects.length,
      planning: projects.filter((p) => p.status === "planning").length,
      active: projects.filter((p) => p.status === "active").length,
      "on-hold": projects.filter((p) => p.status === "on-hold").length,
      completed: projects.filter((p) => p.status === "completed").length,
    }),
    [projects],
  );

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get("action") === "create") {
      openCreateModal();

      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openEditModal = (project) => {
    setEditingProject(project);

    setForm({
      name: project.name || "",
      description: project.description || "",
      status: project.status || "planning",
      priority: project.priority || "medium",
      startDate: project.startDate ? project.startDate.slice(0, 10) : "",
      dueDate: project.dueDate ? project.dueDate.slice(0, 10) : "",
      color: project.color || "#6366f1",
    });

    setModalOpen(true);
  };

  const handleSaveProject = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error("Please enter a project name.");
      return;
    }

    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      toast.error("Due date cannot be earlier than start date.");
      return;
    }

    try {
      setSaving(true);

      const projectData = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
      };

      if (editingProject) {
        const updatedProject = await updateProject(
          editingProject._id,
          projectData,
        );

        setProjects((previous) =>
          previous.map((project) =>
            project._id === updatedProject._id ? updatedProject : project,
          ),
        );

        toast.success("Project updated successfully!");
      } else {
        const newProject = await createProject(projectData);

        setProjects((previous) => [newProject, ...previous]);

        toast.success("Project created successfully!");
      }

      setForm(initialForm);
      setEditingProject(null);
      setModalOpen(false);
      setActiveStatus("all");
      setSearch("");
    } catch (err) {
      console.error("Save project error:", err);

      toast.error(
        err.response?.data?.message ||
          "Unable to save project. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(project._id);

      await deleteProject(project._id);

      setProjects((previous) =>
        previous.filter((item) => item._id !== project._id),
      );

      toast.success("Project deleted successfully!");
    } catch (err) {
      console.error("Delete project error:", err);

      toast.error(err.response?.data?.message || "Unable to delete project.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="projects-page">
      <div className="projects-heading">
        <div>
          <div className="page-eyebrow">WORKSPACE</div>
          <h1>Projects</h1>
          <p>Manage your projects and keep your team moving forward.</p>
        </div>

        <button className="primary-btn" onClick={openCreateModal}>
          <Plus size={18} />
          New Project
        </button>
      </div>

      <div className="projects-overview">
        <div className="project-overview-icon">
          <FolderKanban size={23} />
        </div>

        <div>
          <span>Total Projects</span>
          <h2>{projects.length}</h2>
        </div>

        <div className="overview-divider" />

        <div>
          <span>Active Projects</span>
          <h2>{statusCounts.active}</h2>
        </div>

        <div className="overview-divider" />

        <div>
          <span>Completed Projects</span>
          <h2>{statusCounts.completed}</h2>
        </div>
      </div>

      <div className="projects-toolbar">
        <div className="projects-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          className="refresh-btn"
          onClick={fetchProjects}
          title="Refresh projects"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="project-filters">
        {statusOptions.map((status) => (
          <button
            key={status}
            className={
              activeStatus === status ? "filter-tab active" : "filter-tab"
            }
            onClick={() => setActiveStatus(status)}
          >
            {status === "all"
              ? "All Projects"
              : status
                  .replace("-", " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())}

            <span>{statusCounts[status]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="projects-message">
          <div className="loading-spinner" />
          <p>Loading your projects...</p>
        </div>
      ) : error ? (
        <div className="projects-message error-message">
          <p>{error}</p>
          <button className="primary-btn" onClick={fetchProjects}>
            Try Again
          </button>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="projects-empty">
          <div className="empty-icon">
            <FolderKanban size={30} />
          </div>

          <h3>
            {projects.length === 0 ? "No projects yet" : "No matching projects"}
          </h3>

          <p>
            {projects.length === 0
              ? "Your projects will appear here once you create one."
              : "Try changing your search or status filter."}
          </p>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <article className="project-card" key={project._id}>
              <div
                className="project-card-accent"
                style={{
                  backgroundColor: project.color || "#6366f1",
                }}
              />

              <div className="project-card-content">
                <div className="project-card-top">
                  <div
                    className="project-folder-icon"
                    style={{
                      color: project.color || "#6366f1",
                      backgroundColor: `${project.color || "#6366f1"}18`,
                    }}
                  >
                    <FolderKanban size={21} />
                  </div>

                  <span className={`project-status status-${project.status}`}>
                    {project.status?.replace("-", " ") || "Unknown"}
                  </span>
                </div>

                <h3>{project.name}</h3>

                <p className="project-description">
                  {project.description || "No description provided."}
                </p>

                <div className="project-priority">
                  <span>Priority</span>
                  <strong className={`priority-${project.priority}`}>
                    {project.priority || "Not set"}
                  </strong>
                </div>

                <div className="project-card-divider" />

                <div className="project-meta">
                  <span>
                    <CalendarDays size={15} />
                    Due: {formatDate(project.dueDate)}
                  </span>

                  <span>
                    <Users size={15} />
                    {project.members?.length || 0} members
                  </span>
                </div>

                <div className="project-card-footer">
                  <span>Started {formatDate(project.startDate)}</span>

                  <div className="project-card-actions">
                    <button
                      type="button"
                      className="project-action-btn edit-project-btn"
                      title="Edit project"
                      onClick={() => openEditModal(project)}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      className="project-action-btn delete-project-btn"
                      title="Delete project"
                      disabled={deletingId === project._id}
                      onClick={() => handleDeleteProject(project)}
                    >
                      <Trash2 size={15} />
                    </button>

                    <Link
                      to={`/projects/${project._id}`}
                      className="project-open-btn"
                      title="View project details"
                    >
                      <ArrowUpRight size={18} />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="project-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className="project-modal">
            <div className="project-modal-header">
              <div>
                <div className="page-eyebrow">NEW WORKSPACE</div>
                <h2>
                  {editingProject ? "Edit Project" : "Create New Project"}
                </h2>
                <p>Set up a project and start organizing your work.</p>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProject}>
              <div className="project-form-group">
                <label htmlFor="project-name">Project Name *</label>

                <input
                  id="project-name"
                  name="name"
                  type="text"
                  placeholder="e.g. Website Redesign"
                  value={form.name}
                  onChange={handleFormChange}
                  required
                  maxLength={100}
                />
              </div>

              <div className="project-form-group">
                <label htmlFor="project-description">Description</label>

                <textarea
                  id="project-description"
                  name="description"
                  placeholder="What is this project about?"
                  value={form.description}
                  onChange={handleFormChange}
                  rows={3}
                />
              </div>

              <div className="project-form-row">
                <div className="project-form-group">
                  <label htmlFor="project-status">Status</label>

                  <select
                    id="project-status"
                    name="status"
                    value={form.status}
                    onChange={handleFormChange}
                  >
                    <option value="planning">Planning</option>
                    <option value="active">Active</option>
                    <option value="on-hold">On Hold</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div className="project-form-group">
                  <label htmlFor="project-priority">Priority</label>

                  <select
                    id="project-priority"
                    name="priority"
                    value={form.priority}
                    onChange={handleFormChange}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="project-form-row">
                <div className="project-form-group">
                  <label htmlFor="project-start-date">Start Date</label>

                  <input
                    id="project-start-date"
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleFormChange}
                  />
                </div>

                <div className="project-form-group">
                  <label htmlFor="project-due-date">Due Date</label>

                  <input
                    id="project-due-date"
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    min={form.startDate || undefined}
                    onChange={handleFormChange}
                  />
                </div>
              </div>

              <div className="project-form-group">
                <label htmlFor="project-color">Project Color</label>

                <div className="project-color-picker">
                  <input
                    id="project-color"
                    type="color"
                    name="color"
                    value={form.color}
                    onChange={handleFormChange}
                  />

                  <span>{form.color.toUpperCase()}</span>
                </div>
              </div>

              <div className="project-modal-actions">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn" disabled={saving}>
                  {saving ? (
                    editingProject ? (
                      "Saving..."
                    ) : (
                      "Creating..."
                    )
                  ) : (
                    <>
                      {editingProject ? (
                        <Pencil size={17} />
                      ) : (
                        <Plus size={17} />
                      )}

                      {editingProject ? "Save Changes" : "Create Project"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
