const { pool } = require('../config/db');
const UserModel = require('../models/userModel');
const InterviewModel = require('../models/interviewModel');
const { AppError } = require('../middleware/errorMiddleware');
const { parsePositiveInt } = require('../middleware/validateMiddleware');

const AdminController = {
  async getStats(_req, res, next) {
    try {
      const [[userStats]] = await pool.execute(
        `SELECT
           COUNT(*) AS totalUsers,
           SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activeUsers
         FROM users`
      );

      const [[interviewStats]] = await pool.execute(
        `SELECT
           COUNT(*) AS totalInterviews,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedInterviews,
           AVG(CASE WHEN status = 'completed' THEN final_score ELSE NULL END) AS averageScore
         FROM interviews`
      );

      const [interviewsByRole] = await pool.execute(
        `SELECT job_role, COUNT(*) AS count
         FROM interviews
         GROUP BY job_role
         ORDER BY count DESC
         LIMIT 10`
      );

      const [interviewsByCategory] = await pool.execute(
        `SELECT category, COUNT(*) AS count
         FROM interviews
         GROUP BY category
         ORDER BY count DESC`
      );

      return res.json({
        summary: {
          totalUsers: Number(userStats.totalUsers || 0),
          activeUsers: Number(userStats.activeUsers || 0),
          totalInterviews: Number(interviewStats.totalInterviews || 0),
          completedInterviews: Number(interviewStats.completedInterviews || 0),
          averageScore:
            interviewStats.averageScore !== null ? Number(interviewStats.averageScore) : 0,
        },
        interviewsByRole: interviewsByRole.map((r) => ({ ...r, count: Number(r.count) })),
        interviewsByCategory: interviewsByCategory.map((c) => ({ ...c, count: Number(c.count) })),
      });
    } catch (err) {
      return next(err);
    }
  },

  async listUsers(req, res, next) {
    try {
      const search = req.query.search ? String(req.query.search).trim() : '';
      const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 50));
      const offset = Math.max(0, Number(req.query.offset) || 0);
      const data = await UserModel.listForAdmin({ search, limit, offset });
      return res.json(data);
    } catch (err) {
      return next(err);
    }
  },

  async updateUserStatus(req, res, next) {
    try {
      const userId = parsePositiveInt(req.params.id);
      if (!userId) throw new AppError('Invalid user ID.', 400);
      if (userId === req.user.id) {
        throw new AppError('You cannot disable your own admin account.', 400);
      }

      const existing = await UserModel.findById(userId);
      if (!existing) throw new AppError('User not found.', 404);

      const updated = await UserModel.updateStatus(userId, Boolean(req.body.is_active));
      return res.json({ message: 'User status updated.', user: updated });
    } catch (err) {
      return next(err);
    }
  },

  async updateUserRole(req, res, next) {
    try {
      const userId = parsePositiveInt(req.params.id);
      if (!userId) throw new AppError('Invalid user ID.', 400);
      if (userId === req.user.id) {
        throw new AppError('You cannot change your own role.', 400);
      }

      const roleName = String(req.body.role || '').trim().toLowerCase();
      if (!['user', 'admin'].includes(roleName)) {
        throw new AppError('Role must be either "user" or "admin".', 400);
      }

      const roleId = await UserModel.findRoleIdByName(roleName);
      if (!roleId) throw new AppError('Role not found in database.', 500);

      const updated = await UserModel.updateRole(userId, roleId);
      if (!updated) throw new AppError('User not found.', 404);

      return res.json({ message: 'User role updated.', user: updated });
    } catch (err) {
      return next(err);
    }
  },

  async deleteUser(req, res, next) {
    try {
      const userId = parsePositiveInt(req.params.id);
      if (!userId) throw new AppError('Invalid user ID.', 400);
      if (userId === req.user.id) {
        throw new AppError('You cannot delete your own admin account.', 400);
      }

      const deleted = await UserModel.deleteById(userId);
      if (!deleted) throw new AppError('User not found.', 404);

      return res.json({ message: 'User deleted successfully.' });
    } catch (err) {
      return next(err);
    }
  },

  async listInterviews(req, res, next) {
    try {
      const search = req.query.search ? String(req.query.search).trim() : '';
      const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 50));
      const offset = Math.max(0, Number(req.query.offset) || 0);
      const interviews = await InterviewModel.listAllForAdmin({ search, limit, offset });
      return res.json({ interviews });
    } catch (err) {
      return next(err);
    }
  },

  async deleteInterview(req, res, next) {
    try {
      const interviewId = parsePositiveInt(req.params.id);
      if (!interviewId) throw new AppError('Invalid interview ID.', 400);

      const deleted = await InterviewModel.deleteById(interviewId);
      if (!deleted) throw new AppError('Interview not found.', 404);

      return res.json({ message: 'Interview deleted successfully.' });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = AdminController;
