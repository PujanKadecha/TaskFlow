import express from "express";

import {
  createComment,
  getTaskComments,
  updateComment,
  deleteComment,
} from "../controllers/commentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/tasks/:taskId/comments", protect, createComment);

// Get all comments for a task.
router.get("/tasks/:taskId/comments", protect, getTaskComments);

// Update a comment.
router.put("/comments/:commentId", protect, updateComment);

// Delete a comment.
router.delete("/comments/:commentId", protect, deleteComment);

export default router;
