'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function AdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);

  useEffect(() => {
    api<Admin[]>('/api/admins')
      .then(setAdmins)
      .catch(() => setAdmins([]));
  }, []);

  return (
    <div>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Admins</h1>
        <p className="mt-1 text-sm text-ink-600">People with access to this workspace.</p>
      </header>

      <div className="card mt-8 divide-y divide-ink-100">
        {admins.length === 0 && <p className="p-6 text-sm text-ink-400">No admins loaded.</p>}
        {admins.map((a) => (
          <div key={a.id} className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="font-medium text-ink-900">{a.name}</p>
              <p className="text-sm text-ink-400">{a.email}</p>
            </div>
            <span className="pill bg-brand-50 capitalize text-brand-700">{a.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
