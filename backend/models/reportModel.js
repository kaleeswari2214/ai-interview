const { pool } = require('../config/db');
const { parseJsonField } = require('../utils/jsonUtils');

function formatReport(row) {
  if (!row) return null;
  return {
    id: row.id,
    interview_id: row.interview_id,
    user_id: row.user_id,
    total_score: Number(row.total_score),
    max_score: Number(row.max_score),
    overall_percentage: Number(row.overall_percentage),
    answered_count: Number(row.answered_count),
    strong_areas: parseJsonField(row.strong_areas, []),
    weak_areas: parseJsonField(row.weak_areas, []),
    ai_recommendations: parseJsonField(row.ai_recommendations, []),
    summary_text: row.summary_text,
    readiness_level: row.readiness_level,
    generated_at: row.generated_at,
  };
}

const ReportModel = {
  async findByInterviewId(interviewId) {
    const [rows] = await pool.execute(
      'SELECT * FROM interview_reports WHERE interview_id = ? LIMIT 1',
      [interviewId]
    );
    return formatReport(rows[0]);
  },

  async upsert(payload) {
    await pool.execute(
      `INSERT INTO interview_reports
       (interview_id, user_id, total_score, max_score, overall_percentage, answered_count,
        strong_areas, weak_areas, ai_recommendations, summary_text, readiness_level, generated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         total_score = VALUES(total_score),
         max_score = VALUES(max_score),
         overall_percentage = VALUES(overall_percentage),
         answered_count = VALUES(answered_count),
         strong_areas = VALUES(strong_areas),
         weak_areas = VALUES(weak_areas),
         ai_recommendations = VALUES(ai_recommendations),
         summary_text = VALUES(summary_text),
         readiness_level = VALUES(readiness_level),
         generated_at = NOW()`,
      [
        payload.interview_id,
        payload.user_id,
        payload.total_score,
        payload.max_score,
        payload.overall_percentage,
        payload.answered_count,
        JSON.stringify(payload.strong_areas),
        JSON.stringify(payload.weak_areas),
        JSON.stringify(payload.ai_recommendations),
        payload.summary_text,
        payload.readiness_level,
      ]
    );
    return this.findByInterviewId(payload.interview_id);
  },
};

module.exports = ReportModel;
