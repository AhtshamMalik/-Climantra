import { queryRun } from '../database/connection.js';

export function logActivity(req, { action, module, entityId = null, summary, details = {} }) {
  try {
    const adminId = req?.user?.id || null;
    const adminEmail = req?.user?.email || '';
    const ip =
      req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req?.socket?.remoteAddress ||
      '';
    queryRun(
      `INSERT INTO activity_logs (admin_id, admin_email, action, module, entity_id, summary, details_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      adminId,
      adminEmail,
      action,
      module,
      entityId,
      summary,
      JSON.stringify(details || {}),
      ip
    );
  } catch (err) {
    console.error('Failed to record activity log:', err.message);
  }
}
