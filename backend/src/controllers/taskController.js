import mongoose from "mongoose";
import Task from "../models/Task.js";
import Project from "../models/Projects.js";
import User from "../models/User.js";
import { createNotification } from "../services/notificationService.js";
import { createActivity } from "../utils/activitiyService.js";

// Create a new task
export const createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      project: projectId,
      assignedTo,
      status,
      priority,
      dueDate,
      labels,
    } = req.body;

    // Validate project ID
    if (!mongoose.Types.ObjectId.isValid(projectId || "")) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    // Find project and verify the logged-in user has access
    const project = await Project.findOne({
      _id: projectId,
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or access denied.",
      });
    }

    // Validate the assigned user, if provided
    if (assignedTo) {
      if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assigned user ID.",
        });
      }

      const isProjectMember = project.members.some((memberId) =>
        memberId.equals(assignedTo),
      );

      const isOwner = project.owner.equals(assignedTo);

      if (!isProjectMember && !isOwner) {
        return res.status(400).json({
          success: false,
          message: "Assigned user must belong to this project.",
        });
      }

      const user = await User.findOne({
        _id: assignedTo,
        isActive: true,
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Assigned user not found or inactive.",
        });
      }
    }

    // Create the task
    const task = await Task.create({
      title,
      description,
      project: projectId,
      createdBy: req.user._id,
      assignedTo: assignedTo || null,
      status,
      priority,
      dueDate: dueDate || null,
      labels,
    });

    await createActivity({
      project: task.project._id || task.project,
      task: task._id,
      actor: req.user._id,
      action: "task_created",
      description: `${req.user.name} created task ${task.title}`,
    });

    if (task.assignedTo) {
      await createNotification({
        recipient: task.assignedTo._id || task.assignedTo,
        sender: req.user._id,
        type: "task_assigned",
        message: `${req.user.name} assigned you a new task: ${task.title}`,
        task: task._id,
        project: task.project._id || task.project,
      });
    }

    const populatedTask = await Task.findById(task._id)
      .populate("createdBy", "name email avatar")
      .populate("assignedTo", "name email avatar")
      .populate("project", "name status");

    res.status(201).json({
      success: true,
      message: "Task created successfully!",
      task: populatedTask,
    });
  } catch (error) {
    console.error("Create task error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create task.",
    });
  }
};

// Parse and validate pagination query parameters
const parsePagination = (query) => {
  const { page: rawPage, limit: rawLimit } = query;

  let page = 1;
  if (rawPage !== undefined && rawPage !== "") {
    const parsedPage = Number(rawPage);
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      return { error: "Page must be a positive integer." };
    }
    page = parsedPage;
  }

  let limit = 10;
  if (rawLimit !== undefined && rawLimit !== "") {
    const parsedLimit = Number(rawLimit);
    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 100
    ) {
      return { error: "Limit must be an integer between 1 and 100." };
    }
    limit = parsedLimit;
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const getTasks = async (req, res) => {
  try {
    const { status, priority, assignedTo, search, project } = req.query;

    const pagination = parsePagination(req.query);
    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error,
      });
    }

    const { page, limit, skip } = pagination;

    // Find projects the user belongs to
    const userProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    }).select("_id");

    const projectIds = userProjects.map((item) => item._id);

    const filter = {
      project: { $in: projectIds },
    };

    // Optional filters
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) {
      if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assigned user ID.",
        });
      }

      filter.assignedTo = assignedTo;
    }

    if (project) {
      if (!mongoose.Types.ObjectId.isValid(project)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project ID.",
        });
      }

      filter.project = {
        $in: projectIds.filter((id) => id.equals(project)),
      };
    }

    // Search task title and description
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const [totalTasks, tasks] = await Promise.all([
      Task.countDocuments(filter),
      Task.find(filter)
        .populate("createdBy", "name email avatar")
        .populate("assignedTo", "name email avatar")
        .populate("project", "name status")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    const totalPages = Math.ceil(totalTasks / limit);

    res.status(200).json({
      success: true,
      count: tasks.length,
      pagination: {
        totalTasks,
        currentPage: page,
        totalPages,
        pageSize: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1 && totalPages > 0,
      },
      tasks,
    });
  } catch (error) {
    console.error("Get tasks error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve tasks.",
    });
  }
};

