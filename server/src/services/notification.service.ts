import { newId } from '../utils/id.js';
import { run, all } from '../db/connection.js';

export function notify(userId: string, title: string, body: string, type = 'system'): void {
  run(
    'INSERT INTO notifications (id, user_id, title, body, type) VALUES (?, ?, ?, ?, ?)',
    [newId('ntf'), userId, title, body, type]
  );
}

export function notifyMany(userIds: string[], title: string, body: string, type = 'system'): void {
  const stmt = run;
  for (const uid of userIds) stmt('INSERT INTO notifications (id, user_id, title, body, type) VALUES (?, ?, ?, ?, ?)', [newId('ntf'), uid, title, body, type]);
}

export function listNotifications(userId: string, limit = 50) {
  return all<Record<string, unknown>>(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
    [userId, limit]
  );
}

export function markNotificationsRead(userId: string): void {
  run('UPDATE notifications SET read = 1 WHERE user_id = ?', [userId]);
}

export function unreadCount(userId: string): number {
  const row = all<{ c: number }>('SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND read = 0', [userId])[0];
  return row?.c ?? 0;
}
