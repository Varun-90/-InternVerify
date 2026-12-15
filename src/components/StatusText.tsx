import { CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';
import type { CertificateStatus } from '../types/certificate';

interface StatusTextProps {
  status: CertificateStatus;
  verbose?: boolean;
}

const STATUS_META: Record<
  CertificateStatus,
  {
    label: string;
    verboseLabel: string;
    colorClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  active: {
    label: 'Active',
    verboseLabel: 'Active Demonstration Record',
    colorClass: 'text-[#156A46]',
    Icon: ShieldCheck,
  },
  completed: {
    label: 'Completed',
    verboseLabel: 'Completed Demonstration Record',
    colorClass: 'text-[#0B3B2E]',
    Icon: CheckCircle2,
  },
  expired: {
    label: 'Expired',
    verboseLabel: 'Expired Demonstration Record',
    colorClass: 'text-[#B44304]',
    Icon: Clock,
  },
  revoked: {
    label: 'Revoked',
    verboseLabel: 'Revoked Demonstration Record',
    colorClass: 'text-[#B91C1C]',
    Icon: XCircle,
  },
};

export function StatusText({ status, verbose = false }: StatusTextProps) {
  const meta = STATUS_META[status] ?? STATUS_META.active;
  const Icon = meta.Icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${meta.colorClass}`}>
      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">{verbose ? meta.verboseLabel : meta.label}</span>
    </span>
  );
}
