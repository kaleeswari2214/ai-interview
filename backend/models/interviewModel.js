const { pool } = require('../config/db');
const { parseJsonField } = require('../utils/jsonUtils');

function formatEvaluationRow(row) {
  if (!row) return null;
  return {
    id: row.eval_id ?? row.id,
    answer_id: row.answer_id,
    question_id: row.question_id,
    overall_score: Number(row.overall_score),
    technical_knowledge_score: Number(row.technical_knowledge_score),
    answer_relevance_score: Number(row.answer_relevance_score),
    clarity_score: Number(row.clarity_score),
    correctness_feedback: row.correctness_feedback,
    technical_accuracy_feedback: row.technical_accuracy_feedback,
    communication_feedback: row.communication_feedback,
    what_you_did_well: parseJsonField(row.what_you_did_well, []),
    what_you_missed: parseJsonField(row.what_you_missed, []),
    areas_to_improve: parseJsonField(row.areas_to_improve, []),
    improved_answer: row.improved_answer,
    recommended_topics: parseJsonField(row.recommended_topics, []),
    ai_provider: row.ai_provider,
    ai_model: row.ai_model,
    created_at: row.eval_created_at ?? row.created_at,
  };
}

const InterviewModel = {
  async create({ user_id, job_role, experience_level, category, difficulty, total_questions }) {
    const [result] = await pool.execute(
      `INSERT INTO interviews
       (user_id, job_role, experience_level, category, difficulty, total_questions, status)
       VALUES (?, ?, ?, ?, ?, ?, 'in_progress')`,
      [user_id, job_role, experience_level, category, difficulty, total_questions]
    );
    return this.findById(result.insertId);
  },

  async getPreviouslyAskedQuestions(userId, jobRole, category, limit = 40) {
    const [rows] = await pool.query(
      `SELECT DISTINCT q.question_text
       FROM interview_questions q
       INNER JOIN interviews i ON i.id = q.interview_id
       WHERE i.user_id = ? AND (i.job_role = ? OR i.category = ?)
       ORDER BY q.id DESC
       LIMIT ?`,
      [userId, jobRole, category, Number(limit)]
    );
    return rows.map((r) => r.question_text);
  },

  async listQuestionBank(userId, { search, job_role, category, difficulty, page = 1, limit = 20 }) {
    const conditions = ['i.user_id = ?'];
    const params = [userId];

    if (search) {
      conditions.push('(q.question_text LIKE ? OR q.topic_tag LIKE ? OR i.job_role LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (job_role) {
      conditions.push('i.job_role = ?');
      params.push(job_role);
    }
    if (category) {
      conditions.push('i.category = ?');
      params.push(category);
    }
    if (difficulty) {
      conditions.push('i.difficulty = ?');
      params.push(difficulty);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const safeLimit = Math.max(1, Math.min(50, Number(limit) || 20));
    const safePage = Math.max(1, Number(page) || 1);
    const offset = (safePage - 1) * safeLimit;

    const [rows] = await pool.query(
      `SELECT
         q.id, q.interview_id, q.question_number, q.question_text, q.topic_tag,
         q.question_type, q.created_at,
         i.job_role, i.category, i.difficulty, i.status AS interview_status,
         a.answer_text AS user_answer,
         e.overall_score AS score
       FROM interview_questions q
       INNER JOIN interviews i ON i.id = q.interview_id
       LEFT JOIN user_answers a ON a.question_id = q.id
       LEFT JOIN answer_evaluations e ON e.question_id = q.id
       ${where}
       ORDER BY q.created_at DESC, q.id DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    );

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM interview_questions q
       INNER JOIN interviews i ON i.id = q.interview_id
       ${where}`,
      params
    );

    return {
      questions: rows.map((r) => ({
        ...r,
        score: r.score !== null && r.score !== undefined ? Number(r.score) : null,
      })),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: Number(countRow.total || 0),
        totalPages: Math.max(1, Math.ceil(Number(countRow.total || 0) / safeLimit)),
      },
    };
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT i.*, u.full_name AS candidate_name, u.email AS candidate_email
       FROM interviews i
       INNER JOIN users u ON u.id = i.user_id
       WHERE i.id = ?
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async listByUser(userId, { search, status, category, difficulty, page = 1, limit = 10 }) {
    const conditions = ['i.user_id = ?'];
    const params = [userId];

    if (search) {
      conditions.push('(i.job_role LIKE ? OR i.category LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) {
      conditions.push('i.status = ?');
      params.push(status);
    }
    if (category) {
      conditions.push('i.category = ?');
      params.push(category);
    }
    if (difficulty) {
      conditions.push('i.difficulty = ?');
      params.push(difficulty);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const safeLimit = Math.max(1, Math.min(50, Number(limit) || 10));
    const safePage = Math.max(1, Number(page) || 1);
    const offset = (safePage - 1) * safeLimit;

    const [rows] = await pool.query(
      `SELECT i.*, COUNT(ua.id) AS answered_count
       FROM interviews i
       LEFT JOIN user_answers ua ON ua.interview_id = i.id
       ${where}
       GROUP BY i.id
       ORDER BY i.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    );

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM interviews i ${where}`,
      params
    );

    return {
      interviews: rows.map((r) => ({
        ...r,
        final_score: r.final_score !== null ? Number(r.final_score) : null,
        answered_count: Number(r.answered_count || 0),
      })),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: Number(countRow.total || 0),
        totalPages: Math.max(1, Math.ceil(Number(countRow.total || 0) / safeLimit)),
      },
    };
  },

  async listAllForAdmin({ search, limit = 50, offset = 0 }) {
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(i.job_role LIKE ? OR i.category LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT i.*, u.full_name AS user_name, u.email AS user_email
       FROM interviews i
       INNER JOIN users u ON u.id = i.user_id
       ${where}
       ORDER BY i.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    return rows.map((r) => ({
      ...r,
      final_score: r.final_score !== null ? Number(r.final_score) : null,
    }));
  },

  async addQuestion({
    interview_id,
    question_number,
    question_text,
    question_type = 'initial',
    parent_question_id = null,
    topic_tag = null,
    correct_answer = null,
  }) {
    const [result] = await pool.execute(
      `INSERT INTO interview_questions
       (interview_id, question_number, question_text, question_type, parent_question_id, topic_tag, correct_answer)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        interview_id,
        question_number,
        question_text,
        question_type,
        parent_question_id,
        topic_tag,
        correct_answer,
      ]
    );
    const [rows] = await pool.execute(
      'SELECT id, interview_id, question_number, question_text, question_type, parent_question_id, topic_tag, created_at FROM interview_questions WHERE id = ?',
      [result.insertId]
    );
    return rows[0];
  },

  async addQuestionsBulk(interviewId, questionsList) {
    const created = [];
    for (let i = 0; i < questionsList.length; i++) {
      const q = questionsList[i];
      const inserted = await this.addQuestion({
        interview_id: interviewId,
        question_number: i + 1,
        question_text: q.question_text,
        question_type: 'initial',
        parent_question_id: null,
        topic_tag: q.topic_tag || null,
        correct_answer: q.correct_answer || null,
      });
      created.push(inserted);
    }
    return created;
  },

  async updateCorrectAnswer(questionId, correctAnswer) {
    await pool.execute(
      'UPDATE interview_questions SET correct_answer = ? WHERE id = ?',
      [correctAnswer, questionId]
    );
  },

  async findQuestionById(questionId, interviewId) {
    const [rows] = await pool.execute(
      `SELECT * FROM interview_questions WHERE id = ? AND interview_id = ? LIMIT 1`,
      [questionId, interviewId]
    );
    return rows[0] || null;
  },

  async findQuestionByNumber(interviewId, questionNumber) {
    const [rows] = await pool.execute(
      `SELECT * FROM interview_questions WHERE interview_id = ? AND question_number = ? LIMIT 1`,
      [interviewId, questionNumber]
    );
    return rows[0] || null;
  },

  async getQuestionsWithDetails(interviewId, { includeCorrectAnswer = false } = {}) {
    const [rows] = await pool.execute(
      `SELECT
         q.id, q.interview_id, q.question_number, q.question_text,
         q.question_type, q.parent_question_id, q.topic_tag, q.correct_answer, q.created_at,
         a.id AS answer_id, a.answer_text, a.input_mode, a.time_spent_seconds, a.submitted_at,
         e.id AS eval_id, e.overall_score, e.technical_knowledge_score,
         e.answer_relevance_score, e.clarity_score, e.correctness_feedback,
         e.technical_accuracy_feedback, e.communication_feedback,
         e.what_you_did_well, e.what_you_missed, e.areas_to_improve,
         e.improved_answer, e.recommended_topics, e.ai_provider, e.ai_model,
         e.created_at AS eval_created_at
       FROM interview_questions q
       LEFT JOIN user_answers a ON a.question_id = q.id
       LEFT JOIN answer_evaluations e ON e.answer_id = a.id
       WHERE q.interview_id = ?
       ORDER BY q.question_number ASC`,
      [interviewId]
    );

    return rows.map((row) => ({
      id: row.id,
      interview_id: row.interview_id,
      question_number: row.question_number,
      question_text: row.question_text,
      question_type: row.question_type,
      parent_question_id: row.parent_question_id,
      topic_tag: row.topic_tag,
      ...(includeCorrectAnswer ? { correct_answer: row.correct_answer || null } : {}),
      created_at: row.created_at,
      answer: row.answer_id
        ? {
            id: row.answer_id,
            answer_text: row.answer_text,
            input_mode: row.input_mode,
            time_spent_seconds: row.time_spent_seconds,
            submitted_at: row.submitted_at,
          }
        : null,
      evaluation: row.eval_id ? formatEvaluationRow(row) : null,
    }));
  },

  async saveAnswer({ interview_id, question_id, user_id, answer_text, input_mode, time_spent_seconds }) {
    await pool.execute(
      `INSERT INTO user_answers
       (interview_id, question_id, user_id, answer_text, input_mode, time_spent_seconds, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         answer_text = VALUES(answer_text),
         input_mode = VALUES(input_mode),
         time_spent_seconds = VALUES(time_spent_seconds),
         submitted_at = NOW()`,
      [interview_id, question_id, user_id, answer_text, input_mode, time_spent_seconds]
    );
    return this.findAnswerByQuestionId(question_id);
  },

  async findAnswerByQuestionId(questionId) {
    const [rows] = await pool.execute('SELECT * FROM user_answers WHERE question_id = ? LIMIT 1', [
      questionId,
    ]);
    return rows[0] || null;
  },

  async saveEvaluation(payload) {
    await pool.execute(
      `INSERT INTO answer_evaluations
       (answer_id, question_id, interview_id, overall_score, technical_knowledge_score,
        answer_relevance_score, clarity_score, correctness_feedback,
        technical_accuracy_feedback, communication_feedback,
        what_you_did_well, what_you_missed, areas_to_improve,
        improved_answer, recommended_topics, ai_provider, ai_model)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         overall_score = VALUES(overall_score),
         technical_knowledge_score = VALUES(technical_knowledge_score),
         answer_relevance_score = VALUES(answer_relevance_score),
         clarity_score = VALUES(clarity_score),
         correctness_feedback = VALUES(correctness_feedback),
         technical_accuracy_feedback = VALUES(technical_accuracy_feedback),
         communication_feedback = VALUES(communication_feedback),
         what_you_did_well = VALUES(what_you_did_well),
         what_you_missed = VALUES(what_you_missed),
         areas_to_improve = VALUES(areas_to_improve),
         improved_answer = VALUES(improved_answer),
         recommended_topics = VALUES(recommended_topics),
         ai_provider = VALUES(ai_provider),
         ai_model = VALUES(ai_model)`,
      [
        payload.answer_id,
        payload.question_id,
        payload.interview_id,
        payload.overall_score,
        payload.technical_knowledge_score,
        payload.answer_relevance_score,
        payload.clarity_score,
        payload.correctness_feedback,
        payload.technical_accuracy_feedback,
        payload.communication_feedback,
        JSON.stringify(payload.what_you_did_well),
        JSON.stringify(payload.what_you_missed),
        JSON.stringify(payload.areas_to_improve),
        payload.improved_answer,
        JSON.stringify(payload.recommended_topics),
        payload.ai_provider,
        payload.ai_model,
      ]
    );
    const [rows] = await pool.execute('SELECT * FROM answer_evaluations WHERE question_id = ? LIMIT 1', [
      payload.question_id,
    ]);
    return formatEvaluationRow(rows[0]);
  },

  async updateProgress(interviewId, { duration_seconds, current_question_index }) {
    const fields = [];
    const params = [];
    if (duration_seconds !== undefined && Number.isFinite(Number(duration_seconds))) {
      fields.push('duration_seconds = GREATEST(duration_seconds, ?)');
      params.push(Math.max(0, Math.floor(Number(duration_seconds))));
    }
    if (current_question_index !== undefined && Number.isFinite(Number(current_question_index))) {
      fields.push('current_question_index = ?');
      params.push(Math.max(1, Math.floor(Number(current_question_index))));
    }
    if (!fields.length) return;
    params.push(interviewId);
    await pool.execute(`UPDATE interviews SET ${fields.join(', ')} WHERE id = ?`, params);
  },

  async markCompleted(interviewId, { final_score, duration_seconds }) {
    await pool.execute(
      `UPDATE interviews
       SET status = 'completed',
           final_score = ?,
           duration_seconds = GREATEST(duration_seconds, ?),
           completed_at = NOW()
       WHERE id = ?`,
      [final_score, Math.max(0, Math.floor(Number(duration_seconds) || 0)), interviewId]
    );
    return this.findById(interviewId);
  },

  async deleteById(id) {
    const [result] = await pool.execute('DELETE FROM interviews WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },
};

module.exports = InterviewModel;
