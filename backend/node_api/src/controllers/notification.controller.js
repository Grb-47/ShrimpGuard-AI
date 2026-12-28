import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { toNotification } from '../utils/response.js';

export async function listNotifications(req, res) {
  const { isRead, limit, offset } = req.validatedQuery;

  const { rows } = await query(
    `SELECT id, user_id, pond_id, risk_report_id, title, message, channel, is_read,
            sent_at, created_at
     FROM notifications
     WHERE user_id = $1
       AND ($2::boolean IS NULL OR is_read = $2)
     ORDER BY created_at DESC
     LIMIT $3 OFFSET $4`,
    [req.user.id, isRead ?? null, limit, offset],
  );

  res.json({ items: rows.map(toNotification), limit, offset });
}

export async function markNotificationRead(req, res) {
  const { rows } = await query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING id, user_id, pond_id, risk_report_id, title, message, channel, is_read,
               sent_at, created_at`,
    [req.validatedParams.notificationId, req.user.id],
  );

  if (rows.length === 0) {
    throw new AppError('Notification not found', 404, 'NOT_FOUND');
  }

  res.json(toNotification(rows[0]));
}
