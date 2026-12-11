import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ColumnType, DatasetProfile } from '../types/analytics';

interface ColumnProfileTableProps {
  profile: DatasetProfile;
}

const TYPE_DISPLAY: Record<ColumnType, string> = {
  numeric: 'Numeric',
  categorical: 'Categorical',
  datetime: 'Datetime',
  boolean: 'Boolean',
  text: 'Text',
  id: 'Possible ID',
};

function formatStat(n: number): string {
  if (Math.abs(n) >= 1000) return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (Number.isInteger(n)) return n.toString();
  return n.toFixed(2);
}

export const ColumnProfileTable: React.FC<ColumnProfileTableProps> = ({ profile }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ColumnType | 'all'>('all');

  const filteredColumns = useMemo(() => {
    return profile.columns.filter((col) => {
      const matchesType = typeFilter === 'all' || col.type === typeFilter;
      const matchesQuery =
        searchQuery.trim() === '' ||
        col.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesType && matchesQuery;
    });
  }, [profile.columns, searchQuery, typeFilter]);

  const numericColumns = useMemo(
    () => filteredColumns.filter((c) => c.type === 'numeric' && c.numericStats),
    [filteredColumns]
  );

  const categoricalColumns = useMemo(
    () =>
      filteredColumns.filter(
        (c) =>
          (c.type === 'categorical' || c.type === 'boolean' || c.type === 'text') &&
          c.topValues &&
          c.topValues.length > 0
      ),
    [filteredColumns]
  );

  const filterButtons: Array<{ id: ColumnType | 'all'; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'numeric', label: 'Numeric' },
    { id: 'categorical', label: 'Categorical' },
    { id: 'datetime', label: 'Datetime' },
    { id: 'boolean', label: 'Boolean' },
    { id: 'text', label: 'Text' },
    { id: 'id', label: 'ID' },
  ];

  return (
    <div className="space-y-8">
      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="column-search-input" className="sr-only">
            Filter columns by name
          </label>
          <input
            id="column-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search column names..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
          />
        </div>

        <div
          role="group"
          aria-label="Filter columns by detected type"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
        >
          {filterButtons.map((btn) => {
            const active = typeFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setTypeFilter(btn.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* All Columns Inventory Table */}
      <section aria-labelledby="all-columns-heading" className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 id="all-columns-heading" className="font-display text-base font-semibold text-slate-900">
            Column Profile Inventory
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            Showing {filteredColumns.length} of {profile.columnCount} columns
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <th className="px-4 py-3">Column Name</th>
                <th className="px-4 py-3">Detected Type</th>
                <th className="px-4 py-3 text-right">Missing</th>
                <th className="px-4 py-3 text-right">Unique</th>
                <th className="px-4 py-3">Flags</th>
                <th className="px-4 py-3">Summary Snapshot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredColumns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                    No columns match the current filter.
                  </td>
                </tr>
              ) : (
                filteredColumns.map((col) => {
                  const flags: string[] = [];
                  if (col.isConstant) flags.push('Constant');
                  if (col.isHighCardinality) flags.push('High cardinality');
                  if (col.type === 'id') flags.push('Possible ID');
                  if ((col.numericStats?.outlierCount ?? 0) > 0) {
                    const count = col.numericStats!.outlierCount;
                    flags.push(`${count} ${count === 1 ? 'outlier' : 'outliers'}`);
                  }

                  let summaryText = '—';
                  if (col.numericStats) {
                    summaryText = `Mean ${formatStat(col.numericStats.mean)} · Median ${formatStat(
                      col.numericStats.median
                    )} · Range [${formatStat(col.numericStats.min)}, ${formatStat(
                      col.numericStats.max
                    )}]`;
                  } else if (col.topValues && col.topValues.length > 0) {
                    summaryText = col.topValues
                      .slice(0, 3)
                      .map((tv) => `${tv.value} (${tv.count})`)
                      .join(' · ');
                  } else if (col.sampleValues.length > 0) {
                    summaryText = `Samples: ${col.sampleValues.slice(0, 2).join(', ')}`;
                  }

                  return (
                    <tr key={col.name} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {col.name}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {TYPE_DISPLAY[col.type]}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        <span
                          className={
                            col.missingPct >= 20
                              ? 'font-semibold text-red-700'
                              : col.missingCount > 0
                                ? 'text-amber-800'
                                : 'text-slate-600'
                          }
                        >
                          {col.missingCount.toLocaleString()} ({col.missingPct.toFixed(1)}%)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                        {col.uniqueCount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {flags.length > 0 ? flags.join(' · ') : 'Nominal'}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-slate-600" title={summaryText}>
                        {summaryText}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Numeric Column Statistics Table */}
      {numericColumns.length > 0 && (
        <section aria-labelledby="numeric-stats-heading" className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 id="numeric-stats-heading" className="font-display text-base font-semibold text-slate-900">
              Numeric Column Statistics
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Central tendency, dispersion, skewness, and IQR outlier counts (1.5 × IQR fences)
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                  <th className="px-4 py-3">Column</th>
                  <th className="px-4 py-3 text-right">Mean</th>
                  <th className="px-4 py-3 text-right">Median</th>
                  <th className="px-4 py-3 text-right">Min</th>
                  <th className="px-4 py-3 text-right">Max</th>
                  <th className="px-4 py-3 text-right">Std Dev</th>
                  <th className="px-4 py-3 text-right">Skewness</th>
                  <th className="px-4 py-3 text-right">Outliers (IQR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {numericColumns.map((col) => {
                  const s = col.numericStats!;
                  return (
                    <tr key={col.name} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {col.name}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                        {formatStat(s.mean)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                        {formatStat(s.median)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                        {formatStat(s.min)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                        {formatStat(s.max)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                        {formatStat(s.std)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                        {s.skewness.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        <span
                          className={
                            s.outlierCount > 0 ? 'font-semibold text-amber-800' : 'text-slate-600'
                          }
                        >
                          {s.outlierCount.toLocaleString()}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Categorical Top Values & Frequencies */}
      {categoricalColumns.length > 0 && (
        <section aria-labelledby="categorical-dist-heading" className="space-y-4">
          <div>
            <h3 id="categorical-dist-heading" className="font-display text-base font-semibold text-slate-900">
              Categorical &amp; Boolean Value Frequencies
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Top observed values and frequency share per non-numeric column
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {categoricalColumns.map((col) => (
              <div key={col.name} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <h4 className="truncate font-mono text-sm font-semibold text-slate-900" title={col.name}>
                    {col.name}
                  </h4>
                  <span className="shrink-0 text-xs text-slate-500 tabular-nums">
                    {col.uniqueCount} unique
                  </span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {col.topValues!.map((tv) => (
                    <div key={tv.value} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-slate-800" title={tv.value}>
                          {tv.value}
                        </span>
                        <span className="shrink-0 font-mono text-slate-600 tabular-nums">
                          {tv.count} ({tv.pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-100">
                        <div
                          className="h-full bg-blue-700"
                          style={{ width: `${Math.max(tv.pct, 2)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
