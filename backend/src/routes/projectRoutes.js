import express from "express";
import { body, validationResult } from "express-validator";

import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
} from "../controllers/projectController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// POST /api/projects
router.post(
  "/",
  protect,
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Project name must be between 2 and 100 characters."),

    body("description")
      .optional()
      .isString()
      .isLength({ max: 1000 })
      .withMessage("Description cannot exceed 1000 characters."),

    body("status")
      .optional()
      .isIn(["planning", "active", "on-hold", "completed"])
      .withMessage("Invalid project status."),

    body("priority")
      .optional()
      .isIn(["low", "medium", "high", "urgent"])
      .withMessage("Invalid project priority."),

    body("startDate")
      .optional({ values: "falsy" })
      .isISO8601()
      .withMessage("Start date must be a valid date."),

    body("dueDate")
      .optional({ values: "falsy" })
      .isISO8601()
      .withMessage("Due date must be a valid date."),

    body("color")
      .optional()
      .matches(/^#[0-9A-Fa-f]{6}$/)
      .withMessage("Color must be a valid hex color."),
  ],
  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    next();
  },
  createProject,
);

router.get("/", protect, getProjects);

router.get("/:id", protect, getProjectById);

router.put("/:id", protect, updateProject);

router.delete("/:id", protect, deleteProject);

router.post("/:id/members", protect, addProjectMember);

router.delete("/:id/members/:userId", protect, removeProjectMember);

export default router;
