import { body } from 'express-validator';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import { asyncHandler, AppError } from '../middleware/validate.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const checkProjectAccess = async (projectId, userId, requireAdmin = false) => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Project not found', 404);
  const member = project.members.find((m) => m.user.toString() === userId.toString());
  if (!member) throw new AppError('Access denied. Not a project member.', 403);
  if (requireAdmin && member.role !== 'admin') throw new AppError('Only project admins can perform this action', 403);
  return { project, member };
};

// @route  POST /api/tasks
export const createTask = [
  body('title').trim().isLength({ min: 2, max: 200 }).withMessage('Title must be 2–200 characters'),
  body('projectId').isMongoId().withMessage('Valid project ID required'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('status').optional().isIn(['todo', 'in-progress', 'done']),
  validate,
  asyncHandler(async (req, res) => {
    const { title, description, projectId, assignedTo, priority, status, dueDate, tags } = req.body;
    const { member } = await checkProjectAccess(projectId, req.user._id);

    // Only admin can assign tasks to others
    if (assignedTo && assignedTo !== req.user._id.toString() && member.role !== 'admin') {
      throw new AppError('Only admins can assign tasks to other members', 403);
    }

    const task = await Task.create({
      title,
      description,
      project: projectId,
      assignedTo: assignedTo || null,
      createdBy: req.user._id,
      priority: priority || 'medium',
      status: status || 'todo',
      dueDate,
      tags: tags || [],
    });

    await task.populate('assignedTo', 'name email');
    await task.populate('createdBy', 'name email');
    res.status(201).json({ success: true, message: 'Task created', task });
  }),
];

// @route  GET /api/tasks?projectId=xxx
export const getTasks = asyncHandler(async (req, res) => {
  const { projectId, status, priority, assignedTo, search } = req.query;

  let filter = {};

  if (projectId) {
    await checkProjectAccess(projectId, req.user._id);
    filter.project = projectId;
  } else {
    // Return tasks across all user's projects or assigned to user
    const projects = await Project.find({ 'members.user': req.user._id }).select('_id');
    const projectIds = projects.map((p) => p._id);
    filter.project = { $in: projectIds };
  }

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignedTo) filter.assignedTo = assignedTo;
  if (search) filter.title = { $regex: search, $options: 'i' };

  const tasks = await Task.find(filter)
    .populate('assignedTo', 'name email')
    .populate('createdBy', 'name email')
    .populate('project', 'name color')
    .sort({ createdAt: -1 });

  res.json({ success: true, tasks });
});

// @route  GET /api/tasks/:id
export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('assignedTo', 'name email')
    .populate('createdBy', 'name email')
    .populate('project', 'name color')
    .populate('comments.user', 'name email');

  if (!task) throw new AppError('Task not found', 404);
  await checkProjectAccess(task.project._id, req.user._id);

  res.json({ success: true, task });
});

// @route  PUT /api/tasks/:id
export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError('Task not found', 404);

  const { member } = await checkProjectAccess(task.project, req.user._id);
  const isAssignee = task.assignedTo?.toString() === req.user._id.toString();
  const isAdmin = member.role === 'admin';

  if (!isAdmin && !isAssignee) throw new AppError('You can only update tasks assigned to you', 403);

  const { title, description, status, priority, dueDate, assignedTo, tags } = req.body;

  // Members can only update status
  if (!isAdmin) {
    if (status) task.status = status;
  } else {
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (priority) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (assignedTo !== undefined) task.assignedTo = assignedTo || null;
    if (tags) task.tags = tags;
  }

  await task.save();
  await task.populate('assignedTo', 'name email');
  await task.populate('createdBy', 'name email');
  await task.populate('project', 'name color');

  res.json({ success: true, message: 'Task updated', task });
});

// @route  DELETE /api/tasks/:id
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError('Task not found', 404);

  const { member } = await checkProjectAccess(task.project, req.user._id);
  if (member.role !== 'admin') throw new AppError('Only admins can delete tasks', 403);

  await task.deleteOne();
  res.json({ success: true, message: 'Task deleted' });
});

// @route  POST /api/tasks/:id/comments
export const addComment = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) throw new AppError('Comment text is required', 400);

  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError('Task not found', 404);

  await checkProjectAccess(task.project, req.user._id);
  task.comments.push({ user: req.user._id, text: text.trim() });
  await task.save();
  await task.populate('comments.user', 'name email');

  res.status(201).json({ success: true, message: 'Comment added', comments: task.comments });
});