// Get one task by ID
export const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findById(id)
      .populate("createdBy", "name email avatar")
      .populate("assignedTo", "name email avatar")
      .populate("project", "name status");

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    // Verify the logged-in user belongs to the task's project
    const project = await Project.findOne({
      _id: task.project._id,
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    });

    if (!project) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this task.",
      });
    }

    res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    console.error("Get task error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve task.",
    });
  }
};

// Update task details
export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const project = await Project.findById(task.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    // Only the project owner or task creator can edit task details
    const isOwner = project.owner.equals(req.user._id);
    const isCreator = task.createdBy.equals(req.user._id);

    if (!isOwner && !isCreator) {
      return res.status(403).json({
        success: false,
        message: "Only the project owner or task creator can update this task.",
      });
    }

    const { title, description, priority, dueDate, labels, assignedTo } =
      req.body || {};

    let hasUpdates = false;

    const previousAssigneeId = task.assignedTo
      ? task.assignedTo.toString()
      : null;

    if (title !== undefined) {
      task.title = title;
      hasUpdates = true;
    }

    if (description !== undefined) {
      task.description = description;
      hasUpdates = true;
    }

    if (priority !== undefined) {
      task.priority = priority;
      hasUpdates = true;
    }

    if (dueDate !== undefined) {
      task.dueDate = dueDate === null || dueDate === "" ? null : dueDate;
      hasUpdates = true;
    }

    if (labels !== undefined) {
      if (!Array.isArray(labels)) {
        return res.status(400).json({
          success: false,
          message: "Labels must be an array.",
        });
      }

      task.labels = labels;
      hasUpdates = true;
    }

    if (assignedTo !== undefined) {
      if (assignedTo === null) {
        task.assignedTo = null;
      } else {
        if (
          (typeof assignedTo !== "string" &&
            !(assignedTo instanceof mongoose.Types.ObjectId)) ||
          !mongoose.Types.ObjectId.isValid(assignedTo)
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid assigned user ID.",
          });
        }

        const user = await User.findOne({
          _id: assignedTo,
          isActive: true,
        });

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "Assigned user not found or inactive.",
          });
        }

        const isProjectMember = project.members.some((memberId) =>
          memberId.equals(assignedTo),
        );
        const isProjectOwner = project.owner.equals(assignedTo);

        if (!isProjectMember && !isProjectOwner) {
          return res.status(400).json({
            success: false,
            message: "Assigned user must belong to this project.",
          });
        }

        task.assignedTo = user._id;
      }

      hasUpdates = true;
    }

    if (!hasUpdates) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    await task.save();

    // Notify the newly assigned user.
    const newAssigneeId = task.assignedTo ? task.assignedTo.toString() : null;

    if (newAssigneeId && newAssigneeId !== previousAssigneeId) {
      await createNotification({
        recipient: newAssigneeId,
        sender: req.user._id,
        type: "task_assigned",
        message: `${req.user.name} assigned you a task: ${task.title}`,
        task: task._id,
        project: task.project,
      });
    }

    await createActivity({
      project: task.project._id || task.project,
      task: task._id,
      actor: req.user._id,
      action: "task_updated",
      description: `${req.user.name} updated task ${task.title}`,
    });

    await task.populate([
      { path: "createdBy", select: "name email avatar" },
      { path: "assignedTo", select: "name email avatar" },
      { path: "project", select: "name status" },
    ]);

    res.status(200).json({
      success: true,
      message: "Task updated successfully!",
      task,
    });
  } catch (error) {
    console.error("Update task error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors)
          .map((err) => err.message)
          .join(", "),
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update task.",
    });
  }
};

