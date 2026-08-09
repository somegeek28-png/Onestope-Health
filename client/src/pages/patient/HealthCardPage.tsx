import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { HeartPulse, Share2, Clock } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { PageHeader } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { SkeletonCard } from '../../components/ui/Spinner';
import { HealthCardView } from '../../components/HealthCardView';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

export default function HealthCardPage() {
  const [data, setData] = useState<any>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [hours, setHours] = useState(1);
  const [shareToken, setShareToken] = useState('');
  const toast = useToast();

  useEffect(() => {
    api.get('/patient/health-card').then((r) => setData(r.data)).catch((e) => toast.error(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function rotateQr() {
    try {
      const res = await api.post('/patient/qr/rotate');
      setData((d: any) => ({ ...d, qrToken: res.data.qrToken }));
      toast.success('QR token rotated. Previous tokens are no longer valid for verification.');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function createShare() {
    try {
      const res = await api.post('/patient/qr/share', { hours });
      setShareToken(res.data.shareToken);
      toast.success('Temporary share token created.');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  if (!data) return <div className="max-w-3xl"><SkeletonCard /></div>;

  return (
    <div className="max-w-3xl" id="print-card">
      <PageHeader
        title="Your Health Card"
        subtitle="A secure, verified digital identity for your lifetime health journey"
        icon={<HeartPulse className="h-5 w-5" />}
      />
      <HealthCardView
        card={data.card}
        qrToken={data.qrToken}
        onRotate={rotateQr}
        onShare={() => setShareOpen(true)}
      />

      <Card className="mt-6 p-5">
        <h3 className="text-sm font-bold text-neutral2-900 mb-3">Security notes</h3>
        <ul className="space-y-2 text-sm text-neutral2-600">
          <li className="flex items-start gap-2"><Clock className="h-4 w-4 text-neutral2-400 mt-0.5" /> This QR contains only a <b>secure, revocable token</b> — no medical records. Rotate it any time.</li>
          <li className="flex items-start gap-2"><Clock className="h-4 w-4 text-neutral2-400 mt-0.5" /> Professionals read your records only after you <b>approve consent</b> for a limited duration.</li>
        </ul>
      </Card>

      <Modal open={shareOpen} onClose={() => { setShareOpen(false); setShareToken(''); }} title="Temporary sharing" subtitle="Share a secure verification token, never medical data">
        <div className="space-y-4">
          <Select label="Expires after" value={String(hours)} onChange={(e) => setHours(Number(e.target.value))}>
            <option value="0.5">30 minutes</option>
            <option value="1">1 hour</option>
            <option value="24">24 hours</option>
          </Select>
          <Button onClick={createShare} full>Generate share token</Button>
          {shareToken && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl bg-medical-50 border border-medical-200 p-4">
              <p className="text-xs font-bold text-medical-700 mb-1">Secure token (expires in {hours} hr)</p>
              <p className="font-mono text-sm break-all text-medical-800">{shareToken}</p>
              <button
                onClick={() => navigator.clipboard.writeText(shareToken)}
                className="mt-2 text-xs font-bold text-medical-700 hover:underline"
              >
                Copy to clipboard
              </button>
            </motion.div>
          )}
        </div>
      </Modal>
    </div>
  );
}
