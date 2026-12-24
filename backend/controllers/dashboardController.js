const { pool } = require('../config/db');

const DashboardController = {
  async getStats(req, res, next) {
    try {
      const userId = req.user.id;

      const [[summary]] = await pool.execute(
        `SELECT
           COUNT(*) AS totalInterviews,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedInterviews,
           SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS inProgressInterviews,
           AVG(CASE WHEN status = 'completed' THEN final_score ELSE NULL END) AS averageScore,
           MAX(CASE WHEN status = 'completed' THEN final_score ELSE NULL END) AS bestPerformance
         FROM interviews
         WHERE user_id = ?`,
        [userId]
      );

      const [[bestRow]] = await pool.execute(
        `SELECT job_role, category, final_score
         FROM interviews
         WHERE user_id = ? AND status = 'completed' AND final_score IS NOT NULL
         ORDER BY final_score DESC, completed_at DESC
         LIMIT 1`,
        [userId]
      );

      const [scoreTrend] = await pool.execute(
        `SELECT id, job_role, category, final_score AS score, COALESCE(completed_at, created_at) AS date
         FROM interviews
         WHERE user_id = ? AND status = 'completed' AND final_score IS NOT NULL
         ORDER BY COALESCE(completed_at, created_at) ASC
         LIMIT 15`,
        [userId]
      );

      const [categoryBreakdown] = await pool.execute(
        `SELECT category, COUNT(*) AS count, AVG(final_score) AS avg_score
         FROM interviews
         WHERE user_id = ? AND status = 'completed' AND final_score IS NOT NULL
         GROUP BY category
         ORDER BY avg_score DESC`,
        [userId]
      );

      const [recentHistory] = await pool.execute(
        `SELECT id, job_role, category, difficulty, experience_level, total_questions,
                status, final_score, created_at, completed_at
         FROM interviews
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 6`,
        [userId]
      );

      return res.json({
        stats: {
          totalInterviews: Number(summary.totalInterviews || 0),
          completedInterviews: Number(summary.completedInterviews || 0),
          inProgressInterviews: Number(summary.inProgressInterviews || 0),
          averageScore: summary.averageScore !== null ? Number(summary.averageScore) : 0,
          bestPerformance:
            summary.bestPerformance !== null ? Number(summary.bestPerformance) : null,
          bestRole: bestRow ? `${bestRow.job_role}` : null,
        },
        scoreTrend: scoreTrend.map((r) => ({ ...r, score: Number(r.score) })),
        categoryBreakdown: categoryBreakdown.map((c) => ({
          ...c,
          count: Number(c.count),
          avg_score: Number(c.avg_score),
        })),
        recentHistory: recentHistory.map((h) => ({
          ...h,
          final_score: h.final_score !== null ? Number(h.final_score) : null,
        })),
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = DashboardController;
