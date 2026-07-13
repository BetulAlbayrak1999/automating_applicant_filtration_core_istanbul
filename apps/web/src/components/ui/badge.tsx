import type { ApplicantStatus } from '@aaf/shared';
import { cn } from '@/lib/utils';

const styles: Record<string, string> = {
  imported: 'bg-ink-100 text-ink-600',
  scored: 'bg-brand-100 text-brand-700',
  approved: 'bg-emerald-100 text-emerald-700',
  contacted: 'bg-sky-100 text-sky-700',
  scheduled: 'bg-violet-100 text-violet-700',
  interviewed: 'bg-amber-100 text-amber-700',
  accepted: 'bg-green-600 text-white',
  rejected: 'bg-red-100 text-red-700',
};

export function StatusBadge({ status }: { status: ApplicantStatus }) {
  return <span className={cn('pill capitalize', styles[status] ?? 'bg-ink-100')}>{status}</span>;
}
