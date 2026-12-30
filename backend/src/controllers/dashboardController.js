import Project from "../models/Projects.js";
import Task from "../models/Task.js";
import ActivityLog from "../models/ActivityLog.js";

export const getDashboardSummary = async (req, res) => {
  try {
    // Find projects where the logged-in user is owner or member.
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .select("_id name status")
      .lean();

    const projectIds = projects.map((project) => project._id);

    // If the user has no projects, return an empty dashboard.
    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        summary: {
          totalProjects: 0,
          activeProjects: 0,
          totalTasks: 0,
          completedTasks: 0,
          pendingTasks: 0,
          overdueTasks: 0,
          completionRate: 0,
        },
        tasksByStatus: {
          todo: 0,
          "in-progress": 0,
          "in-review": 0,
          completed: 0,
        },
        tasksByPriority: {
          low: 0,
          medium: 0,
          high: 0,
          urgent: 0,
        },
        recentActivities: [],
      });
    }

    const now = new Date();

    const [
      totalTasks,
      completedTasks,
      overdueTasks,
      statusResults,
      priorityResults,
      recentActivities,
    ] = await Promise.all([
      Task.countDocuments({ project: { $in: projectIds } }),

      Task.countDocuments({
        project: { $in: projectIds },
        status: "completed",
      }),

      Task.countDocuments({
        project: { $in: projectIds },
        dueDate: { $lt: now, $ne: null },
        status: { $ne: "completed" },
      }),

      Task.aggregate([
        { $match: { project: { $in: projectIds } } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),

      Task.aggregate([
        { $match: { project: { $in: projectIds } } },
        {
          $group: {
            _id: "$priority",
            count: { $sum: 1 },
          },
        },
      ]),

      ActivityLog.find({ project: { $in: projectIds } })
        .populate("actor", "name email avatar")
        .populate("task", "title status")
        .populate("project", "name")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const tasksByStatus = {
      todo: 0,
      "in-progress": 0,
      "in-review": 0,
      completed: 0,
    };

    statusResults.forEach((item) => {
      if (Object.prototype.hasOwnProperty.call(tasksByStatus, item._id)) {
        tasksByStatus[item._id] = item.count;
      }
    });

    const tasksByPriority = {
      low: 0,
      medium: 0,
      high: 0,
      urgent: 0,
    };

    priorityResults.forEach((item) => {
      if (Object.prototype.hasOwnProperty.call(tasksByPriority, item._id)) {
        tasksByPriority[item._id] = item.count;
      }
    });

    const pendingTasks = totalTasks - completedTasks;

    const completionRate =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    const activeProjects = projects.filter(
      (project) => project.status === "active",
    ).length;

    return res.status(200).json({
      success: true,
      summary: {
        totalProjects: projects.length,
        activeProjects,
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        completionRate,
      },
      tasksByStatus,
      tasksByPriority,
      recentActivities,
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load dashboard summary",
    });
  }
};
