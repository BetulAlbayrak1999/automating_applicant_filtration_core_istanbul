import { cn } from '@/lib/utils';

/** Filtra brand mark: a stylized funnel (filtration) inside a rounded square. */
export function Logo({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 shadow-lift">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"
            fill="white"
            stroke="white"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="text-lg font-semibold tracking-tight text-ink-900">
          Filtra<span className="text-brand-600">.</span>
        </span>
      )}
    </div>
  );
}
