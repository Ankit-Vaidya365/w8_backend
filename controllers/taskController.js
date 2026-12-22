const mongoose = require('mongoose');
const Task = require('../models/Task');

const ALLOWED = ['title', 'description', 'isCompleted', 'dueDate'];
const pick = (body) =>
    Object.fromEntries(Object.entries(body || {}).filter(([k]) => ALLOWED.includes(k)));

const httpError = (status, message) =>
    Object.assign(new Error(message), { status, expose: true });

const wrap = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

function validateId(id) {
    if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid task id format');
}

function checkDueDate(data) {
    if (data.dueDate === '') data.dueDate = null;
    if (data.dueDate && Number.isNaN(new Date(data.dueDate).getTime())) {
        throw httpError(400, 'Due date is not a valid date');
    }
}

// POST /api/tasks
exports.createTask = wrap(async (req, res) => {
    const data = pick(req.body);
    checkDueDate(data);
    const task = await Task.create({ ...data, user: req.userId });
    res.status(201).json(task);
});

// GET /api/tasks?completed=true|false   (only the logged-in user's tasks)
exports.getTasks = wrap(async (req, res) => {
    const filter = { user: req.userId };
    if (req.query.completed !== undefined) {
        if (!['true', 'false'].includes(req.query.completed)) {
            throw httpError(400, "Query parameter 'completed' must be 'true' or 'false'");
        }
        filter.isCompleted = req.query.completed === 'true';
    }
    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.status(200).json(tasks);
});

// GET /api/tasks/:id
exports.getTask = wrap(async (req, res) => {
    validateId(req.params.id);
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) throw httpError(404, 'Task not found');
    res.status(200).json(task);
});

// PUT or PATCH /api/tasks/:id
exports.updateTask = wrap(async (req, res) => {
    validateId(req.params.id);
    const data = pick(req.body);
    if (Object.keys(data).length === 0) {
        throw httpError(400, `Provide at least one of: ${ALLOWED.join(', ')}`);
    }
    checkDueDate(data);
    const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.userId }, data, {
        new: true,
        runValidators: true,
    });
    if (!task) throw httpError(404, 'Task not found');
    res.status(200).json(task);
});

// DELETE /api/tasks/:id
exports.deleteTask = wrap(async (req, res) => {
    validateId(req.params.id);
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) throw httpError(404, 'Task not found');
    res.status(200).json({ message: 'Task deleted successfully', id: task.id });
});