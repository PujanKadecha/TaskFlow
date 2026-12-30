import { useCallback, useEffect, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  closestCorners,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  CalendarDays,
  CirclePlus,
  ClipboardList,
  RefreshCw,
  GripVertical,
} from "lucide-react";
import toast from "react-hot-toast";

import { getTasks, updateTaskStatus } from "../../services/taskService";

const columns = [
  { id: "todo", title: "To Do", color: "#64748b" },
  { id: "in-progress", title: "In Progress", color: "#3b82f6" },
  { id: "in-review", title: "In Review", color: "#f59e0b" },
  { id: "completed", title: "Completed", color: "#22c55e" },
];

function formatDate(date) {
  if (!date) return "No due date";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function TaskCard({ task, isOverlay = false }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task._id,
      data: { task },
      disabled: isOverlay,
    });

  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };
  const assigneeName = task.assignedTo?.name || "Unassigned";

  const assigneeInitials = assigneeName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`kanban-task-card ${isOverlay ? "drag-overlay-card" : ""}`}
    >
      <div className="kanban-card-top">
        <span className={`kanban-priority priority-${task.priority}`}>
          {task.priority || "No priority"}
        </span>

        <button
          type="button"
          className="kanban-drag-handle"
          aria-label={`Drag ${task.title}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} />
        </button>
      </div>

      <h3>{task.title}</h3>

      <p className="kanban-task-description">
        {task.description || "No description provided."}
      </p>

      <div className="kanban-card-footer">
        <div className="kanban-assignee-info">
          <span className="kanban-avatar">{assigneeInitials}</span>

          <span className="kanban-assignee-name">{assigneeName}</span>
        </div>

        <span className="kanban-due-date">
          <CalendarDays size={13} />
          {formatDate(task.dueDate)}
        </span>
      </div>
    </article>
  );
}

function KanbanColumn({ column, tasks }) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  return (
    <section
      ref={setNodeRef}
      className={`kanban-column ${isOver ? "kanban-column-over" : ""}`}
    >
      <div className="kanban-column-header">
        <div className="kanban-column-title">
          <span
            className="kanban-column-dot"
            style={{ backgroundColor: column.color }}
          />
          <h2>{column.title}</h2>
          <span className="kanban-column-count">{tasks.length}</span>
        </div>
      </div>

      <div className="kanban-column-content">
        {tasks.length === 0 ? (
          <div className="kanban-empty-column">Drop a task here</div>
        ) : (
          tasks.map((task) => <TaskCard key={task._id} task={task} />)
        )}
      </div>
    </section>
  );
}

export default function KanbanBoard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTask, setActiveTask] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
  );

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getTasks();
      setTasks(response.tasks || []);
    } catch (err) {
      console.error("Kanban tasks error:", err);

      setError(err.response?.data?.message || "Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleDragStart = (event) => {
    const task = tasks.find((item) => item._id === event.active.id);

    setActiveTask(task || null);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;

    setActiveTask(null);

    if (!over) return;

    const task = tasks.find((item) => item._id === active.id);

    if (!task) return;

    const newStatus = String(over.id);

    const validStatus = columns.some((column) => column.id === newStatus);

    if (!validStatus || task.status === newStatus) {
      return;
    }

    const previousTasks = tasks;

    setTasks((currentTasks) =>
      currentTasks.map((item) =>
        item._id === task._id ? { ...item, status: newStatus } : item,
      ),
    );

    try {
      await updateTaskStatus(task._id, newStatus);
      toast.success("Task status updated!");
    } catch (err) {
      console.error("Kanban status update error:", err);

      setTasks(previousTasks);

      toast.error(
        err.response?.data?.message || "Could not update task status.",
      );
    }
  };

  const handleDragCancel = () => {
    setActiveTask(null);
  };

  if (loading) {
    return (
      <div className="kanban-message">
        <div className="loading-spinner" />
        <p>Loading your Kanban board...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="kanban-message">
        <ClipboardList size={35} />
        <h2>Unable to load board</h2>
        <p>{error}</p>

        <button type="button" className="primary-btn" onClick={fetchTasks}>
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="kanban-page">
      <div className="kanban-page-header">
        <div>
          <span className="page-eyebrow">WORKSPACE MANAGEMENT</span>

          <h1>Kanban Board</h1>

          <p>Organize your work and track task progress.</p>
        </div>

        <div className="kanban-header-stats">
          <div>
            <strong>{tasks.length}</strong>
            <span>Total Tasks</span>
          </div>

          <button
            type="button"
            className="kanban-refresh-btn"
            onClick={fetchTasks}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      <div className="kanban-board-summary">
        {columns.map((column) => (
          <div className="kanban-summary-item" key={column.id}>
            <span
              className="kanban-column-dot"
              style={{ backgroundColor: column.color }}
            />

            <span>{column.title}</span>

            <strong>
              {tasks.filter((task) => task.status === column.id).length}
            </strong>
          </div>
        ))}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="kanban-board">
          {columns.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={tasks.filter((task) => task.status === column.id)}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
