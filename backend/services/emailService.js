const nodemailer = require('nodemailer');
const { config } = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!config.smtp.host || !config.smtp.user) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transporter;
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const mailer = getTransporter();
  if (!mailer) {
    if (config.nodeEnv !== 'production') {
      console.log(`[DEV PASSWORD RESET] To: ${to} | Link: ${resetUrl}`);
    }
    return { delivered: false, devUrl: config.nodeEnv !== 'production' ? resetUrl : null };
  }

  await mailer.sendMail({
    from: config.smtp.from,
    to,
    subject: 'Reset your IntervIQ AI password',
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        <p>Hi ${name},</p>
        <p>Click the button below to reset your IntervIQ AI account password. This link expires in 30 minutes.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background:#2563eb;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color:#64748b;font-size:13px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true, devUrl: null };
}

module.exports = { sendPasswordResetEmail };
