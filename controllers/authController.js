const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const httpError = (status, message) =>
    Object.assign(new Error(message), { status, expose: true });

const wrap = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (id) =>
    jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

const authResponse = (user) => ({
    token: signToken(user._id),
    user: { id: user._id, name: user.name, email: user.email },
});

// POST /api/auth/register
exports.register = wrap(async (req, res) => {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
    if (!EMAIL_RE.test(email)) throw httpError(400, 'Please enter a valid email address');
    if (String(password).length < 6) throw httpError(400, 'Password must be at least 6 characters');

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) throw httpError(409, 'An account with this email already exists');

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed });
    res.status(201).json(authResponse(user));
});

// POST /api/auth/login
exports.login = wrap(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) throw httpError(400, 'Email and password are required');

    const user = await User.findOne({ email: email.toLowerCase() });
    const ok = user && (await bcrypt.compare(password, user.password));
    if (!ok) throw httpError(401, 'Invalid email or password');

    res.status(200).json(authResponse(user));
});