// Update task status
export const updateTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const { status } = req.body || {};
    const allowedStatuses = ["todo", "in-progress", "in-review", "completed"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task status.",
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const project = await Project.findById(task.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    // Only the project owner, task creator, or assigned user can change status
    const isOwner = project.owner.equals(req.user._id);
    const isCreator = task.createdBy.equals(req.user._id);
    const isAssignee = Boolean(
      task.assignedTo && task.assignedTo.equals(req.user._id),
    );

    if (!isOwner && !isCreator && !isAssignee) {
      return res.status(403).json({
        success: false,
        message:
          "Only the project owner, task creator, or assigned user can update task status.",
      });
    }

    if (
      status === "completed" &&
      (task.status !== "completed" || !task.completedAt)
    ) {
      task.completedAt = new Date();
    } else if (task.status === "completed" && status !== "completed") {
      task.completedAt = null;
    }

    const oldStatus = task.status;
    task.status = status;

    await task.save();

    if (oldStatus !== task.status) {
      await createActivity({
        project: project._id,
        task: task._id,
        actor: req.user._id,
        action: "task_status_changed",
        description: `${req.user.name} changed ${task.title} from ${oldStatus} to ${task.status}`,
        metadata: {
          oldStatus,
          newStatus: task.status,
        },
      });
    }

    await task.populate([
      { path: "createdBy", select: "name email avatar" },
      { path: "assignedTo", select: "name email avatar" },
      { path: "project", select: "name status" },
    ]);

    res.status(200).json({
      success: true,
      message: "Task status updated successfully!",
      task,
    });
  } catch (error) {
    console.error("Update task status error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors)
          .map((err) => err.message)
          .join(", "),
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update task status.",
    });
  }
};

// Delete a task
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const project = await Project.findById(task.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    // Only the project owner or task creator can delete the task
    const isOwner = project.owner.equals(req.user._id);
    const isCreator = task.createdBy.equals(req.user._id);

    if (!isOwner && !isCreator) {
      return res.status(403).json({
        success: false,
        message: "Only the project owner or task creator can delete this task.",
      });
    }

    await createActivity({
      project: project._id,
      task: task._id,
      actor: req.user._id,
      action: "task_deleted",
      description: `${req.user.name} deleted task ${task.title}`,
      metadata: {
        taskTitle: task.title,
      },
    });

    await task.deleteOne();

    res.status(200).json({
      success: true,
      message: "Task deleted successfully!",
    });
  } catch (error) {
    console.error("Delete task error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete task.",
    });
  }
};

// Get tasks assigned to the logged-in user
export const getMyTasks = async (req, res) => {
  try {
    const { status, priority } = req.query;

    // Find projects the user can access
    const userProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    }).select("_id");

    const projectIds = userProjects.map((item) => item._id);

    const filter = {
      project: { $in: projectIds },
      assignedTo: req.user._id,
    };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const tasks = await Task.find(filter)
      .populate("createdBy", "name email avatar")
      .populate("assignedTo", "name email avatar")
      .populate("project", "name status")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    console.error("Get my tasks error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your tasks.",
    });
  }
};

// Get overdue tasks for projects the logged-in user can access
export const getOverdueTasks = async (req, res) => {
  try {
    const pagination = parsePagination(req.query);
    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error,
      });
    }

    const { page, limit, skip } = pagination;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Find projects the user owns or belongs to
    const userProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    }).select("_id");

    const projectIds = userProjects.map((item) => item._id);

    const filter = {
      project: { $in: projectIds },
      dueDate: { $ne: null, $lt: startOfToday },
      status: { $ne: "completed" },
    };

    const [totalTasks, tasks] = await Promise.all([
      Task.countDocuments(filter),
      Task.find(filter)
        .populate("createdBy", "name email avatar")
        .populate("assignedTo", "name email avatar")
        .populate("project", "name status")
        .sort({ dueDate: 1 })
        .skip(skip)
        .limit(limit),
    ]);

    const totalPages = Math.ceil(totalTasks / limit);

    res.status(200).json({
      success: true,
      count: tasks.length,
      pagination: {
        totalTasks,
        currentPage: page,
        totalPages,
        pageSize: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1 && totalPages > 0,
      },
      tasks,
    });
  } catch (error) {
    console.error("Get overdue tasks error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve overdue tasks.",
    });
  }
};
