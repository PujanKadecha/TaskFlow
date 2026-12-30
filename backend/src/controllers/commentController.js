import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Task from "../models/Task.js";
import Project from "../models/Projects.js";
import { createNotification } from "../services/notificationService.js";
import { createActivity } from "../utils/activitiyService.js";

// Check whether a user belongs to a project.
const hasProjectAccess = (project, userId) => {
  const isOwner = project.owner.toString() === userId.toString();

  const isMember = project.members.some(
    (member) => member.toString() === userId.toString(),
  );

  return isOwner || isMember;
};

// Add a comment to a task.
export const createComment = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment content is required",
      });
    }

    if (content.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 2000 characters",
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

    const comment = await Comment.create({
      task: task._id,
      project: project._id,
      author: req.user._id,
      content: content.trim(),
    });

    // Notify the task creator and assigned user.
    const recipients = new Set(
      [task.createdBy?.toString(), task.assignedTo?.toString()].filter(Boolean),
    );

    await Promise.all(
      [...recipients].map((recipient) =>
        createNotification({
          recipient,
          sender: req.user._id,
          type: "task_comment",
          message: `${req.user.name} commented on your task: ${task.title}`,
          task: task._id,
          project: task.project,
        }),
      ),
    );

    await createActivity({
      project: project._id,
      task: task._id,
      actor: req.user._id,
      action: "comment_added",
      description: `${req.user.name} commented on ${task.title}`,
      metadata: {
        commentId: comment._id,
      },
    });

    const populatedComment = await Comment.findById(comment._id).populate(
      "author",
      "name email avatar",
    );

    return res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment: populatedComment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all comments belonging to a task.
export const getTaskComments = async (req, res) => {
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

    const comments = await Comment.find({ task: taskId })
      .populate("author", "name email avatar")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      totalComments: comments.length,
      comments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Edit an existing comment.
export const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid comment ID",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment content is required",
      });
    }

    if (content.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 2000 characters",
      });
    }

    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the comment author can edit this comment",
      });
    }

    const project = await Project.findById(comment.project);

    if (!project || !hasProjectAccess(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this project",
      });
    }

    comment.content = content.trim();

    await comment.save();

    await comment.populate("author", "name email avatar");

    return res.status(200).json({
      success: true,
      message: "Comment updated successfully",
      comment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete a comment.
export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid comment ID",
      });
    }

    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    const project = await Project.findById(comment.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const isAuthor = comment.author.toString() === req.user._id.toString();

    const isOwner = project.owner.toString() === req.user._id.toString();

    if (!isAuthor && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this comment",
      });
    }

    await Comment.findByIdAndDelete(commentId);

    return res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
