const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[_\-/?.,$*])[A-Za-z\d_\-/?.,$*]{8,25}$/;

let cachedAccessToken = null;
let tokenExpiresAt = 0;

async function getGmailAccessToken() {
  const now = Date.now();
  if (cachedAccessToken && now < tokenExpiresAt - 60 * 1000) {
    return cachedAccessToken;
  }

  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Gmail OAuth token error (${tokenRes.status}): ${errText}`);
  }

  const data = await tokenRes.json();
  if (!data.access_token) {
    throw new Error('Gmail OAuth response missing access_token');
  }

  cachedAccessToken = data.access_token;
  tokenExpiresAt = now + (data.expires_in || 3600) * 1000;
  return cachedAccessToken;
}

function encodeBase64Url(str) {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function encodeUtf8Subject(subject) {
  return `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
}

function buildOtpHtml(code) {
  return `
    <div style="font-family: Arial, sans-serif; padding: 20px; background: #050c1b; color: #f8fafc; border-radius: 12px;">
      <h2 style="margin: 0 0 10px;">EDU BASE</h2>
      <p style="margin: 0 0 16px; color: #94a3b8;">Your 6-digit verification code (valid for 60 seconds):</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #38bdf8;">${code}</div>
    </div>
  `;
}

async function sendViaGmailApi(to, code, subject) {
  const user = process.env.GMAIL_USER;
  const accessToken = await getGmailAccessToken();

  if (!user || !accessToken) return false;

  const senderName = process.env.GMAIL_SENDER_NAME || process.env.BREVO_SENDER_NAME || 'EDU BASE';
  const html = buildOtpHtml(code);

  const rawMessage = [
    `From: "${senderName}" <${user}>`,
    `To: ${to}`,
    `Subject: ${encodeUtf8Subject(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    '',
    html
  ].join('\r\n');

  const sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw: encodeBase64Url(rawMessage) })
  });

  if (!sendRes.ok) {
    const errText = await sendRes.text();
    throw new Error(`Gmail API send error (${sendRes.status}): ${errText}`);
  }

  return true;
}

async function sendViaBrevoApi(to, code, subject) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL || process.env.GMAIL_USER;
  const senderName = process.env.BREVO_SENDER_NAME || 'EDU BASE';

  if (!apiKey || !senderEmail) return false;

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to }],
      subject,
      textContent: `EDU BASE tasdiqlash kodi: ${code} (60 soniya amal qiladi)`,
      htmlContent: buildOtpHtml(code)
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${errText}`);
  }

  return true;
}

