import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { env } from '../config/env.js';
import { queryGet, queryRun } from '../database/connection.js';
import { loadAdminWithRoles, requireAuth, signToken } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { logActivity } from '../utils/activity.js';

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

const profileSchema = z.object({
  name: z.string().min(2).max(120),
  avatar_media_id: z.number().int().positive().nullable().optional(),
});

const resetRequestSchema = z.object({
  email: z.string().email(),
});

const resetConfirmSchema = z.object({
  email: z.string().email(),
  token: z.string().min(16),
  newPassword: z.string().min(8),
});

function setAuthCookie(res, token) {
  res.cookie('climantra_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.IS_PROD,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const normalizedEmail = email.trim().toLowerCase();
    const row = queryGet(
      `SELECT id, email, password_hash, status FROM admins WHERE lower(email) = ? AND deleted_at IS NULL`,
      normalizedEmail
    );
    if (!row || row.status !== 'active') {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    queryRun(`UPDATE admins SET last_login_at = datetime('now') WHERE id = ?`, row.id);
    const admin = loadAdminWithRoles(row.id);
    const token = signToken({ sub: admin.id, email: admin.email, type: 'admin_session' });
    setAuthCookie(res, token);

    req.user = admin;
    logActivity(req, {
      action: 'login',
      module: 'auth',
      entityId: admin.id,
      summary: `Admin signed in: ${admin.email}`,
    });

    res.json({ success: true, data: { user: admin, token } });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', requireAuth, (req, res) => {
  logActivity(req, {
    action: 'logout',
    module: 'auth',
    entityId: req.user.id,
    summary: `Admin signed out: ${req.user.email}`,
  });
  res.clearCookie('climantra_token', { path: '/' });
  res.json({ success: true, message: 'Logged out successfully' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

router.put('/profile', requireAuth, (req, res, next) => {
  try {
    const body = profileSchema.parse(req.body);
    queryRun(
      `UPDATE admins SET name = ?, avatar_media_id = ?, updated_at = datetime('now') WHERE id = ?`,
      body.name.trim(),
      body.avatar_media_id ?? null,
      req.user.id
    );
    const updated = loadAdminWithRoles(req.user.id);
    logActivity(req, {
      action: 'update',
      module: 'profile',
      entityId: req.user.id,
      summary: `Updated admin profile (${updated.name})`,
    });
    res.json({ success: true, data: { user: updated } });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const row = queryGet(`SELECT password_hash FROM admins WHERE id = ?`, req.user.id);
    const matches = await bcrypt.compare(currentPassword, row.password_hash);
    if (!matches) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    const newHash = await bcrypt.hash(newPassword, 12);
    queryRun(
      `UPDATE admins SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`,
      newHash,
      req.user.id
    );
    logActivity(req, {
      action: 'password_change',
      module: 'auth',
      entityId: req.user.id,
      summary: `Changed password for ${req.user.email}`,
    });
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

// Secure Password Reset Request (stores hashed 30-min token; in local dev returns dev hint only when not production)
router.post('/reset-password/request', authRateLimiter, (req, res, next) => {
  try {
    const { email } = resetRequestSchema.parse(req.body);
    const normalized = email.trim().toLowerCase();
    const admin = queryGet(
      `SELECT id, email FROM admins WHERE lower(email) = ? AND deleted_at IS NULL AND status = 'active'`,
      normalized
    );
    if (!admin) {
      return res.json({
        success: true,
        message: 'If an account with that email exists, a password reset token has been generated.',
      });
    }
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    queryRun(
      `UPDATE admins SET reset_token_hash = ?, reset_token_expires = ?, updated_at = datetime('now') WHERE id = ?`,
      tokenHash,
      expires,
      admin.id
    );
    logActivity(
      { user: admin, headers: req.headers, socket: req.socket },
      {
        action: 'password_reset_request',
        module: 'auth',
        entityId: admin.id,
        summary: `Password reset requested for ${admin.email}`,
      }
    );
    res.json({
      success: true,
      message: 'Password reset token generated (valid for 30 minutes).',
      ...(env.IS_PROD ? {} : { devResetToken: rawToken }),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password/confirm', authRateLimiter, async (req, res, next) => {
  try {
    const { email, token, newPassword } = resetConfirmSchema.parse(req.body);
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const admin = queryGet(
      `SELECT id, email, reset_token_hash, reset_token_expires
       FROM admins
       WHERE lower(email) = ? AND deleted_at IS NULL AND status = 'active'`,
      email.trim().toLowerCase()
    );
    if (
      !admin ||
      !admin.reset_token_hash ||
      admin.reset_token_hash !== tokenHash ||
      !admin.reset_token_expires ||
      new Date(admin.reset_token_expires).getTime() < Date.now()
    ) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }
    const newHash = await bcrypt.hash(newPassword, 12);
    queryRun(
      `UPDATE admins SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL, updated_at = datetime('now') WHERE id = ?`,
      newHash,
      admin.id
    );
    res.json({ success: true, message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

export default router;
