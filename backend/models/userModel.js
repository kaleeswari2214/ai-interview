const { pool } = require('../config/db');

const UserModel = {
  async findRoleIdByName(roleName) {
    const [rows] = await pool.execute('SELECT id FROM roles WHERE name = ? LIMIT 1', [roleName]);
    return rows[0]?.id || null;
  },

  async findByEmail(email) {
    const [rows] = await pool.execute(
      `SELECT u.*, r.name AS role
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE u.email = ?
       LIMIT 1`,
      [email.toLowerCase()]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT u.id, u.role_id, r.name AS role, u.full_name, u.email, u.avatar_url,
              u.job_title, u.bio, u.is_active, u.last_login_at, u.created_at, u.updated_at
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE u.id = ?
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findByIdWithPassword(id) {
    const [rows] = await pool.execute(
      `SELECT u.*, r.name AS role
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE u.id = ?
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async create({ role_id, full_name, email, password_hash, job_title = null }) {
    const [result] = await pool.execute(
      `INSERT INTO users (role_id, full_name, email, password_hash, job_title)
       VALUES (?, ?, ?, ?, ?)`,
      [role_id, full_name, email.toLowerCase(), password_hash, job_title || null]
    );
    return this.findById(result.insertId);
  },

  async updateLastLogin(id) {
    await pool.execute('UPDATE users SET last_login_at = NOW() WHERE id = ?', [id]);
  },

  async updateProfile(id, { full_name, job_title, bio }) {
    await pool.execute(
      `UPDATE users
       SET full_name = ?, job_title = ?, bio = ?
       WHERE id = ?`,
      [full_name, job_title || null, bio || null, id]
    );
    return this.findById(id);
  },

  async updatePassword(id, password_hash) {
    await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash, id]);
  },

  async setResetToken(id, tokenHash, expiresAt) {
    await pool.execute(
      `UPDATE users
       SET reset_password_token = ?, reset_password_expires = ?
       WHERE id = ?`,
      [tokenHash, expiresAt, id]
    );
  },

  async findByResetToken(tokenHash) {
    const [rows] = await pool.execute(
      `SELECT * FROM users
       WHERE reset_password_token = ? AND reset_password_expires > NOW()
       LIMIT 1`,
      [tokenHash]
    );
    return rows[0] || null;
  },

  async clearResetTokenAndUpdatePassword(id, password_hash) {
    await pool.execute(
      `UPDATE users
       SET password_hash = ?, reset_password_token = NULL, reset_password_expires = NULL
       WHERE id = ?`,
      [password_hash, id]
    );
  },

  async listForAdmin({ search, limit = 50, offset = 0 }) {
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(u.full_name LIKE ? OR u.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, r.name AS role, u.job_title, u.is_active,
              u.last_login_at, u.created_at,
              COUNT(i.id) AS interview_count,
              AVG(CASE WHEN i.status = 'completed' THEN i.final_score ELSE NULL END) AS avg_score
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN interviews i ON i.user_id = u.id
       ${where}
       GROUP BY u.id
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM users u ${where}`,
      params
    );

    return { users: rows, total: countRow.total };
  },

  async updateStatus(id, is_active) {
    await pool.execute('UPDATE users SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    return this.findById(id);
  },

  async updateRole(id, role_id) {
    await pool.execute('UPDATE users SET role_id = ? WHERE id = ?', [role_id, id]);
    return this.findById(id);
  },

  async deleteById(id) {
    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },
};

module.exports = UserModel;
