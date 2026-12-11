import { useCallback, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { UploadWorkspace } from './components/UploadWorkspace';
import { ProfilingOverview } from './components/ProfilingOverview';
import { ColumnProfileTable } from './components/ColumnProfileTable';
import { GeminiAdvisorView } from './components/GeminiAdvisorView';
import type { DatasetProfile, GeminiAdvisoryResponse } from './types/analytics';
import {
  buildGeminiSummaryPayload,
  parseCsvContent,
  parseExcelWorkbook,
} from './utils/profiler';
import {
  SAMPLE_CHURN_CSV,
  createSampleMultiSheetWorkbook,
} from './utils/sampleDatasets';

type WorkspaceTab = 'overview' | 'columns' | 'advisor';

export default function App() {
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [sheetSwitcher, setSheetSwitcher] = useState<
    ((sheetName: string) => DatasetProfile) | null
  >(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [showUploadPanel, setShowUploadPanel] = useState<boolean>(true);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<GeminiAdvisoryResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const runGeminiAnalysis = useCallback(async (targetProfile: DatasetProfile) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysis(null);

    try {
      const profilePayload = buildGeminiSummaryPayload(targetProfile);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profilePayload }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : `Request failed with status ${response.status}.`
        );
      }

      if (!data?.analysis) {
        throw new Error('The server returned an unexpected response format.');
      }

      setAnalysis(data.analysis as GeminiAdvisoryResponse);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Unable to complete AI analysis. Please try again.'
      );
    } finally {
      if (abortControllerRef.current === controller) {
        setIsAnalyzing(false);
      }
    }
  }, []);

  const activateProfile = useCallback(
    (
      nextProfile: DatasetProfile,
      nextSheetSwitcher: ((sheetName: string) => DatasetProfile) | null
    ) => {
      setProfile(nextProfile);
      setSheetSwitcher(() => nextSheetSwitcher);
      setUploadError(null);
      setShowUploadPanel(false);
      setActiveTab('overview');
      void runGeminiAnalysis(nextProfile);
    },
    [runGeminiAnalysis]
  );

  const handleFileSelected = async (file: File) => {
    setUploadError(null);

    if (file.size === 0) {
      setUploadError(`"${file.name}" is empty (0 bytes). Please choose a file with data rows.`);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const isCsv = lowerName.endsWith('.csv') || file.type === 'text/csv';
    const isExcel =
      lowerName.endsWith('.xlsx') ||
      lowerName.endsWith('.xls') ||
      file.type.includes('spreadsheet') ||
      file.type.includes('excel');

    if (!isCsv && !isExcel) {
      setUploadError(
        `Unsupported file format for "${file.name}". Please upload a .csv, .xlsx, or .xls file.`
      );
      return;
    }

    setIsParsing(true);
    try {
      if (isCsv) {
        const text = await file.text();
        const parsed = parseCsvContent(text, file.name);
        activateProfile(parsed, null);
      } else {
        const buffer = await file.arrayBuffer();
        const workbook = parseExcelWorkbook(buffer, file.name);
        activateProfile(workbook.profile, workbook.selectSheet);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Failed to parse the selected file. Please verify its contents.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleLoadSampleCsv = () => {
    setUploadError(null);
    setIsParsing(true);
    try {
      const parsed = parseCsvContent(SAMPLE_CHURN_CSV, 'saas_customer_churn.csv');
      activateProfile(parsed, null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to load sample CSV.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleLoadSampleExcel = () => {
    setUploadError(null);
    setIsParsing(true);
    try {
      const buffer = createSampleMultiSheetWorkbook();
      const workbook = parseExcelWorkbook(buffer, 'revenue_and_marketing.xlsx');
      activateProfile(workbook.profile, workbook.selectSheet);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to load sample workbook.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleSelectSheet = (sheetName: string) => {
    if (!sheetSwitcher) return;
    try {
      const nextProfile = sheetSwitcher(sheetName);
      setProfile(nextProfile);
      setUploadError(null);
      void runGeminiAnalysis(nextProfile);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : `Unable to load sheet "${sheetName}".`
      );
    }
  };

  const handleNavigate = (section: 'upload' | 'overview' | 'columns' | 'advisor') => {
    if (section === 'upload') {
      setShowUploadPanel(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!profile) return;
    setShowUploadPanel(false);
    setActiveTab(section);
  };

  const handleTriggerUpload = () => {
    setShowUploadPanel(true);
    if (!profile) {
      fileInputRef.current?.click();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        hasProfile={profile !== null}
        activeSection={showUploadPanel && !profile ? 'upload' : activeTab}
        onNavigate={handleNavigate}
        onTriggerUpload={handleTriggerUpload}
      />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        {(showUploadPanel || !profile) && (
          <div className={profile ? 'mb-8' : ''}>
            <UploadWorkspace
              onFileSelected={handleFileSelected}
              onLoadSampleCsv={handleLoadSampleCsv}
              onLoadSampleExcel={handleLoadSampleExcel}
              error={uploadError}
              isParsing={isParsing}
              compact={profile !== null}
              fileInputRef={fileInputRef}
            />
          </div>
        )}

        {profile && (
          <div className="space-y-6">
            {/* Workspace Section Tabs */}
            <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Analysis views"
                className="inline-flex w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1 sm:w-auto"
              >
                <button
                  role="tab"
                  type="button"
                  aria-selected={activeTab === 'overview'}
                  onClick={() => setActiveTab('overview')}
                  className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    activeTab === 'overview'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Overview &amp; Quality
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={activeTab === 'columns'}
                  onClick={() => setActiveTab('columns')}
                  className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    activeTab === 'columns'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Column Profiles ({profile.columnCount})
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={activeTab === 'advisor'}
                  onClick={() => setActiveTab('advisor')}
                  className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    activeTab === 'advisor'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>AI Advisor</span>
                  {isAnalyzing && (
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-blue-700"
                    />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500">
                {isAnalyzing ? (
                  <span>Generating AI recommendations...</span>
                ) : analysis ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('advisor')}
                    className="font-medium text-blue-700 hover:underline whitespace-nowrap"
                  >
                    AI Advice Ready — View Recommendations
                  </button>
                ) : analysisError ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('advisor')}
                    className="font-medium text-red-700 hover:underline whitespace-nowrap"
                  >
                    AI Analysis Error — View Details
                  </button>
                ) : null}
              </div>
            </div>

            {activeTab === 'overview' && (
              <ProfilingOverview profile={profile} onSelectSheet={handleSelectSheet} />
            )}

            {activeTab === 'columns' && <ColumnProfileTable profile={profile} />}

            {activeTab === 'advisor' && (
              <GeminiAdvisorView
                profile={profile}
                analysis={analysis}
                isLoading={isAnalyzing}
                error={analysisError}
                onRunAnalysis={() => void runGeminiAnalysis(profile)}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
