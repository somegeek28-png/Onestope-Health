import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { ShieldCheck, Download, Printer, RefreshCw, Share2, Droplets, AlertTriangle, BadgeCheck, ScanLine } from 'lucide-react';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { formatDate } from '../lib/utils';

export interface CardData {
  full_name: string;
  dob?: string;
  gender?: string;
  blood_group?: string;
  mobile?: string;
  email?: string;
  health_id?: string;
  id_status?: string;
  photo_url?: string | null;
  allergies?: { allergen: string; severity?: string }[];
}

interface Props {
  card: CardData;
  qrToken: string;
  onRotate?: () => void;
  onShare?: () => void;
  showActions?: boolean;
}

export function HealthCardView({ card, qrToken, onRotate, onShare, showActions = true }: Props) {
  const qrValue = `OSH:${qrToken}`;

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="rounded-3xl overflow-hidden shadow-lift bg-gradient-to-br from-medical-900 via-medical-800 to-teal2-700 text-white relative print:shadow-none"
      >
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.25) 0, transparent 30%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.2) 0, transparent 35%)' }} />
        <div className="relative p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold tracking-wide leading-none">ONESTOP HEALTH</p>
                <p className="text-[10px] text-white/70 mt-0.5">Digital Health ID · Govt. Scheme Prototype</p>
              </div>
            </div>
            <Badge className="!bg-white/15 !border-white/20 !text-white">
              <BadgeCheck className="h-3 w-3" /> {card.id_status === 'active' ? 'Verified' : card.id_status}
            </Badge>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-6 items-start">
            <div className="bg-white rounded-2xl p-4 flex flex-col items-center gap-2 shrink-0">
              <QRCodeSVG value={qrValue} size={128} level="M" fgColor="#142857" />
              <p className="text-[10px] text-neutral2-400 font-medium flex items-center gap-1">
                <ScanLine className="h-3 w-3" /> Secure token only — no medical data
              </p>
            </div>

            <div className="flex-1 w-full">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center text-2xl font-extrabold shrink-0">
                  {card.full_name?.replace(/^Dr\.?\s*/i, '').split(' ').slice(0, 2).map((p) => p[0]).join('')}
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight">{card.full_name}</h3>
                  <p className="font-mono text-sm text-white/80 mt-0.5 tracking-wider">{card.health_id}</p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <InfoItem label="Date of Birth" value={formatDate(card.dob)} />
                <InfoItem label="Gender" value={card.gender || '—'} />
                <InfoItem label="Mobile" value={card.mobile || '—'} />
                <InfoItem label="Blood Group" value={card.blood_group || '—'} accent />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {card.allergies && card.allergies.length > 0 ? (
                  card.allergies.map((a) => (
                    <span key={a.allergen} className="inline-flex items-center gap-1 rounded-full bg-red-400/20 text-red-100 border border-red-300/30 px-2.5 py-0.5 text-xs font-semibold">
                      <AlertTriangle className="h-3 w-3" /> {a.allergen} {a.severity ? `(${a.severity})` : ''}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-white/60">No known allergies</span>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="relative border-t border-white/10 bg-black/10 px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/70">
          <span className="inline-flex items-center gap-1"><Droplets className="h-3 w-3" /> Identity verified via simulated OTP + identity check</span>
          <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> QR contains a revocable secure token only</span>
        </div>
      </motion.div>

      {showActions && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Download / Print
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Download className="h-4 w-4" /> Save PDF
          </Button>
          {onRotate && (
            <Button variant="ghost" size="sm" onClick={onRotate}>
              <RefreshCw className="h-4 w-4" /> Rotate QR
            </Button>
          )}
          {onShare && (
            <Button variant="ghost" size="sm" onClick={onShare}>
              <Share2 className="h-4 w-4" /> Temporary share
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function InfoItem({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl px-3 py-2 ${accent ? 'bg-white/20' : 'bg-white/10'}`}>
      <p className="text-[10px] uppercase tracking-wide text-white/60">{label}</p>
      <p className={`text-sm font-bold mt-0.5 ${accent ? 'text-teal2-100' : 'text-white'}`}>{value}</p>
    </div>
  );
}
