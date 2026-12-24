/**
 * Creates or promotes the initial admin account using values from backend/.env.
 * Usage: npm run seed:admin
 */
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const { pool } = require('../config/db');
const UserModel = require('../models/userModel');

async function seedAdmin() {
  const name = (process.env.ADMIN_NAME || 'Platform Admin').trim();
  const email = (process.env.ADMIN_EMAIL || 'admin@interviq.local').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (password.length < 8) {
    console.error('ADMIN_PASSWORD must be at least 8 characters in backend/.env');
    process.exit(1);
  }

  const adminRoleId = await UserModel.findRoleIdByName('admin');
  if (!adminRoleId) {
    console.error('Admin role not found. Import database/schema.sql first.');
    process.exit(1);
  }

  const existing = await UserModel.findByEmail(email);
  if (existing) {
    await UserModel.updateRole(existing.id, adminRoleId);
    console.log(`Existing user ${email} promoted to admin.`);
  } else {
    const hash = await bcrypt.hash(password, 12);
    await UserModel.create({
      role_id: adminRoleId,
      full_name: name,
      email,
      password_hash: hash,
      job_title: 'Platform Administrator',
    });
    console.log(`Admin account created for ${email}.`);
  }

  await pool.end();
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err.message);
  process.exit(1);
});
