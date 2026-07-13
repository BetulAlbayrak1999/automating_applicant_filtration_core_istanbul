'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExportButtons } from '@/components/ui/export-buttons';
import { api } from '@/lib/api';
import type { ApplicantStatus } from '@aaf/shared';

const EXPORT_STAGES = [
  { value: 'all', label: 'All applicants' },
  { value: 'imported', label: 'Step 1 · Imported' },
  { value: 'scored', label: 'Step 2 · Scored' },
  { value: 'approved', label: 'Step 3 · Approved' },
  { value: 'scheduled', label: 'Step 4 · Scheduled' },
  { value: 'interviewed', label: 'Step 5 · Interviewed' },
  { value: 'final', label: 'Step 6 · Final decisions' },
];

interface CourseDetail {
  id: string;
  name: string;
  description: string | null;
  status: string;
}

interface Result {
  id: string;
  displayName: string | null;
  status: ApplicantStatus;
  score: number | null;
  explanation: string | null;
  priorAcceptedCourse: string | null;
}

const PIPELINE = [
  'Import & redact',
  'AI scoring',
  'Approve & schedule',
  'Track bookings',
  'Interview notes',
  'Notify',
];

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [exportStage, setExportStage] = useState('all');

  useEffect(() => {
    api<CourseDetail>(`/api/courses/${id}`)
      .then(setCourse)
      .catch(() => {});
    api<Result[]>(`/api/courses/${id}/results`)
      .then(setResults)
      .catch(() => {});
  }, [id]);

  return (
    <div>
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{course?.name ?? 'Course'}</h1>
          {course?.description && <p className="mt-1 text-sm text-ink-600">{course.description}</p>}
        </div>
        <Button variant="secondary">Run scoring</Button>
      </header>

      <ol className="mt-6 flex flex-wrap gap-2">
        {PIPELINE.map((step, i) => (
          <li key={step} className="pill bg-ink-100 text-ink-600">
            <span className="font-semibold text-brand-600">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>

      <section className="card mt-8 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-ink-800">Applicants</h2>
          <div className="flex items-center gap-2">
            <select
              value={exportStage}
              onChange={(e) => setExportStage(e.target.value)}
              className="h-8 rounded-xl border border-ink-200 bg-white px-2 text-sm text-ink-800 focus:border-brand-400 focus:outline-none"
              aria-label="Export stage"
            >
              {EXPORT_STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <ExportButtons
              courseId={id}
              stage={exportStage}
              baseName={`${course?.name ?? 'course'}_${exportStage}`}
            />
          </div>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-400">
            <tr>
              <th className="px-5 py-2.5 font-medium">Candidate</th>
              <th className="px-5 py-2.5 font-medium">Score</th>
              <th className="px-5 py-2.5 font-medium">Status</th>
              <th className="px-5 py-2.5 font-medium">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {results.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-ink-400">
                  No applicants yet. Import from the course Google Form to begin.
                </td>
              </tr>
            )}
            {results.map((r) => (
              <tr key={r.id} className="hover:bg-ink-50">
                <td className="px-5 py-3">
                  <span className="font-medium text-ink-900">
                    {r.displayName ?? r.id.slice(0, 8)}
                  </span>
                  {r.priorAcceptedCourse && (
                    <span className="pill ml-2 bg-accent-400/20 text-accent-600">
                      Prior: {r.priorAcceptedCourse}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3">
                  {r.score != null ? (
                    <span className="font-semibold text-ink-900">{r.score}</span>
                  ) : (
                    <span className="text-ink-400">—</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className="max-w-xs truncate px-5 py-3 text-ink-600">{r.explanation ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
