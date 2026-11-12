const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

// Helper to sign JWT
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'tickethub_super_secret_jwt_key_academic_dbms_2026',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // Basic validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required fields.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    // Check if email already registered
    const [existing] = await pool.query(
      'SELECT user_id FROM user WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Sanitize phone to max 15 characters to match USER.phone column schema
    const cleanPhone = phone && phone.trim() ? phone.trim().slice(0, 15) : null;

    // Insert user into existing USER table
    const [result] = await pool.query(
      'INSERT INTO user (name, email, password_hash, phone) VALUES (?, ?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), passwordHash, cleanPhone]
    );

    const userId = result.insertId;
    const token = generateToken(userId);

    const [userRows] = await pool.query(
      'SELECT user_id, name, email, phone, role, created_at FROM user WHERE user_id = ?',
      [userId]
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: userRows[0]
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }

    const [users] = await pool.query(
      'SELECT user_id, name, email, password_hash, phone, role, created_at FROM user WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const token = generateToken(user.user_id);

    // Omit sensitive password_hash
    const { password_hash, ...safeUser } = user;

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: safeUser
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: req.user
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/auth/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const userId = req.user.user_id;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Name is required.'
      });
    }

    const cleanPhone = phone && phone.trim() ? phone.trim().slice(0, 15) : null;

    await pool.query(
      'UPDATE user SET name = ?, phone = ? WHERE user_id = ?',
      [name.trim(), cleanPhone, userId]
    );

    const [updatedRows] = await pool.query(
      'SELECT user_id, name, email, phone, role, created_at FROM user WHERE user_id = ?',
      [userId]
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedRows[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile
};
