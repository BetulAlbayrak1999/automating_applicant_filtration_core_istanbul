'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { downloadCsv, downloadXlsx, type Dataset } from '@/lib/export';
import { Button } from './button';

interface ExportButtonsProps {
  courseId: string;
  /** Pipeline stage to export (all | imported | scored | approved | scheduled | interviewed | final). */
  stage?: string;
  /** File name without extension. */
  baseName: string;
}

/** Reusable CSV/XLSX export controls. Fetches the full stage dataset from the API. */
export function ExportButtons({ courseId, stage = 'all', baseName }: ExportButtonsProps) {
  const [busy, setBusy] = useState<'csv' | 'xlsx' | null>(null);

  async function run(kind: 'csv' | 'xlsx') {
    setBusy(kind);
    try {
      const data = await api<Dataset>(`/api/courses/${courseId}/export?stage=${stage}`);
      if (kind === 'csv') downloadCsv(data, baseName);
      else downloadXlsx(data, baseName);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => run('csv')}>
        {busy === 'csv' ? 'Exporting…' : 'Export CSV'}
      </Button>
      <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => run('xlsx')}>
        {busy === 'xlsx' ? 'Exporting…' : 'Export XLSX'}
      </Button>
    </div>
  );
}