async function sendOtpEmail(to, code, subject) {
  if (await sendViaGmailApi(to, code, subject)) return;
  if (await sendViaBrevoApi(to, code, subject)) return;

  throw new Error(
    'No email provider configured: set GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN (or BREVO_API_KEY)'
  );
}

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      const remainingMs = user.lockUntil.getTime() - Date.now();
      return res.status(429).json({
        message: 'Too many failed attempts. Try again later.',
        lockUntil: user.lockUntil.getTime(),
        remainingMs
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      user.failedAttempts += 1;

      if (user.failedAttempts >= 3) {
        user.lockLevel += 1;
        user.failedAttempts = 0;
        const lockMinutes = user.lockLevel * 10;
        user.lockUntil = new Date(Date.now() + lockMinutes * 60 * 1000);
        await user.save();

        return res.status(429).json({
          message: `Account locked for ${lockMinutes} minutes`,
          lockUntil: user.lockUntil.getTime(),
          remainingMs: lockMinutes * 60 * 1000
        });
      }

      const attemptsLeft = 3 - user.failedAttempts;
      await user.save();
      return res.status(400).json({
        message: `Invalid password. ${attemptsLeft} attempt(s) left.`
      });
    }

    user.failedAttempts = 0;
    user.lockLevel = 0;
    user.lockUntil = null;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, email: user.email });
  } catch (err) {
    console.error('login 500 error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/register/send-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !emailRegex.test(email)) {
      console.error('register/send-otp 400: Invalid email ->', email);
      return res.status(400).json({ message: 'Enter a valid email address' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing && existing.password && existing.password !== 'PENDING') {
      console.error('register/send-otp 400: Already registered ->', email);
      return res.status(400).json({ message: 'This email is already registered' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpExpires = new Date(Date.now() + 60 * 1000);

    await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      { email: email.toLowerCase(), password: existing?.password || 'PENDING', otp, otpExpires },
      { upsert: true, returnDocument: 'after' }
    );

    await sendOtpEmail(email, otp, 'Registration Verification Code');
    res.json({ message: 'Verification code sent to your email' });
  } catch (err) {
    console.error('register/send-otp 500 error:', err);
    res.status(500).json({ message: 'Failed to send code' });
  }
});

router.post('/register/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const cleanOtp = String(otp ?? req.body.code ?? '').trim();
    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || user.otp !== cleanOtp) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }
    if (!user.otpExpires || user.otpExpires.getTime() < Date.now()) {
      return res.status(400).json({ message: 'Verification code has expired' });
    }
    res.json({ message: 'Code verified' });
  } catch (err) {
    console.error('register/verify-otp 500 error:', err);
    res.status(500).json({ message: 'Verification error' });
  }
});

router.post('/register/complete', async (req, res) => {
  try {
    const { email, password, confirmPassword } = req.body;
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }
    if (!passRegex.test(password)) {
      return res.status(400).json({ message: 'Password does not meet security requirements' });
    }

    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || !user.otp) {
      return res.status(400).json({ message: 'Verify your email code first' });
    }

    user.password = await bcrypt.hash(password, 10);
    user.otp = null;
    user.otpExpires = null;
    user.failedAttempts = 0;
    user.lockLevel = 0;
    user.lockUntil = null;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, email: user.email });
  } catch (err) {
    console.error('register/complete 500 error:', err);
    res.status(500).json({ message: 'Registration failed' });
  }
});

router.post('/reset/send-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.password === 'PENDING') {
      return res.status(404).json({ message: 'Account not found' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    user.otp = otp;
    user.otpExpires = new Date(Date.now() + 60 * 1000);
    await user.save();

    await sendOtpEmail(email, otp, 'Password Reset Code');
    res.json({ message: 'Reset code sent to your email' });
  } catch (err) {
    console.error('reset/send-otp 500 error:', err);
    res.status(500).json({ message: 'Failed to send reset code' });
  }
});

router.post('/reset/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const cleanOtp = String(otp ?? req.body.code ?? '').trim();
    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || user.otp !== cleanOtp) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }
    if (!user.otpExpires || user.otpExpires.getTime() < Date.now()) {
      return res.status(400).json({ message: 'Verification code has expired' });
    }
    res.json({ message: 'Code verified' });
  } catch (err) {
    console.error('reset/verify-otp 500 error:', err);
    res.status(500).json({ message: 'Verification error' });
  }
});

router.post('/reset/complete', async (req, res) => {
  try {
    const { email, otp, password, confirmPassword } = req.body;
    const cleanOtp = String(otp ?? req.body.code ?? '').trim();
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }
    if (!passRegex.test(password)) {
      return res.status(400).json({ message: 'Password does not meet security requirements' });
    }

    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || user.otp !== cleanOtp || !user.otpExpires || user.otpExpires.getTime() < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired code' });
    }

    user.password = await bcrypt.hash(password, 10);
    user.otp = null;
    user.otpExpires = null;
    user.failedAttempts = 0;
    user.lockLevel = 0;
    user.lockUntil = null;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, email: user.email });
  } catch (err) {
    console.error('reset/complete 500 error:', err);
    res.status(500).json({ message: 'Failed to reset password' });
  }
});

module.exports = router;