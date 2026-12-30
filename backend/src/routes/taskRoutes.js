import express from "express";
import { body, validationResult } from "express-validator";

import {
  createTask,
  getTasks,
  getMyTasks,
  getOverdueTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from "../controllers/taskController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// POST /api/tasks
router.post(
  "/",
  protect,
  (req, res, next) => {
    if (!req.body.project && req.body.projectId) {
      req.body.project = req.body.projectId;
    }
    next();
  },
  [
    body("title")
      .trim()
      .isLength({ min: 2, max: 150 })
      .withMessage("Task title must be between 2 and 150 characters."),

    body("description")
      .optional()
      .isString()
      .isLength({ max: 2000 })
      .withMessage("Description cannot exceed 2000 characters."),

    body("project").isMongoId().withMessage("A valid project ID is required."),

    body("assignedTo")
      .optional({ values: "falsy" })
      .isMongoId()
      .withMessage("Invalid assigned user ID."),

    body("status")
      .optional()
      .isIn(["todo", "in-progress", "in-review", "completed"])
      .withMessage("Invalid task status."),

    body("priority")
      .optional()
      .isIn(["low", "medium", "high", "urgent"])
      .withMessage("Invalid task priority."),

    body("dueDate")
      .optional({ values: "falsy" })
      .isISO8601()
      .withMessage("Please provide a valid due date."),

    body("labels").optional().isArray().withMessage("Labels must be an array."),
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
  createTask,
);

router.get("/", protect, getTasks);

router.get("/my-tasks", protect, getMyTasks);

router.get("/overdue", protect, getOverdueTasks);

router.get("/:id", protect, getTaskById);

// PUT /api/tasks/:id
router.put(
  "/:id",
  protect,
  [
    body("title")
      .optional()
      .trim()
      .isLength({ min: 2, max: 150 })
      .withMessage("Task title must be between 2 and 150 characters."),

    body("description")
      .optional()
      .isString()
      .isLength({ max: 2000 })
      .withMessage("Description cannot exceed 2000 characters."),

    body("assignedTo")
      .optional({ values: "null" })
      .isMongoId()
      .withMessage("Invalid assigned user ID."),

    body("priority")
      .optional()
      .isIn(["low", "medium", "high", "urgent"])
      .withMessage("Invalid task priority."),

    body("dueDate")
      .optional({ values: "falsy" })
      .isISO8601()
      .withMessage("Please provide a valid due date."),

    body("labels").optional().isArray().withMessage("Labels must be an array."),

    body("labels.*")
      .optional()
      .isString()
      .withMessage("Each label must be a string."),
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
  updateTask,
);

// PATCH /api/tasks/:id/status
router.patch(
  "/:id/status",
  protect,
  [
    body("status")
      .isIn(["todo", "in-progress", "in-review", "completed"])
      .withMessage("Invalid task status."),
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
  updateTaskStatus,
);

// DELETE /api/tasks/:id
router.delete("/:id", protect, deleteTask);

export default router;
