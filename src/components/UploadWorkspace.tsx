import React, { useRef, useState } from 'react';
import { AlertCircle, FileSpreadsheet, FileText, Upload } from 'lucide-react';

interface UploadWorkspaceProps {
  onFileSelected: (file: File) => void;
  onLoadSampleCsv: () => void;
  onLoadSampleExcel: () => void;
  error: string | null;
  isParsing: boolean;
  compact?: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const UploadWorkspace: React.FC<UploadWorkspaceProps> = ({
  onFileSelected,
  onLoadSampleCsv,
  onLoadSampleExcel,
  error,
  isParsing,
  compact = false,
  fileInputRef,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const resolvedRef = fileInputRef ?? localInputRef;

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  return (
    <section aria-labelledby="upload-heading" className="w-full">
      <input
        ref={resolvedRef}
        id="dataset-file-input"
        aria-label="Upload CSV or Excel file"
        type="file"
        accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {!compact && (
        <div className="mb-8 max-w-2xl">
          <h1
            id="upload-heading"
            className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]"
          >
            Profile your dataset and get tailored analytical guidance
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Upload a CSV or Excel workbook to run instant client-side statistical profiling, data
            quality diagnostics, and dynamic machine learning recommendations powered by Gemini.
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">Unable to process dataset</p>
            <p className="mt-0.5 text-red-800">{error}</p>
          </div>
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed bg-white transition-colors duration-150 ${
          isDragging ? 'border-blue-600 bg-blue-50/40' : 'border-slate-300'
        } ${compact ? 'p-5' : 'p-8 sm:p-10'}`}
      >
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {isParsing ? 'Reading and profiling file...' : 'Drop a CSV or Excel file here'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Supports <span className="font-mono text-slate-800">.csv</span>,{' '}
                <span className="font-mono text-slate-800">.xlsx</span>, and{' '}
                <span className="font-mono text-slate-800">.xls</span> files. Profiling runs locally
                in your browser; only summary statistics and 20 sample rows are sent for AI
                recommendations.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => resolvedRef.current?.click()}
            disabled={isParsing}
            className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Choose File
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          <span className="text-xs font-medium text-slate-500">Or explore with a sample dataset:</span>
          <button
            type="button"
            onClick={onLoadSampleCsv}
            disabled={isParsing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <FileText className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Customer Churn (CSV)</span>
          </button>
          <button
            type="button"
            onClick={onLoadSampleExcel}
            disabled={isParsing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Sales &amp; Marketing (Multi-sheet Excel)</span>
          </button>
        </div>
      </div>
    </section>
  );
};
