import { Router } from 'express';
import { asyncHandler } from '../middleware/handlers.js';
import { authRequired } from '../middleware/auth.js';
import { listNotifications, markNotificationsRead, unreadCount } from '../services/notification.service.js';

export const notificationsRouter = Router();
notificationsRouter.use(authRequired);

notificationsRouter.get('/', asyncHandler(async (req, res) => {
  const userId = (req as any).user.id;
  res.json({ ok: true, notifications: listNotifications(userId), unread: unreadCount(userId) });
}));

notificationsRouter.post('/read', asyncHandler(async (req, res) => {
  markNotificationsRead((req as any).user.id);
  res.json({ ok: true });
}));
