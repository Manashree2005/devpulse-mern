const jwt = require('jsonwebtoken');
const User = require('../models/User');

function issueToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required to issue authentication tokens');
  }
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function serializeUser(user) {
  return { id: user._id, name: user.name, email: user.email };
}

async function register(req, res) {
  const { name, email, password } = req.body;
  if (
    typeof name !== 'string' || !name.trim()
    || typeof email !== 'string' || !email.trim()
    || typeof password !== 'string' || !password
  ) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) {
    return res.status(409).json({ success: false, message: 'Email already exists' });
  }

  const user = await User.create({ name: name.trim(), email: normalizedEmail, password });
  return res.status(201).json({
    success: true,
    data: { user: serializeUser(user), token: issueToken(user._id) },
  });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  return res.json({
    success: true,
    data: { user: serializeUser(user), token: issueToken(user._id) },
  });
}

function getMe(req, res) {
  return res.json({ success: true, data: { user: serializeUser(req.user) } });
}

module.exports = { getMe, login, register };