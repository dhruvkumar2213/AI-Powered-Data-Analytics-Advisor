import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  CategoricalValueCount,
  ColumnProfile,
  ColumnType,
  DataRow,
  DatasetProfile,
  NumericStats,
} from '../types/analytics';

const MISSING_STRINGS = new Set(['', 'na', 'n/a', 'null', 'nan', 'undefined']);
const STRICT_BOOL_STRINGS = new Set(['true', 'false', 'yes', 'no', 't', 'f', 'y', 'n']);
const ID_NAME_REGEX =
  /(^id$|_id$|^uuid$|^guid$|_key$|^key$|^code$|_code$|_num$|_no$|account_no|order_no|record_id|transaction_id|customer_id|user_id)/i;
const DATE_FORMAT_REGEX =
  /^(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[T\s]\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})$/i;

export function isMissingValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'number') return Number.isNaN(value);
  if (typeof value === 'string') {
    return MISSING_STRINGS.has(value.trim().toLowerCase());
  }
  return false;
}

function normalizeCellValue(value: unknown): string | number | boolean | null {
  if (isMissingValue(value)) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const iso = value.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso;
  }
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  const str = String(value).trim();
  return str === '' ? null : str;
}

function parseNumericCandidate(value: string | number | boolean | null): number | null {
  if (value === null || typeof value === 'boolean') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const cleaned = value.replace(/,/g, '').trim();
  if (!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function isDateCandidate(value: string | number | boolean | null): boolean {
  if (value === null || typeof value === 'number' || typeof value === 'boolean') {
    return false;
  }
  const trimmed = value.trim();
  if (!DATE_FORMAT_REGEX.test(trimmed)) return false;
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return false;
  const year = new Date(parsed).getUTCFullYear();
  return year >= 1900 && year <= 2100;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function computeNumericStats(values: number[]): NumericStats {
  const n = values.length;
  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[n - 1];
  const sum = values.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;

  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  let std = 0;
  let skewness = 0;
  if (n > 1) {
    const sqDiffSum = values.reduce((acc, v) => acc + (v - mean) ** 2, 0);
    std = Math.sqrt(sqDiffSum / (n - 1));
    if (n >= 3 && std > 0) {
      const cubedSum = values.reduce((acc, v) => acc + ((v - mean) / std) ** 3, 0);
      skewness = (n / ((n - 1) * (n - 2))) * cubedSum;
    }
  }

  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  const outlierCount = values.filter((v) => v < lowerBound || v > upperBound).length;

  return {
    count: n,
    mean,
    median,
    min,
    max,
    std,
    skewness,
    q1,
    q3,
    iqr,
    outlierCount,
  };
}

function isSequentialIntegerSequence(nums: number[]): boolean {
  if (nums.length < 5) return false;
  for (let i = 0; i < nums.length; i++) {
    if (!Number.isInteger(nums[i])) return false;
    if (i > 0 && nums[i] - nums[i - 1] !== 1) return false;
  }
  return true;
}

export function detectColumnType(
  colName: string,
  nonNullValues: Array<string | number | boolean>
): ColumnType {
  if (nonNullValues.length === 0) return 'text';

  const total = nonNullValues.length;
  const stringValues = nonNullValues.map((v) => String(v).trim());
  const uniqueCount = new Set(stringValues).size;
  const uniqueRatio = uniqueCount / total;

  // 1. Boolean detection
  const boolCount = nonNullValues.filter((v) => {
    if (typeof v === 'boolean') return true;
    return STRICT_BOOL_STRINGS.has(String(v).trim().toLowerCase());
  }).length;
  if (boolCount === total && uniqueCount <= 2) {
    return 'boolean';
  }
  const binaryFlagName = /^(is_|has_|flag_|can_|should_|active|enabled|churn)/i.test(colName);
  if (
    binaryFlagName &&
    nonNullValues.every((v) => v === 0 || v === 1 || v === '0' || v === '1') &&
    uniqueCount <= 2
  ) {
    return 'boolean';
  }

  // 2. Datetime detection
  const dateCount = nonNullValues.filter((v) => isDateCandidate(v)).length;
  if (dateCount / total >= 0.85) {
    return 'datetime';
  }

  // 3. Numeric vs numeric ID detection
  const numericCandidates = nonNullValues
    .map((v) => parseNumericCandidate(v))
    .filter((v): v is number => v !== null);

  if (numericCandidates.length / total >= 0.9) {
    const allIntegers = numericCandidates.every((n) => Number.isInteger(n));
    const looksLikeIdByName = ID_NAME_REGEX.test(colName);
    if (
      total >= 5 &&
      allIntegers &&
      ((looksLikeIdByName && uniqueRatio >= 0.7 && uniqueCount >= 3) ||
        (uniqueRatio >= 0.9 && isSequentialIntegerSequence(numericCandidates)))
    ) {
      return 'id';
    }
    return 'numeric';
  }

  // 4. String ID detection
  if (total >= 5) {
    const looksLikeIdByName = ID_NAME_REGEX.test(colName);
    const codeLikeValues = stringValues.every(
      (s) => s.length >= 2 && s.length <= 64 && !/\s/.test(s)
    );
    if (
      (looksLikeIdByName && uniqueRatio >= 0.7 && uniqueCount >= 3 && codeLikeValues) ||
      (uniqueRatio === 1 && codeLikeValues && /\d/.test(stringValues[0]))
    ) {
      return 'id';
    }
  }

  // 5. Text vs Categorical
  const avgLength = stringValues.reduce((acc, s) => acc + s.length, 0) / total;
  const avgWords =
    stringValues.reduce((acc, s) => acc + s.split(/\s+/).filter(Boolean).length, 0) / total;

  if (avgWords > 4 || avgLength > 45 || (uniqueRatio > 0.75 && total > 15 && avgLength > 20)) {
    return 'text';
  }

  return 'categorical';
}

function buildTopValues(
  nonNullValues: Array<string | number | boolean>,
  totalNonNull: number
): CategoricalValueCount[] {
  const counts = new Map<string, number>();
  for (const val of nonNullValues) {
    const key = String(val);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([value, count]) => ({
      value,
      count,
      pct: totalNonNull > 0 ? (count / totalNonNull) * 100 : 0,
    }));
}

function selectRepresentativeRows(rows: DataRow[], maxRows = 20): DataRow[] {
  const limit = Math.min(maxRows, rows.length);
  if (rows.length <= limit) {
    return rows.map(truncateRowStrings);
  }
  const selected: DataRow[] = [];
  const step = (rows.length - 1) / (limit - 1);
  for (let i = 0; i < limit; i++) {
    const idx = Math.round(i * step);
    selected.push(truncateRowStrings(rows[idx]));
  }
  return selected;
}

function truncateRowStrings(row: DataRow): DataRow {
  const out: DataRow = {};
  for (const [k, v] of Object.entries(row)) {
    if (typeof v === 'string' && v.length > 140) {
      out[k] = `${v.slice(0, 137)}...`;
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function profileRows(
  rawRows: Array<Record<string, unknown>>,
  meta: {
    fileName: string;
    sheetName?: string;
    availableSheets?: string[];
  }
): DatasetProfile {
  if (!rawRows || rawRows.length === 0) {
    throw new Error('The uploaded dataset contains no data rows.');
  }

  const columnSet = new Set<string>();
  for (const row of rawRows) {
    for (const key of Object.keys(row)) {
      const trimmed = key.trim();
      if (trimmed !== '' && !trimmed.startsWith('__EMPTY')) {
        columnSet.add(key);
      }
    }
  }

  // Fallback if all headers were __EMPTY*
  if (columnSet.size === 0) {
    for (const row of rawRows) {
      for (const key of Object.keys(row)) {
        columnSet.add(key);
      }
    }
  }

  const columnNames = Array.from(columnSet);
  if (columnNames.length === 0) {
    throw new Error('The uploaded dataset has no recognizable columns.');
  }

  const normalizedRows: DataRow[] = [];
  const seenRowSignatures = new Set<string>();
  let duplicateRowCount = 0;

  for (const raw of rawRows) {
    const row: DataRow = {};
    let hasAnyValue = false;
    const signatureParts: string[] = [];

    for (const col of columnNames) {
      const normalized = normalizeCellValue(raw[col]);
      row[col] = normalized;
      if (normalized !== null) hasAnyValue = true;
      signatureParts.push(normalized === null ? '\u0000' : String(normalized));
    }

    if (!hasAnyValue) continue;
    normalizedRows.push(row);

    const signature = signatureParts.join('\u0001');
    if (seenRowSignatures.has(signature)) {
      duplicateRowCount++;
    } else {
      seenRowSignatures.add(signature);
    }
  }

  if (normalizedRows.length === 0) {
    throw new Error('All rows in the uploaded dataset are empty.');
  }

  const rowCount = normalizedRows.length;
  const columnCount = columnNames.length;
  let totalMissingCells = 0;

  const columns: ColumnProfile[] = columnNames.map((colName) => {
    const nonNullValues: Array<string | number | boolean> = [];
    for (const row of normalizedRows) {
      const val = row[colName];
      if (val !== null) nonNullValues.push(val);
    }

    const nonNullCount = nonNullValues.length;
    const missingCount = rowCount - nonNullCount;
    totalMissingCells += missingCount;
    const missingPct = (missingCount / rowCount) * 100;

    const uniqueSet = new Set(nonNullValues.map((v) => String(v)));
    const uniqueCount = uniqueSet.size;
    const type = detectColumnType(colName, nonNullValues);

    const isConstant = nonNullCount > 0 ? uniqueCount <= 1 : true;
    const isHighCardinality =
      (type === 'categorical' || type === 'text' || type === 'id') &&
      nonNullCount >= 10 &&
      (uniqueCount > 50 || (uniqueCount / nonNullCount > 0.5 && uniqueCount > 15));

    let numericStats: NumericStats | undefined;
    if (type === 'numeric') {
      const nums = nonNullValues
        .map((v) => parseNumericCandidate(v))
        .filter((v): v is number => v !== null);
      if (nums.length > 0) {
        numericStats = computeNumericStats(nums);
      }
    }

    let topValues: CategoricalValueCount[] | undefined;
    if (type === 'categorical' || type === 'boolean' || type === 'text') {
      topValues = buildTopValues(nonNullValues, nonNullCount);
    }

    const sampleValues = Array.from(uniqueSet).slice(0, 4);

    return {
      name: colName,
      type,
      nonNullCount,
      missingCount,
      missingPct,
      uniqueCount,
      isConstant,
      isHighCardinality,
      numericStats,
      topValues,
      sampleValues,
    };
  });

  const totalCells = rowCount * columnCount;
  const completenessPct = totalCells > 0 ? ((totalCells - totalMissingCells) / totalCells) * 100 : 100;

  return {
    fileName: meta.fileName,
    sheetName: meta.sheetName,
    availableSheets: meta.availableSheets,
    rowCount,
    columnCount,
    columns,
    quality: {
      completenessPct,
      duplicateRowCount,
      duplicateRowPct: (duplicateRowCount / rowCount) * 100,
      constantColumns: columns.filter((c) => c.isConstant).map((c) => c.name),
      highCardinalityColumns: columns.filter((c) => c.isHighCardinality).map((c) => c.name),
      highMissingColumns: columns
        .filter((c) => c.missingPct >= 20)
        .map((c) => ({ name: c.name, missingPct: c.missingPct })),
      outlierColumns: columns
        .filter((c) => (c.numericStats?.outlierCount ?? 0) > 0)
        .map((c) => ({ name: c.name, outlierCount: c.numericStats!.outlierCount })),
      possibleIdColumns: columns.filter((c) => c.type === 'id').map((c) => c.name),
    },
    previewRows: normalizedRows.slice(0, 10),
    geminiSampleRows: selectRepresentativeRows(normalizedRows, 20),
  };
}

export function parseCsvContent(csvText: string, fileName: string): DatasetProfile {
  const trimmed = csvText.trim();
  if (!trimmed) {
    throw new Error('The CSV file is empty.');
  }

  const parsed = Papa.parse<Record<string, unknown>>(trimmed, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });

  const fatalErrors = parsed.errors.filter(
    (e) => e.type === 'Quotes' || e.type === 'Delimiter'
  );
  if (parsed.data.length === 0 && fatalErrors.length > 0) {
    throw new Error(`Could not parse CSV file: ${fatalErrors[0].message}`);
  }

  if (!parsed.meta.fields || parsed.meta.fields.length === 0) {
    throw new Error('No header columns were detected in the CSV file.');
  }

  return profileRows(parsed.data, { fileName });
}

export function parseExcelWorkbook(
  buffer: ArrayBuffer,
  fileName: string
): {
  sheetNames: string[];
  activeSheet: string;
  profile: DatasetProfile;
  selectSheet: (sheetName: string) => DatasetProfile;
} {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  } catch {
    throw new Error('Could not read Excel workbook. The file may be corrupted or encrypted.');
  }

  const sheetNames = workbook.SheetNames ?? [];
  if (sheetNames.length === 0) {
    throw new Error('The Excel workbook contains no sheets.');
  }

  const profileSheet = (sheetName: string): DatasetProfile => {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      throw new Error(`Sheet "${sheetName}" was not found in the workbook.`);
    }
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: null,
      raw: true,
    });
    return profileRows(rows, {
      fileName,
      sheetName,
      availableSheets: sheetNames,
    });
  };

  // Pick the first sheet that parses cleanly, or surface the first sheet's error if all fail
  let activeSheet = sheetNames[0];
  let initialProfile: DatasetProfile | null = null;
  let firstError: Error | null = null;

  for (const name of sheetNames) {
    try {
      initialProfile = profileSheet(name);
      activeSheet = name;
      break;
    } catch (err) {
      if (!firstError) {
        firstError = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  if (!initialProfile) {
    throw firstError ?? new Error('The Excel workbook contains no valid data rows.');
  }

  return {
    sheetNames,
    activeSheet,
    profile: initialProfile,
    selectSheet: profileSheet,
  };
}

export function buildGeminiSummaryPayload(profile: DatasetProfile) {
  return {
    datasetMetadata: {
      fileName: profile.fileName,
      sheetName: profile.sheetName ?? null,
      rowCount: profile.rowCount,
      columnCount: profile.columnCount,
      completenessPct: Number(profile.quality.completenessPct.toFixed(2)),
      duplicateRowCount: profile.quality.duplicateRowCount,
      duplicateRowPct: Number(profile.quality.duplicateRowPct.toFixed(2)),
      constantColumns: profile.quality.constantColumns,
      highCardinalityColumns: profile.quality.highCardinalityColumns,
      possibleIdColumns: profile.quality.possibleIdColumns,
    },
    columns: profile.columns.map((col) => ({
      name: col.name,
      detectedType: col.type,
      missingCount: col.missingCount,
      missingPct: Number(col.missingPct.toFixed(2)),
      uniqueCount: col.uniqueCount,
      isConstant: col.isConstant,
      isHighCardinality: col.isHighCardinality,
      numericStats: col.numericStats
        ? {
            mean: Number(col.numericStats.mean.toFixed(4)),
            median: Number(col.numericStats.median.toFixed(4)),
            min: col.numericStats.min,
            max: col.numericStats.max,
            std: Number(col.numericStats.std.toFixed(4)),
            skewness: Number(col.numericStats.skewness.toFixed(4)),
            outlierCountIQR: col.numericStats.outlierCount,
          }
        : undefined,
      topValues: col.topValues?.map((tv) => ({
        value: tv.value,
        count: tv.count,
        pct: Number(tv.pct.toFixed(2)),
      })),
    })),
    sampleRows: profile.geminiSampleRows.slice(0, 20),
  };
}
