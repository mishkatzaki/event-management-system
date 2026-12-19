const nodemailer = require('nodemailer');

async function sendEmail(to, subject, text) {
  if (!process.env.SMTP_URL) return false;

  try {
    await nodemailer.createTransport(process.env.SMTP_URL).sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text
    });
    return true;
  } catch (error) {
    console.error('Email failed:', error.message);
    return false;
  }
}

module.exports = sendEmail;
