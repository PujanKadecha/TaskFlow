import mongoose from "mongoose";
import Project from "../models/Projects.js";
import User from "../models/User.js";
import { createActivity } from "../utils/activitiyService.js";

// Create a new project
export const createProject = async (req, res) => {
  try {
    const { name, description, status, priority, startDate, dueDate, color } =
      req.body;

    // Check whether the due date is valid
    if (dueDate && startDate && new Date(dueDate) < new Date(startDate)) {
      return res.status(400).json({
        success: false,
        message: "Due date cannot be before the start date.",
      });
    }

    const project = await Project.create({
      name,
      description,
      status,
      priority,
      startDate,
      dueDate,
      color,
      owner: req.user._id,
      members: [req.user._id],
    });

    await createActivity({
      project: project._id,
      actor: req.user._id,
      action: "project_created",
      description: `${req.user.name} created project ${project.name}`,
    });

    res.status(201).json({
      success: true,
      message: "Project created successfully!",
      project,
    });
  } catch (error) {
    console.error("Create project error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create project.",
    });
  }
};

// Get all projects belonging to the logged-in user
export const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .populate("owner", "name email avatar")
      .populate("members", "name email avatar")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("Get projects error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve projects.",
    });
  }
};

// Get one project by ID
export const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findOne({
      _id: id,
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .populate("owner", "name email avatar")
      .populate("members", "name email avatar");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or access denied.",
      });
    }

    res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    console.error("Get project error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve project.",
    });
  }
};

export const updateProject = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const allowedFields = [
      "name",
      "description",
      "status",
      "priority",
      "startDate",
      "dueDate",
      "color",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    const project = await Project.findOne({
      _id: id,
      owner: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or you are not the owner.",
      });
    }

    const updatedProject = await Project.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        returnDocument: "after",
        runValidators: true,
      },
    )
      .populate("owner", "name email avatar")
      .populate("members", "name email avatar");

    await createActivity({
      project: updatedProject._id,
      actor: req.user._id,
      action: "project_updated",
      description: `${req.user.name} updated project ${updatedProject.name}`,
    });

    res.status(200).json({
      success: true,
      message: "Project updated successfully!",
      project: updatedProject,
    });
  } catch (error) {
    console.error("Update Project Error", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to Update",
    });
  }
};

export const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findOneAndDelete({
      _id: id,
      owner: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or you are not the owner.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Project deleted successfully!",
    });
  } catch (error) {
    console.error("Delete project error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete project.",
    });
  }
};

export const addProjectMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(userId || "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID or user ID.",
      });
    }

    // Only the project owner can manage members
    const project = await Project.findOne({
      _id: id,
      owner: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or you are not the owner.",
      });
    }

    // Check whether the user exists and is active
    const user = await User.findOne({
      _id: userId,
      isActive: true,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Active user not found.",
      });
    }

    // Prevent duplicate members
    if (project.members.some((memberId) => memberId.equals(userId))) {
      return res.status(409).json({
        success: false,
        message: "User is already a project member.",
      });
    }

    const updatedProject = await Project.findByIdAndUpdate(
      id,
      { $addToSet: { members: userId } },
      { returnDocument: "after" },
    )
      .populate("owner", "name email avatar")
      .populate("members", "name email avatar");

    await createActivity({
      project: project._id,
      actor: req.user._id,
      action: "member_added",
      description: `${req.user.name} added a team member`,
      metadata: {
        memberId: userId,
      },
    });

    res.status(200).json({
      success: true,
      message: "Team member added successfully!",
      project: updatedProject,
    });
  } catch (error) {
    console.error("Add member error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to add team member.",
    });
  }
};

export const removeProjectMember = async (req, res) => {
  try {
    const { id, userId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(userId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID or user ID.",
      });
    }

    const project = await Project.findOne({
      _id: id,
      owner: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or you are not the owner.",
      });
    }

    // The owner must remain a project member
    if (project.owner.equals(userId)) {
      return res.status(400).json({
        success: false,
        message: "The project owner cannot be removed.",
      });
    }

    const isMember = project.members.some((memberId) =>
      memberId.equals(userId),
    );

    if (!isMember) {
      return res.status(404).json({
        success: false,
        message: "User is not a member of this project.",
      });
    }

    const updatedProject = await Project.findByIdAndUpdate(
      id,
      { $pull: { members: userId } },
      { returnDocument: "after" },
    )
      .populate("owner", "name email avatar")
      .populate("members", "name email avatar");

    await createActivity({
      project: project._id,
      actor: req.user._id,
      action: "member_removed",
      description: `${req.user.name} removed a team member`,
      metadata: {
        memberId: userId,
      },
    });

    res.status(200).json({
      success: true,
      message: "Team member removed successfully!",
      project: updatedProject,
    });
  } catch (error) {
    console.error("Remove member error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to remove team member.",
    });
  }
};
