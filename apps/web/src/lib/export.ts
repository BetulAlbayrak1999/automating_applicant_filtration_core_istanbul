import * as XLSX from 'xlsx';

export interface Dataset {
  columns: string[];
  rows: Record<string, string | number>[];
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toAoA(dataset: Dataset): (string | number)[][] {
  return [dataset.columns, ...dataset.rows.map((r) => dataset.columns.map((c) => r[c] ?? ''))];
}

/** Download the dataset as a .csv file (built in the browser, no server round-trip). */
export function downloadCsv(dataset: Dataset, baseName: string) {
  const worksheet = XLSX.utils.aoa_to_sheet(toAoA(dataset));
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${baseName}.csv`);
}

/** Download the dataset as a .xlsx workbook. */
export function downloadXlsx(dataset: Dataset, baseName: string) {
  const worksheet = XLSX.utils.aoa_to_sheet(toAoA(dataset));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  triggerDownload(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `${baseName}.xlsx`,
  );
}
