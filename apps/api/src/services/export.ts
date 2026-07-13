import { desc, eq } from 'drizzle-orm';
import type { Database } from '@aaf/db';
import { applicants, formFields, interviews, priorAcceptances, schedules, scores } from '@aaf/db';

/** Pipeline stages that can be exported. `all` returns every applicant. */
export const EXPORT_STAGES = [
  'all',
  'imported',
  'scored',
  'approved',
  'scheduled',
  'interviewed',
  'final',
] as const;
export type ExportStage = (typeof EXPORT_STAGES)[number];

export interface ExportDataset {
  columns: string[];
  rows: Record<string, string | number>[];
}

const STATUS_BY_STAGE: Record<Exclude<ExportStage, 'all' | 'final'>, string> = {
  imported: 'imported',
  scored: 'scored',
  approved: 'approved',
  scheduled: 'scheduled',
  interviewed: 'interviewed',
};

function findValue(raw: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const v = raw[key];
    if (v != null && String(v).trim()) return String(v);
  }
  return '';
}

function fmtDate(epoch: number | null | undefined): string {
  return epoch ? new Date(epoch * 1000).toISOString() : '';
}

/**
 * Build a flat, spreadsheet-friendly dataset for a course at a given pipeline stage.
 * Columns are stable so CSV/XLSX exports line up across runs.
 */
export async function buildExportDataset(
  db: Database,
  courseId: string,
  stage: ExportStage,
): Promise<ExportDataset> {
  const fields = await db.query.formFields.findMany({ where: eq(formFields.courseId, courseId) });
  const emailKeys = fields
    .filter((f) => /e-?mail/i.test(f.label) || /e-?mail/i.test(f.fieldKey))
    .map((f) => f.fieldKey);
  const phoneKeys = fields
    .filter(
      (f) => /phone|whatsapp|mobile/i.test(f.label) || /phone|whatsapp|mobile/i.test(f.fieldKey),
    )
    .map((f) => f.fieldKey);

  const list = await db.query.applicants.findMany({ where: eq(applicants.courseId, courseId) });

  const rows: Record<string, string | number>[] = [];
  for (const applicant of list) {
    if (stage === 'final') {
      if (applicant.status !== 'accepted' && applicant.status !== 'rejected') continue;
    } else if (stage !== 'all') {
      if (applicant.status !== STATUS_BY_STAGE[stage]) continue;
    }

    const raw = JSON.parse(applicant.fullAnswersJson) as Record<string, unknown>;
    const latestScore = await db.query.scores.findFirst({
      where: eq(scores.applicantId, applicant.id),
      orderBy: desc(scores.createdAt),
    });
    const schedule = await db.query.schedules.findFirst({
      where: eq(schedules.applicantId, applicant.id),
    });
    const interview = await db.query.interviews.findFirst({
      where: eq(interviews.applicantId, applicant.id),
    });
    const prior = await db.query.priorAcceptances.findFirst({
      where: eq(priorAcceptances.contactHash, applicant.contactHash),
    });

    rows.push({
      Candidate: applicant.displayName ?? applicant.id.slice(0, 8),
      Name: findValue(raw, ['name', 'Name', 'full_name', 'Full Name']),
      Email: findValue(raw, emailKeys),
      Phone: findValue(raw, phoneKeys),
      Status: applicant.status,
      Score: latestScore?.score ?? '',
      Explanation: latestScore?.explanation ?? '',
      'Score approved': fmtDate(latestScore?.approvedAt),
      'Prior accepted course': prior?.courseName ?? '',
      'Meeting time': fmtDate(schedule?.meetingTime),
      'Booking status': schedule?.status ?? '',
      'Interview notes': interview?.notes ?? '',
      Decision: interview?.decision ?? '',
      'Decided at': fmtDate(interview?.decidedAt),
      Imported: fmtDate(applicant.createdAt),
    });
  }

  const columns = [
    'Candidate',
    'Name',
    'Email',
    'Phone',
    'Status',
    'Score',
    'Explanation',
    'Score approved',
    'Prior accepted course',
    'Meeting time',
    'Booking status',
    'Interview notes',
    'Decision',
    'Decided at',
    'Imported',
  ];

  rows.sort((a, b) => Number(b.Score || -1) - Number(a.Score || -1));
  return { columns, rows };
}

/** Serialize a dataset to RFC-4180 CSV. */
export function datasetToCsv(dataset: ExportDataset): string {
  const escape = (value: string | number) => {
    const s = String(value ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = dataset.columns.map(escape).join(',');
  const lines = dataset.rows.map((row) =>
    dataset.columns.map((c) => escape(row[c] ?? '')).join(','),
  );
  return [header, ...lines].join('\r\n');
}
