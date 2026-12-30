import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  Flag,
  FolderKanban,
  UserRound,
  RefreshCw,
  AlertCircle,
  ClipboardList,
  Pencil,
  Trash2,
  Activity,
} from "lucide-react";
import { getTaskById } from "../../services/taskService";
import {
  getTaskComments,
  createTaskComment,
  updateComment,
  deleteComment,
} from "../../services/commentService";
import toast from "react-hot-toast";
import { updateTaskStatus } from "../../services/taskService";
import { getTaskActivities } from "../../services/activityService";

const formatDate = (date) => {
  if (!date) return "Not set";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const TaskDetails = () => {
  const { taskId } = useParams();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState("");
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [savingComment, setSavingComment] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");

  const fetchTask = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getTaskById(taskId);
      setTask(data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load task details.");
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  const fetchComments = useCallback(async () => {
    try {
      setCommentsLoading(true);
      setCommentsError("");

      const response = await getTaskComments(taskId);

      setComments(response.comments || []);
    } catch (err) {
      console.error("Comments fetch error:", err);

      setCommentsError(
        err.response?.data?.message || "Unable to load comments.",
      );
    } finally {
      setCommentsLoading(false);
    }
  }, [taskId]);

  const handleAddComment = async (e) => {
    e.preventDefault();

    const content = commentText.trim();

    if (!content) {
      toast.error("Please enter a comment.");
      return;
    }

    if (content.length > 2000) {
      toast.error("Comment cannot exceed 2000 characters.");
      return;
    }

    try {
      setSubmittingComment(true);

      await createTaskComment(taskId, { content });

      setCommentText("");

      toast.success("Comment added successfully!");

      await fetchComments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to add comment.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleStatusChange = async (newStatus) => {
    const previousStatus = task.status;

    setTask((current) => ({
      ...current,
      status: newStatus,
    }));

    try {
      setUpdatingStatus(true);

      await updateTaskStatus(taskId, newStatus);

      toast.success("Task status updated successfully!");
    } catch (err) {
      setTask((current) => ({
        ...current,
        status: previousStatus,
      }));

      toast.error(
        err.response?.data?.message || "Unable to update task status.",
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleEditComment = async (commentId) => {
    const content = editingCommentText.trim();

    if (!content) {
      toast.error("Comment cannot be empty.");
      return;
    }

    if (content.length > 2000) {
      toast.error("Comment cannot exceed 2000 characters.");
      return;
    }

    try {
      setSavingComment(true);

      await updateComment(commentId, { content });

      setEditingCommentId(null);
      setEditingCommentText("");

      toast.success("Comment updated successfully!");

      await fetchComments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update comment.");
    } finally {
      setSavingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?",
    );

    if (!confirmed) return;

    try {
      setDeletingCommentId(commentId);

      await deleteComment(commentId);

      setComments((currentComments) =>
        currentComments.filter((comment) => comment._id !== commentId),
      );

      toast.success("Comment deleted successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to delete comment.");
    } finally {
      setDeletingCommentId(null);
    }
  };

  const fetchActivities = useCallback(async () => {
    try {
      setActivitiesLoading(true);
      setActivitiesError("");

      const response = await getTaskActivities(taskId);

      setActivities(response.activities || []);
    } catch (err) {
      console.error("Activity fetch error:", err);

      setActivitiesError(
        err.response?.data?.message || "Unable to load activity history.",
      );
    } finally {
      setActivitiesLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    fetchTask();
    fetchComments();
    fetchActivities();
  }, [fetchTask, fetchComments, fetchActivities]);

  if (loading) {
    return (
      <div className="task-details-message">
        <RefreshCw className="task-details-spinner" size={24} />
        <p>Loading task details...</p>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="task-details-message">
        <AlertCircle size={30} />
        <h3>Task not found</h3>
        <p>{error || "This task could not be found."}</p>
        <button onClick={fetchTask} className="task-details-retry">
          Try Again
        </button>
        <Link to="/tasks" className="task-details-back-link">
          Back to My Tasks
        </Link>
      </div>
    );
  }

  const statusLabels = {
    todo: "To Do",
    "in-progress": "In Progress",
    "in-review": "In Review",
    completed: "Completed",
  };

  return (
    <div className="task-details-page">
      <div className="task-details-header">
        <Link to="/tasks" className="task-details-back">
          <ArrowLeft size={18} />
          Back to My Tasks
        </Link>

        <span className="task-details-id">Task ID: {task._id}</span>
      </div>

      <div className="task-details-card">
        <div className="task-details-title-section">
          <div className="task-details-icon">
            <ClipboardList size={25} />
          </div>

          <div>
            <span className="task-details-eyebrow">TASK DETAILS</span>
            <h1>{task.title}</h1>
            <p>{task.description || "No description provided."}</p>
          </div>
        </div>

        <div className="task-details-divider" />

        <div className="task-details-grid">
          <div className="task-details-item">
            <span className="task-details-label">
              <Flag size={16} /> Priority
            </span>
            <strong
              className={`task-detail-priority ${task.priority || "medium"}`}
            >
              {task.priority || "Not set"}
            </strong>
          </div>

          <div className="task-details-item">
            <span className="task-details-label">
              <ClipboardList size={16} /> Status
            </span>

            <select
              className="task-details-status-select"
              value={task.status}
              disabled={updatingStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="in-review">In Review</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="task-details-item">
            <span className="task-details-label">
              <UserRound size={16} /> Assigned To
            </span>
            <strong>{task.assignedTo?.name || "Unassigned"}</strong>
          </div>

          <div className="task-details-item">
            <span className="task-details-label">
              <FolderKanban size={16} /> Project
            </span>
            <strong>{task.project?.name || "No project"}</strong>
          </div>

          <div className="task-details-item">
            <span className="task-details-label">
              <CalendarDays size={16} /> Due Date
            </span>
            <strong>{formatDate(task.dueDate)}</strong>
          </div>

          <div className="task-details-item">
            <span className="task-details-label">
              <Clock3 size={16} /> Created At
            </span>
            <strong>{formatDate(task.createdAt)}</strong>
          </div>
        </div>

        {task.labels?.length > 0 && (
          <>
            <div className="task-details-divider" />
            <div className="task-details-labels-section">
              <h3>Labels</h3>
              <div className="task-details-labels">
                {task.labels.map((label, index) => (
                  <span key={`${label}-${index}`}>{label}</span>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
      <div className="task-comments-card">
        <div className="task-comments-header">
          <div>
            <h2>Task Discussion</h2>
            <p>Collaborate and discuss updates with your team.</p>
          </div>

          <span className="task-comments-count">
            {comments.length} Comments
          </span>
        </div>

        <div className="task-comments-divider" />

        <form className="task-comment-form" onSubmit={handleAddComment}>
          <label htmlFor="task-comment-input">Write a comment</label>

          <textarea
            id="task-comment-input"
            placeholder="Share an update or discuss this task..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            maxLength={2000}
            rows={4}
          />

          <div className="task-comment-form-footer">
            <span>{commentText.length}/2000 characters</span>

            <button
              type="submit"
              disabled={submittingComment || !commentText.trim()}
            >
              {submittingComment ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </form>

        <div className="task-comments-divider" />

        {commentsLoading ? (
          <p className="task-comments-message">Loading comments...</p>
        ) : commentsError ? (
          <div className="task-comments-message">
            <p>{commentsError}</p>
            <button onClick={fetchComments}>Try Again</button>
          </div>
        ) : comments.length === 0 ? (
          <div className="task-comments-empty">
            <div className="task-comments-empty-icon">
              <ClipboardList size={25} />
            </div>
            <h3>No comments yet</h3>
            <p>Start a discussion about this task with your team.</p>
          </div>
        ) : (
          <div className="task-comments-list">
            {comments.map((comment) => (
              <div className="task-comment-item" key={comment._id}>
                <div className="task-comment-avatar">
                  {(comment.author?.name || "U").charAt(0).toUpperCase()}
                </div>

                <div className="task-comment-content">
                  <div className="task-comment-meta">
                    <strong>{comment.author?.name || "Unknown User"}</strong>

                    <span>{formatDate(comment.createdAt)}</span>
                  </div>

                  {editingCommentId === comment._id ? (
                    <div className="task-comment-edit-form">
                      <textarea
                        value={editingCommentText}
                        onChange={(e) => setEditingCommentText(e.target.value)}
                        maxLength={2000}
                        rows={3}
                      />

                      <div className="task-comment-edit-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommentId(null);
                            setEditingCommentText("");
                          }}
                          disabled={savingComment}
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEditComment(comment._id)}
                          disabled={savingComment || !editingCommentText.trim()}
                        >
                          {savingComment ? "Saving..." : "Save Changes"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p>{comment.content}</p>

                      <div className="task-comment-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommentId(comment._id);
                            setEditingCommentText(comment.content || "");
                          }}
                          title="Edit comment"
                        >
                          <Pencil size={13} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteComment(comment._id)}
                          disabled={deletingCommentId === comment._id}
                          title="Delete comment"
                        >
                          <Trash2 size={13} />
                          {deletingCommentId === comment._id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="task-activity-card">
        <div className="task-activity-header">
          <div className="task-activity-heading">
            <div className="task-activity-icon">
              <Activity size={20} />
            </div>

            <div>
              <h2>Activity Timeline</h2>
              <p>Track everything happening with this task.</p>
            </div>
          </div>

          <span className="task-activity-count">
            {activities.length} Activities
          </span>
        </div>

        <div className="task-comments-divider" />

        {activitiesLoading ? (
          <p className="task-comments-message">Loading activity history...</p>
        ) : activitiesError ? (
          <div className="task-comments-message">
            <p>{activitiesError}</p>

            <button onClick={fetchActivities}>Try Again</button>
          </div>
        ) : activities.length === 0 ? (
          <div className="task-comments-empty">
            <div className="task-comments-empty-icon">
              <Activity size={25} />
            </div>

            <h3>No activity yet</h3>
            <p>Task updates and actions will appear here.</p>
          </div>
        ) : (
          <div className="task-activity-list">
            {activities.map((item) => (
              <div className="task-activity-item" key={item._id}>
                <div className="task-activity-timeline">
                  <div className="task-activity-dot">
                    <Activity size={14} />
                  </div>
                </div>

                <div className="task-activity-content">
                  <div className="task-activity-meta">
                    <strong>{item.actor?.name || "Unknown User"}</strong>

                    <span>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                        : ""}
                    </span>
                  </div>

                  <p className="task-activity-description">
                    {item.description || item.action}
                  </p>

                  <span className="task-activity-type">
                    {(item.action || "activity").replaceAll("_", " ")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskDetails;
