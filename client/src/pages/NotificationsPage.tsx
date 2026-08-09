import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import api, { errorMessage } from '../lib/api';
import { PageHeader } from '../components/ui/Avatar';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { timeAgo } from '../lib/utils';

const TYPE_TONE: Record<string, any> = {
  consent: 'blue',
  appointment: 'teal',
  security: 'red',
  dispense: 'amber',
  system: 'gray',
  record: 'green',
  prescription: 'violet',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const toast = useToast();

  async function load() {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications);
      setUnread(res.data.unread);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function markRead() {
    try {
      await api.post('/notifications/read');
      setUnread(0);
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'You are all caught up'}
        icon={<Bell className="h-5 w-5" />}
        actions={
          unread > 0 && (
            <Button variant="outline" size="sm" onClick={markRead}>
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          )
        }
      />

      {notifications.length === 0 ? (
        <EmptyState title="No notifications" description="Consent requests, appointment updates and security alerts will appear here." />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Card key={n.id} padding="sm" className={`flex items-start gap-3 ${n.read === 0 ? 'border-medical-200 bg-medical-50/40' : ''}`}>
              <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${n.read === 0 ? 'bg-medical-500' : 'bg-neutral2-200'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-sm ${n.read === 0 ? 'font-bold text-neutral2-900' : 'font-medium text-neutral2-700'}`}>{n.title}</p>
                  {n.type && <Badge tone={TYPE_TONE[n.type] || 'gray'}>{n.type}</Badge>}
                </div>
                {n.body && <p className="text-xs text-neutral2-500 mt-0.5">{n.body}</p>}
                <p className="text-[11px] text-neutral2-400 mt-1">{timeAgo(n.created_at)}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
