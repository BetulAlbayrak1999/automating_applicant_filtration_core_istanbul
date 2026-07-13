import { eq } from 'drizzle-orm';
import { courses } from '@aaf/db';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { notFound } from '../lib/http';
import { requireAuth } from '../middleware/auth';
import {
  buildExportDataset,
  datasetToCsv,
  EXPORT_STAGES,
  type ExportStage,
} from '../services/export';

export const exportRoutes = new Hono<AppEnv>();

exportRoutes.use('*', requireAuth);

/**
 * Export a course's data for a given pipeline stage.
 *   ?stage=all|imported|scored|approved|scheduled|interviewed|final
 *   ?format=json (default, for client-side XLSX) | csv (direct download)
 */
exportRoutes.get('/:id/export', async (c) => {
  const courseId = c.req.param('id');
  const stageParam = (c.req.query('stage') ?? 'all') as ExportStage;
  const stage = EXPORT_STAGES.includes(stageParam) ? stageParam : 'all';
  const format = c.req.query('format') === 'csv' ? 'csv' : 'json';

  const course = await c.var.db.query.courses.findFirst({ where: eq(courses.id, courseId) });
  if (!course) notFound('Course not found');

  const dataset = await buildExportDataset(c.var.db, courseId, stage);

  if (format === 'csv') {
    const filename = `${course.name.replace(/[^\w-]+/g, '_')}_${stage}.csv`;
    return c.body(datasetToCsv(dataset), 200, {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${filename}"`,
    });
  }

  return c.json({ stage, courseName: course.name, ...dataset });
});
