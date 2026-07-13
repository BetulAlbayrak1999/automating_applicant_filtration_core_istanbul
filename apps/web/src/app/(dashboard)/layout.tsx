'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

interface Me {
  id: string;
  name: string;
  email: string;
  role: string;
}

const nav = [
  { href: '/courses', label: 'Courses' },
  { href: '/admins', label: 'Admins' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    api<Me>('/api/auth/me')
      .then(setMe)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) router.replace('/login');
      });
  }, [router]);

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/login');
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 flex-col border-r border-ink-200 bg-white px-4 py-5">
        <Logo className="px-2" />
        <nav className="mt-8 space-y-1">
          {nav.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'block rounded-xl px-3 py-2 text-sm font-medium transition',
                  active ? 'bg-brand-50 text-brand-700' : 'text-ink-600 hover:bg-ink-100',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-ink-200 pt-4">
          {me && (
            <div className="px-2">
              <p className="truncate text-sm font-medium text-ink-900">{me.name}</p>
              <p className="truncate text-xs text-ink-400">{me.email}</p>
            </div>
          )}
          <button
            onClick={logout}
            className="mt-3 w-full rounded-xl px-3 py-2 text-left text-sm text-ink-600 hover:bg-ink-100"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
