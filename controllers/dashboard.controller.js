import Task from '../models/Task.js';
import Project from '../models/Project.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/validate.middleware.js';

// @route  GET /api/dashboard
export const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Get all projects the user is a member of
  const userProjects = await Project.find({ 'members.user': userId }).select('_id name color members');
  const projectIds = userProjects.map((p) => p._id);

  const isAdmin = userProjects.some((p) =>
    p.members.some((m) => m.user.toString() === userId.toString() && m.role === 'admin')
  );

  // Task queries
  const allTasksFilter = req.user.role === 'admin'
    ? { project: { $in: projectIds } }
    : { project: { $in: projectIds }, $or: [{ assignedTo: userId }, { createdBy: userId }] };

  const [
    totalTasks,
    tasksByStatus,
    overdueTasks,
    recentTasks,
    tasksByPriority,
    tasksByProject,
    myTasks,
  ] = await Promise.all([
    // Total tasks count
    Task.countDocuments({ project: { $in: projectIds } }),

    // Tasks grouped by status
    Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),

    // Overdue tasks (not done, past due date)
    Task.countDocuments({
      project: { $in: projectIds },
      status: { $ne: 'done' },
      dueDate: { $lt: new Date() },
    }),

    // Recent tasks
    Task.find({ project: { $in: projectIds } })
      .sort({ updatedAt: -1 })
      .limit(8)
      .populate('assignedTo', 'name email')
      .populate('project', 'name color'),

    // Tasks by priority
    Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),

    // Tasks per project
    Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } },
          todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'projects',
          localField: '_id',
          foreignField: '_id',
          as: 'project',
        },
      },
      { $unwind: '$project' },
      { $project: { name: '$project.name', color: '$project.color', total: 1, done: 1, inProgress: 1, todo: 1 } },
    ]),

    // My assigned tasks
    Task.countDocuments({ assignedTo: userId, status: { $ne: 'done' } }),
  ]);

  // Tasks per user (admin only view)
  let tasksPerUser = [];
  if (projectIds.length > 0) {
    tasksPerUser = await Task.aggregate([
      { $match: { project: { $in: projectIds }, assignedTo: { $ne: null } } },
      { $group: { _id: '$assignedTo', count: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { name: '$user.name', email: '$user.email', count: 1, done: 1 } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);
  }

  // Format status counts
  const statusMap = { todo: 0, 'in-progress': 0, done: 0 };
  tasksByStatus.forEach(({ _id, count }) => { statusMap[_id] = count; });

  const priorityMap = { low: 0, medium: 0, high: 0, urgent: 0 };
  tasksByPriority.forEach(({ _id, count }) => { priorityMap[_id] = count; });

  res.json({
    success: true,
    data: {
      summary: {
        totalProjects: userProjects.length,
        totalTasks,
        overdueTasks,
        myActiveTasks: myTasks,
        completionRate: totalTasks > 0 ? Math.round((statusMap.done / totalTasks) * 100) : 0,
      },
      tasksByStatus: statusMap,
      tasksByPriority: priorityMap,
      tasksByProject,
      tasksPerUser,
      recentTasks,
    },
  });
});
