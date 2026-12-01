const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function register(req, res, next) {
  try {
    const { fullName, age, gender, email, password, type } = req.body;

    if (!fullName || age === undefined || !gender || !email || !password) {
      return res.status(400).json({
        message: 'fullName, age, gender, email, and password are required',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const userType = type === 'admin' ? 'admin' : 'normal';
    const passwordHash = await bcrypt.hash(String(password), 10);

    const user = await User.create({
      fullName: String(fullName).trim(),
      age: Number(age),
      gender: String(gender).trim(),
      email: normalizedEmail,
      passwordHash,
      type: userType,
    });

    return res.status(201).json({
      message: 'User registered successfully',
      user: user.toJSON(),
      data: user.toJSON(),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Email is already registered' });
    }
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user._id.toString(), type: user.type },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const safeUser = user.toJSON();
    return res.json({
      token,
      accessToken: token,
      user: safeUser,
      data: { token, user: safeUser },
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const safeUser = user.toJSON();
    return res.json({
      ...safeUser,
      user: safeUser,
      data: safeUser,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, getMe };
