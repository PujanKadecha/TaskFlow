import mongoose from "mongoose";
import ActivityLog from "../models/ActivityLog.js";
import Project from "../models/Projects.js";
import Task from "../models/Task.js";

const hasProjectAccess = (project, userId) => {
  const isOwner = project.owner.toString() === userId.toString();

  const isMember = project.members.some(
    (member) => member.toString() === userId.toString(),
  );

  return isOwner || isMember;
};

// Get activity history for a project.
export const getProjectActivities = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const page =
      req.query.page !== undefined && req.query.page !== ""
        ? Number(req.query.page)
        : 1;
    const limit =
      req.query.limit !== undefined && req.query.limit !== ""
        ? Number(req.query.limit)
        : 10;

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Page and limit must be positive integers",
      });
    }

    const safeLimit = Math.min(limit, 100);

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (!hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this project",
      });
    }

    const filter = { project: projectId };

    const totalActivities = await ActivityLog.countDocuments(filter);

    const activities = await ActivityLog.find(filter)
      .populate("actor", "name email avatar")
      .populate("task", "title status")
      .sort({ createdAt: -1 })
      .skip((page - 1) * safeLimit)
      .limit(safeLimit);

    return res.status(200).json({
      success: true,
      totalActivities,
      currentPage: page,
      totalPages: Math.ceil(totalActivities / safeLimit),
      pageSize: safeLimit,
      activities,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get activity history for one task.
export const getTaskActivities = async (req, res) => {
  try {
    const { taskId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const project = await Project.findById(task.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (!hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this project",
      });
    }

    const activities = await ActivityLog.find({
      project: project._id,
      task: taskId,
    })
      .populate("actor", "name email avatar")
      .populate("task", "title status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      totalActivities: activities.length,
      activities,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
