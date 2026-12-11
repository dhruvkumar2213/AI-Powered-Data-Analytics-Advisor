import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  buildGeminiSummaryPayload,
  computeNumericStats,
  parseCsvContent,
  parseExcelWorkbook,
  profileRows,
} from './profiler';

test('computeNumericStats computes accurate summary statistics and IQR outliers', () => {
  const stats = computeNumericStats([10, 12, 13, 14, 15, 16, 18, 100]);
  assert.equal(stats.count, 8);
  assert.equal(stats.min, 10);
  assert.equal(stats.max, 100);
  assert.equal(stats.median, 14.5);
  assert.ok(Math.abs(stats.mean - 24.75) < 1e-6);
  assert.ok(stats.std > 28);
  assert.ok(stats.skewness > 2); // strong positive skew due to 100
  assert.equal(stats.outlierCount, 1); // 100 is an IQR outlier
});

test('parseCsvContent detects column types, missingness, duplicates, constant, and high-cardinality columns', () => {
  const csv = [
    'customer_id,signup_date,plan,monthly_spend,is_active,notes,const_region',
    'CUST-001,2025-01-15,Pro,99.50,true,"Long customer feedback about onboarding and billing speed",NorthAmerica',
    'CUST-002,2025-02-01,Basic,29.00,false,"Prefers annual invoice and quarterly review meetings",NorthAmerica',
    'CUST-003,2025-02-10,Pro,,true,"Requested custom API export and dashboard filters",NorthAmerica',
    'CUST-004,2025-03-04,Enterprise,499.00,true,"Needs SSO integration and team role management",NorthAmerica',
    'CUST-005,2025-03-19,Basic,29.00,false,"Evaluating competitor pricing before Q3 renewal",NorthAmerica',
    'CUST-005,2025-03-19,Basic,29.00,false,"Evaluating competitor pricing before Q3 renewal",NorthAmerica',
  ].join('\n');

  const profile = parseCsvContent(csv, 'customers.csv');

  assert.equal(profile.rowCount, 6);
  assert.equal(profile.columnCount, 7);
  assert.equal(profile.quality.duplicateRowCount, 1);
  assert.deepEqual(profile.quality.constantColumns, ['const_region']);

  const idCol = profile.columns.find((c) => c.name === 'customer_id');
  assert.equal(idCol?.type, 'id');

  const dateCol = profile.columns.find((c) => c.name === 'signup_date');
  assert.equal(dateCol?.type, 'datetime');

  const planCol = profile.columns.find((c) => c.name === 'plan');
  assert.equal(planCol?.type, 'categorical');
  assert.equal(planCol?.topValues?.[0].value, 'Basic');
  assert.equal(planCol?.topValues?.[0].count, 3);

  const spendCol = profile.columns.find((c) => c.name === 'monthly_spend');
  assert.equal(spendCol?.type, 'numeric');
  assert.equal(spendCol?.missingCount, 1);
  assert.ok(Math.abs((spendCol?.missingPct ?? 0) - (1 / 6) * 100) < 0.01);

  const activeCol = profile.columns.find((c) => c.name === 'is_active');
  assert.equal(activeCol?.type, 'boolean');

  const notesCol = profile.columns.find((c) => c.name === 'notes');
  assert.equal(notesCol?.type, 'text');
});

test('parseCsvContent throws friendly errors on empty or headerless files', () => {
  assert.throws(() => parseCsvContent('   ', 'empty.csv'), /empty/i);
  assert.throws(() => parseCsvContent('a,b,c\n', 'header_only.csv'), /no data rows/i);
});

test('parseExcelWorkbook handles multi-sheet workbooks and sheet switching', () => {
  const wb = XLSX.utils.book_new();
  const sheet1 = XLSX.utils.json_to_sheet([
    { order_id: 'ORD-1', revenue: 120, channel: 'Web' },
    { order_id: 'ORD-2', revenue: 240, channel: 'Retail' },
    { order_id: 'ORD-3', revenue: 180, channel: 'Web' },
    { order_id: 'ORD-4', revenue: 95, channel: 'App' },
    { order_id: 'ORD-5', revenue: 310, channel: 'Web' },
  ]);
  const sheet2 = XLSX.utils.json_to_sheet([
    { ticket_id: 1, priority: 'High', hours_to_close: 4.5 },
    { ticket_id: 2, priority: 'Low', hours_to_close: 28.0 },
    { ticket_id: 3, priority: 'Medium', hours_to_close: 12.2 },
    { ticket_id: 4, priority: 'High', hours_to_close: 3.1 },
    { ticket_id: 5, priority: 'Low', hours_to_close: 31.4 },
  ]);
  XLSX.utils.book_append_sheet(wb, sheet1, 'Orders');
  XLSX.utils.book_append_sheet(wb, sheet2, 'SupportTickets');

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const parsed = parseExcelWorkbook(out, 'multi.xlsx');

  assert.deepEqual(parsed.sheetNames, ['Orders', 'SupportTickets']);
  assert.equal(parsed.activeSheet, 'Orders');
  assert.equal(parsed.profile.columnCount, 3);

  const secondProfile = parsed.selectSheet('SupportTickets');
  assert.equal(secondProfile.sheetName, 'SupportTickets');
  assert.equal(secondProfile.columns[0].name, 'ticket_id');
  assert.equal(secondProfile.columns[0].type, 'id');
});

test('buildGeminiSummaryPayload caps sample rows at 20 and includes profile stats', () => {
  const rows = Array.from({ length: 65 }, (_, i) => ({
    record_id: i + 1,
    segment: i % 3 === 0 ? 'Enterprise' : 'Growth',
    amount: 100 + i * 5,
  }));
  const profile = profileRows(rows, { fileName: 'large.csv' });

  assert.equal(profile.rowCount, 65);
  assert.equal(profile.previewRows.length, 10);
  assert.equal(profile.geminiSampleRows.length, 20);

  const payload = buildGeminiSummaryPayload(profile);
  assert.equal(payload.datasetMetadata.rowCount, 65);
  assert.equal(payload.sampleRows.length, 20);
  assert.equal(payload.columns.length, 3);
});
