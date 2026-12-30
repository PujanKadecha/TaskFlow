import ActivityLog from "../models/ActivityLog.js";

export const createActivity = async ({
  project,
  task = null,
  actor,
  action,
  description,
  metadata = {},
}) => {
  try {
    if (!project || !actor || !action || !description) {
      return null;
    }

    return await ActivityLog.create({
      project,
      task,
      actor,
      action,
      description,
      metadata,
    });
  } catch (error) {
    // Activity logging should not break the main operation.
    console.error("Activity log creation failed:", error.message);
    return null;
  }
};
