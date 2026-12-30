import express from "express";

import {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
  searchUsers,
} from "../controllers/userController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Search registered users
router.get("/search", searchUsers);

// Profile routes
router.get("/profile", getMyProfile);
router.put("/profile", updateMyProfile);
router.patch("/change-password", changeMyPassword);

export default router;
