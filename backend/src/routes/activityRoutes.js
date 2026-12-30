import express from "express";

import { getProjectActivities,getTaskActivities } from "../controllers/activityController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/projects/:projectId/activities", protect, getProjectActivities);

router.get("/tasks/:taskId/activities", protect, getTaskActivities);

export default router;