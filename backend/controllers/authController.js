const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { config } = require('../config/env');
const UserModel = require('../models/userModel');
const { AppError } = require('../middleware/errorMiddleware');
const { isStrongPassword, isValidEmail } = require('../middleware/validateMiddleware');
const { sendPasswordResetEmail } = require('../services/emailService');

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

function sanitizeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    job_title: user.job_title,
    bio: user.bio,
    avatar_url: user.avatar_url,
    is_active: Boolean(user.is_active),
    created_at: user.created_at,
  };
}

const AuthController = {
  async register(req, res, next) {
    try {
      const full_name = String(req.body.full_name || '').trim();
      const email = String(req.body.email || '').trim().toLowerCase();
      const password = String(req.body.password || '');
      const job_title = String(req.body.job_title || '').trim();

      if (full_name.length < 2) {
        throw new AppError('Full name must be at least 2 characters.', 400);
      }
      if (!isValidEmail(email)) {
        throw new AppError('Please provide a valid email address.', 400);
      }
      if (!isStrongPassword(password)) {
        throw new AppError('Password must be at least 8 characters and include a letter and a number.', 400);
      }

      const existing = await UserModel.findByEmail(email);
      if (existing) {
        throw new AppError('An account with this email already exists.', 409);
      }

      const roleId = await UserModel.findRoleIdByName('user');
      if (!roleId) {
        throw new AppError('Default user role is missing. Please run database/schema.sql.', 500);
      }

      const password_hash = await bcrypt.hash(password, 12);
      const user = await UserModel.create({
        role_id: roleId,
        full_name,
        email,
        password_hash,
        job_title: job_title || null,
      });

      const token = signToken(user);
      return res.status(201).json({
        message: 'Registration successful.',
        token,
        user: sanitizeUser(user),
      });
    } catch (err) {
      return next(err);
    }
  },

  async login(req, res, next) {
    try {
      const email = String(req.body.email || '').trim().toLowerCase();
      const password = String(req.body.password || '');

      if (!isValidEmail(email) || !password) {
        throw new AppError('Email and password are required.', 400);
      }

      const user = await UserModel.findByEmail(email);
      if (!user) {
        throw new AppError('Invalid email or password.', 401);
      }

      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        throw new AppError('Invalid email or password.', 401);
      }

      if (!user.is_active) {
        throw new AppError('Your account has been disabled. Contact an administrator.', 403);
      }

      await UserModel.updateLastLogin(user.id);
      const token = signToken(user);

      return res.json({
        message: 'Login successful.',
        token,
        user: sanitizeUser(user),
      });
    } catch (err) {
      return next(err);
    }
  },

  async forgotPassword(req, res, next) {
    try {
      const email = String(req.body.email || '').trim().toLowerCase();
      if (!isValidEmail(email)) {
        throw new AppError('Please provide a valid email address.', 400);
      }

      const genericMessage =
        'If an account exists for that email, a password reset link has been sent.';
      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.json({ message: genericMessage });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

      await UserModel.setResetToken(user.id, tokenHash, expiresAt);

      const resetUrl = `${config.frontendUrl}/reset-password/${rawToken}`;
      const mailResult = await sendPasswordResetEmail({
        to: user.email,
        name: user.full_name,
        resetUrl,
      });

      return res.json({
        message: genericMessage,
        ...(mailResult.devUrl ? { devResetUrl: mailResult.devUrl } : {}),
      });
    } catch (err) {
      return next(err);
    }
  },

  async resetPassword(req, res, next) {
    try {
      const token = String(req.body.token || '').trim();
      const password = String(req.body.password || '');

      if (!token) {
        throw new AppError('Reset token is required.', 400);
      }
      if (!isStrongPassword(password)) {
        throw new AppError('Password must be at least 8 characters and include a letter and a number.', 400);
      }

      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const user = await UserModel.findByResetToken(tokenHash);
      if (!user) {
        throw new AppError('Invalid or expired password reset link.', 400);
      }

      const password_hash = await bcrypt.hash(password, 12);
      await UserModel.clearResetTokenAndUpdatePassword(user.id, password_hash);

      return res.json({ message: 'Your password has been reset. Please log in.' });
    } catch (err) {
      return next(err);
    }
  },

  async logout(_req, res) {
    return res.json({ message: 'Logged out successfully.' });
  },

  async getMe(req, res) {
    return res.json({ user: sanitizeUser(req.user) });
  },

  async updateProfile(req, res, next) {
    try {
      const full_name = String(req.body.full_name || '').trim();
      const job_title = String(req.body.job_title || '').trim();
      const bio = String(req.body.bio || '').trim();

      if (full_name.length < 2) {
        throw new AppError('Full name must be at least 2 characters.', 400);
      }

      const updated = await UserModel.updateProfile(req.user.id, {
        full_name,
        job_title: job_title || null,
        bio: bio || null,
      });

      return res.json({ message: 'Profile updated.', user: sanitizeUser(updated) });
    } catch (err) {
      return next(err);
    }
  },

  async changePassword(req, res, next) {
    try {
      const currentPassword = String(req.body.current_password || '');
      const newPassword = String(req.body.new_password || '');

      if (!currentPassword) {
        throw new AppError('Current password is required.', 400);
      }
      if (!isStrongPassword(newPassword)) {
        throw new AppError('New password must be at least 8 characters with letters and numbers.', 400);
      }

      const user = await UserModel.findByIdWithPassword(req.user.id);
      const valid = await bcrypt.compare(currentPassword, user.password_hash);
      if (!valid) {
        throw new AppError('Current password is incorrect.', 400);
      }

      const password_hash = await bcrypt.hash(newPassword, 12);
      await UserModel.updatePassword(req.user.id, password_hash);

      return res.json({ message: 'Password updated successfully.' });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = AuthController;
