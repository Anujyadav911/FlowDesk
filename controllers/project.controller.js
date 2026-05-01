import { body, param } from 'express-validator';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { asyncHandler, AppError } from '../middleware/validate.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

// @route  POST /api/projects
export const createProject = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Project name must be 2–100 characters'),
  body('description').optional().trim().isLength({ max: 500 }),
  validate,
  asyncHandler(async (req, res) => {
    const { name, description, color, icon, dueDate } = req.body;

    const project = await Project.create({
      name,
      description,
      color: color || '#6366f1',
      icon: icon || '📁',
      dueDate,
      createdBy: req.user._id,
      members: [{ user: req.user._id, role: 'admin' }],
    });

    await project.populate('members.user', 'name email');
    res.status(201).json({ success: true, message: 'Project created', project });
  }),
];

// @route  GET /api/projects
export const getProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ 'members.user': req.user._id })
    .populate('members.user', 'name email')
    .populate('createdBy', 'name email')
    .sort({ updatedAt: -1 });

  // Attach task counts
  const projectsWithCounts = await Promise.all(
    projects.map(async (p) => {
      const counts = await Task.aggregate([
        { $match: { project: p._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]);
      const taskStats = { todo: 0, 'in-progress': 0, done: 0, total: 0 };
      counts.forEach(({ _id, count }) => {
        taskStats[_id] = count;
        taskStats.total += count;
      });
      return { ...p.toObject(), taskStats };
    })
  );

  res.json({ success: true, projects: projectsWithCounts });
});

// @route  GET /api/projects/:id
export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('members.user', 'name email role')
    .populate('createdBy', 'name email');

  if (!project) throw new AppError('Project not found', 404);

  const isMember = project.members.some((m) => m.user._id.toString() === req.user._id.toString());
  if (!isMember) throw new AppError('Access denied. Not a project member.', 403);

  res.json({ success: true, project });
});

// @route  PUT /api/projects/:id
export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError('Project not found', 404);

  const member = project.members.find((m) => m.user.toString() === req.user._id.toString());
  if (!member || member.role !== 'admin') throw new AppError('Only project admins can update', 403);

  const { name, description, color, icon, status, dueDate } = req.body;
  if (name) project.name = name;
  if (description !== undefined) project.description = description;
  if (color) project.color = color;
  if (icon) project.icon = icon;
  if (status) project.status = status;
  if (dueDate !== undefined) project.dueDate = dueDate;

  await project.save();
  await project.populate('members.user', 'name email');
  res.json({ success: true, message: 'Project updated', project });
});

// @route  DELETE /api/projects/:id
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError('Project not found', 404);

  const member = project.members.find((m) => m.user.toString() === req.user._id.toString());
  if (!member || member.role !== 'admin') throw new AppError('Only project admins can delete', 403);

  await Task.deleteMany({ project: project._id });
  await project.deleteOne();
  res.json({ success: true, message: 'Project and all tasks deleted' });
});

// @route  POST /api/projects/:id/members
export const addMember = asyncHandler(async (req, res) => {
  const { userId, role } = req.body;
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError('Project not found', 404);

  const requestingMember = project.members.find((m) => m.user.toString() === req.user._id.toString());
  if (!requestingMember || requestingMember.role !== 'admin') throw new AppError('Only admins can add members', 403);

  const userToAdd = await User.findById(userId);
  if (!userToAdd) throw new AppError('User not found', 404);

  const alreadyMember = project.members.some((m) => m.user.toString() === userId);
  if (alreadyMember) throw new AppError('User is already a member', 409);

  project.members.push({ user: userId, role: role || 'member' });
  await project.save();
  await project.populate('members.user', 'name email');

  res.json({ success: true, message: 'Member added', project });
});

// @route  DELETE /api/projects/:id/members/:userId
export const removeMember = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError('Project not found', 404);

  const requestingMember = project.members.find((m) => m.user.toString() === req.user._id.toString());
  if (!requestingMember || requestingMember.role !== 'admin') throw new AppError('Only admins can remove members', 403);

  if (req.params.userId === project.createdBy.toString()) {
    throw new AppError('Cannot remove project creator', 400);
  }

  project.members = project.members.filter((m) => m.user.toString() !== req.params.userId);
  await project.save();
  await project.populate('members.user', 'name email');

  res.json({ success: true, message: 'Member removed', project });
});
