import React from 'react';
import { AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import type { ColumnType, DatasetProfile } from '../types/analytics';

interface ProfilingOverviewProps {
  profile: DatasetProfile;
  onSelectSheet?: (sheetName: string) => void;
}

const TYPE_LABELS: Record<ColumnType, string> = {
  numeric: 'Numeric',
  categorical: 'Categorical',
  datetime: 'Datetime',
  boolean: 'Boolean',
  text: 'Text',
  id: 'Possible ID',
};

const TYPE_COLORS: Record<ColumnType, string> = {
  numeric: 'bg-blue-700',
  categorical: 'bg-slate-700',
  datetime: 'bg-teal-700',
  boolean: 'bg-indigo-600',
  text: 'bg-amber-600',
  id: 'bg-slate-400',
};

export const ProfilingOverview: React.FC<ProfilingOverviewProps> = ({ profile, onSelectSheet }) => {
  const typeCounts = (Object.keys(TYPE_LABELS) as ColumnType[]).map((type) => ({
    type,
    label: TYPE_LABELS[type],
    count: profile.columns.filter((c) => c.type === type).length,
    colorClass: TYPE_COLORS[type],
  }));

  const maxMissingPct = Math.max(...profile.columns.map((c) => c.missingPct), 0);
  const columnsSortedByMissing = [...profile.columns].sort((a, b) => b.missingPct - a.missingPct);
  const totalMissingValues = profile.columns.reduce((acc, c) => acc + c.missingCount, 0);

  const hasQualityIssues =
    profile.quality.duplicateRowCount > 0 ||
    profile.quality.constantColumns.length > 0 ||
    profile.quality.highCardinalityColumns.length > 0 ||
    profile.quality.highMissingColumns.length > 0 ||
    profile.quality.outlierColumns.length > 0;

  return (
    <div className="space-y-8">
      {/* Dataset Header + Multi-Sheet Picker */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Active Dataset</span>
            {profile.sheetName && (
              <>
                <span aria-hidden="true">·</span>
                <span>Sheet: {profile.sheetName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {profile.rowCount.toLocaleString()} rows × {profile.columnCount.toLocaleString()} columns
            </span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
            {profile.fileName}
          </h2>
        </div>

        {profile.availableSheets && profile.availableSheets.length > 1 && onSelectSheet && (
          <div className="flex items-center gap-3">
            <label
              htmlFor="excel-sheet-select"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              <Layers className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Workbook Sheet</span>
            </label>
            <select
              id="excel-sheet-select"
              value={profile.sheetName ?? profile.availableSheets[0]}
              onChange={(e) => onSelectSheet(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            >
              {profile.availableSheets.map((sheet) => (
                <option key={sheet} value={sheet}>
                  {sheet}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Rows</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.rowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">Non-empty records</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Columns</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.columnCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.quality.possibleIdColumns.length} possible ID{' '}
            {profile.quality.possibleIdColumns.length === 1 ? 'column' : 'columns'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Data Completeness</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.quality.completenessPct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalMissingValues.toLocaleString()} missing{' '}
            {totalMissingValues === 1 ? 'cell' : 'cells'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Duplicate Rows</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.quality.duplicateRowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.quality.duplicateRowPct.toFixed(1)}% of total rows
          </p>
        </div>
      </div>

      {/* Data Quality Summary */}
      <section aria-labelledby="quality-summary-heading" className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 id="quality-summary-heading" className="font-display text-lg font-semibold text-slate-900">
              Data Quality Summary
            </h3>
            <p className="mt-0.5 text-sm text-slate-600">
              Automated structural checks across missingness, duplicates, cardinality, and outliers
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
            {hasQualityIssues ? (
              <>
                <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span className="text-amber-800">Attention Recommended</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span className="text-emerald-800">Nominal Structure</span>
              </>
            )}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">Constant Columns</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {profile.quality.constantColumns.length > 0 ? (
                <span className="font-mono text-amber-800">
                  {profile.quality.constantColumns.join(', ')}
                </span>
              ) : (
                <span className="text-slate-600">None detected</span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-slate-500">High-Cardinality Columns</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {profile.quality.highCardinalityColumns.length > 0 ? (
                <span className="font-mono text-slate-800">
                  {profile.quality.highCardinalityColumns.join(', ')}
                </span>
              ) : (
                <span className="text-slate-600">None detected</span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-slate-500">Possible ID Columns</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {profile.quality.possibleIdColumns.length > 0 ? (
                <span className="font-mono text-slate-800">
                  {profile.quality.possibleIdColumns.join(', ')}
                </span>
              ) : (
                <span className="text-slate-600">None detected</span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-slate-500">Columns with &ge;20% Missingness</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {profile.quality.highMissingColumns.length > 0 ? (
                <span className="font-mono text-red-700">
                  {profile.quality.highMissingColumns
                    .map((c) => `${c.name} (${c.missingPct.toFixed(1)}%)`)
                    .join(', ')}
                </span>
              ) : (
                <span className="text-slate-600">None above 20%</span>
              )}
            </dd>
          </div>

          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-slate-500">Columns with IQR Outliers</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {profile.quality.outlierColumns.length > 0 ? (
                <span className="font-mono text-slate-800">
                  {profile.quality.outlierColumns
                    .map((c) => `${c.name} (${c.outlierCount})`)
                    .join(' · ')}
                </span>
              ) : (
                <span className="text-slate-600">No numeric outliers detected via IQR</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* Visual Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Missing Values Bar Chart */}
        <section aria-labelledby="missing-chart-heading" className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-3">
            <h3 id="missing-chart-heading" className="font-display text-base font-semibold text-slate-900">
              Missing Values by Column
            </h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {maxMissingPct > 0 ? `Max ${maxMissingPct.toFixed(1)}%` : '0.0% across all columns'}
            </span>
          </div>

          <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {columnsSortedByMissing.map((col) => {
              const barWidth = col.missingPct > 0 ? Math.max(col.missingPct, 2) : 0;
              const barColor =
                col.missingPct >= 20
                  ? 'bg-red-600'
                  : col.missingPct > 0
                    ? 'bg-amber-500'
                    : 'bg-slate-200';
              return (
                <div key={col.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-mono font-medium text-slate-800" title={col.name}>
                      {col.name}
                    </span>
                    <span className="shrink-0 font-mono text-slate-600 tabular-nums">
                      {col.missingCount.toLocaleString()} ({col.missingPct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-100">
                    <div
                      className={`h-full transition-all duration-200 ${barColor}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Column Types & Uniqueness Chart */}
        <section aria-labelledby="types-chart-heading" className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-3">
            <h3 id="types-chart-heading" className="font-display text-base font-semibold text-slate-900">
              Detected Column Types
            </h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {profile.columnCount} total columns
            </span>
          </div>

          <div className="mt-4 space-y-3.5">
            {typeCounts.map((item) => {
              const pct = profile.columnCount > 0 ? (item.count / profile.columnCount) * 100 : 0;
              return (
                <div key={item.type} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{item.label}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {item.count} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-sm bg-slate-100">
                    <div
                      className={`h-full ${item.colorClass}`}
                      style={{ width: `${item.count > 0 ? Math.max(pct, 3) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* First 10 Rows Sample Preview */}
      <section aria-labelledby="preview-heading" className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
          <div>
            <h3 id="preview-heading" className="font-display text-base font-semibold text-slate-900">
              Sample Data Preview
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Showing first {profile.previewRows.length} of {profile.rowCount.toLocaleString()} rows
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-slate-500">
                  #
                </th>
                {profile.columns.map((col) => (
                  <th
                    key={col.name}
                    className={`whitespace-nowrap px-4 py-2.5 font-semibold text-slate-800 ${
                      col.type === 'numeric' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <span>{col.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profile.previewRows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-400 tabular-nums">
                    {rowIdx + 1}
                  </td>
                  {profile.columns.map((col) => {
                    const val = row[col.name];
                    const isNum = col.type === 'numeric' && typeof val === 'number';
                    return (
                      <td
                        key={col.name}
                        className={`max-w-[240px] truncate px-4 py-2.5 ${
                          isNum
                            ? 'text-right font-mono text-slate-900 tabular-nums'
                            : 'text-slate-700'
                        }`}
                        title={val === null ? 'Missing' : String(val)}
                      >
                        {val === null ? (
                          <span className="font-mono italic text-slate-400">null</span>
                        ) : (
                          String(val)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
