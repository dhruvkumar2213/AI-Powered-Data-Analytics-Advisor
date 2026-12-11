import React from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Compass,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { DatasetProfile, GeminiAdvisoryResponse } from '../types/analytics';

interface GeminiAdvisorViewProps {
  profile: DatasetProfile;
  analysis: GeminiAdvisoryResponse | null;
  isLoading: boolean;
  error: string | null;
  onRunAnalysis: () => void;
}

function getSeverityTextClass(severity: string): string {
  const s = severity.toLowerCase();
  if (s === 'high') return 'text-red-700 font-semibold';
  if (s === 'medium') return 'text-amber-700 font-semibold';
  return 'text-slate-700 font-medium';
}

export const GeminiAdvisorView: React.FC<GeminiAdvisorViewProps> = ({
  profile,
  analysis,
  isLoading,
  error,
  onRunAnalysis,
}) => {
  return (
    <div className="space-y-8">
      {/* Header & Action */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            AI Analytical &amp; Modeling Advisor
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Dynamic recommendations generated from the profile summary of{' '}
            <span className="font-mono font-medium text-slate-800">{profile.fileName}</span> and{' '}
            <span className="tabular-nums">{profile.geminiSampleRows.length}</span> representative
            sample rows.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>
            {isLoading
              ? 'Analyzing Dataset...'
              : analysis
                ? 'Regenerate Advice'
                : 'Generate AI Advice'}
          </span>
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <p className="font-semibold">AI Analysis Failed</p>
              <p className="mt-0.5 text-red-800">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRunAnalysis}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0"
          >
            Retry Analysis
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div
          aria-live="polite"
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-700" />
            <p className="text-sm font-medium text-slate-800">
              Evaluating feature distributions, missingness, analytical objectives, and optimal
              algorithm rankings...
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-28 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-28 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-36 animate-pulse rounded-lg bg-slate-100 md:col-span-2" />
          </div>
        </div>
      )}

      {/* Empty Prompt State (before clicking if not auto-started) */}
      {!isLoading && !analysis && !error && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <Compass className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
            Ready for Dynamic AI Advisory
          </h3>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
            Click &ldquo;Generate AI Advice&rdquo; to inspect dataset semantics, preprocessing
            priorities, ranked machine learning algorithms per objective, statistical tests, and
            business impact.
          </p>
        </div>
      )}

      {/* Populated Structured Advisory Results */}
      {!isLoading && analysis && (
        <div className="space-y-8">
          {/* 1. Dataset Understanding */}
          <section
            aria-labelledby="understanding-heading"
            className="rounded-xl border border-slate-200 bg-white p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
              <h3 id="understanding-heading" className="font-display text-lg font-semibold text-slate-900">
                1. Dataset Understanding
              </h3>
              <span className="text-xs font-medium text-blue-700">
                {analysis.datasetUnderstanding.domain}
              </span>
            </div>

            <p className="mt-4 max-w-4xl text-sm leading-relaxed text-slate-700">
              {analysis.datasetUnderstanding.summary}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-6 border-t border-slate-100 pt-4 md:grid-cols-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-500">Row Granularity</h4>
                <p className="mt-1 text-sm text-slate-800">
                  {analysis.datasetUnderstanding.grainDescription}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-500">Key Entities Represented</h4>
                <p className="mt-1 text-sm text-slate-800">
                  {analysis.datasetUnderstanding.keyEntities.join(' · ')}
                </p>
              </div>
            </div>
          </section>

          {/* 2. Data Quality Issues & Preprocessing */}
          <section
            aria-labelledby="quality-advice-heading"
            className="rounded-xl border border-slate-200 bg-white p-6"
          >
            <div className="flex items-start gap-2.5 border-b border-slate-100 pb-4">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <h3 id="quality-advice-heading" className="font-display text-lg font-semibold text-slate-900">
                  2. Data Quality Issues &amp; Preprocessing Plan
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {analysis.dataQualityAndPreprocessing.overallReadiness}
                </p>
              </div>
            </div>

            {analysis.dataQualityAndPreprocessing.issues.length > 0 && (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                      <th className="px-4 py-2.5">Issue</th>
                      <th className="px-4 py-2.5">Severity</th>
                      <th className="px-4 py-2.5">Affected Columns</th>
                      <th className="px-4 py-2.5">Required Preprocessing Steps</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analysis.dataQualityAndPreprocessing.issues.map((item, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="px-4 py-3 font-medium text-slate-900">{item.issue}</td>
                        <td className={`px-4 py-3 whitespace-nowrap ${getSeverityTextClass(item.severity)}`}>
                          {item.severity}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700">
                          {item.affectedColumns.length > 0 ? item.affectedColumns.join(', ') : 'Dataset-wide'}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <ul className="list-disc space-y-1 pl-4">
                            {item.preprocessingSteps.map((step, sIdx) => (
                              <li key={sIdx}>{step}</li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {analysis.dataQualityAndPreprocessing.generalPreprocessingChecklist.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold text-slate-500">
                  Recommended Preprocessing Pipeline Order
                </h4>
                <ol className="mt-2 grid grid-cols-1 gap-2 text-sm text-slate-700 md:grid-cols-2">
                  {analysis.dataQualityAndPreprocessing.generalPreprocessingChecklist.map(
                    (step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                          {String(i + 1).padStart(2, '0')}.
                        </span>
                        <span>{step}</span>
                      </li>
                    )
                  )}
                </ol>
              </div>
            )}
          </section>

          {/* 3, 4, 5. Analytical Objectives, Ranked Algorithms & Single Best Selection */}
          <section aria-labelledby="objectives-heading" className="space-y-6">
            <div>
              <h3 id="objectives-heading" className="font-display text-lg font-semibold text-slate-900">
                3. Analytical Objectives &amp; Ranked Machine Learning Recommendations
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Tailored target and input variables, dynamically ranked algorithms, and single best
                model selection per objective
              </p>
            </div>

            {analysis.analyticalObjectives.map((obj, idx) => {
              const sortedAlgos = [...obj.rankedAlgorithms].sort((a, b) => a.rank - b.rank);
              return (
                <article
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-xs font-medium text-slate-500">
                        Objective {idx + 1} · {obj.taskType}
                      </span>
                      <h4 className="mt-0.5 font-display text-lg font-semibold text-slate-900">
                        {obj.objectiveTitle}
                      </h4>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700">{obj.description}</p>

                  {/* Target & Inputs */}
                  <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Suggested Target Variable</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                        {obj.suggestedTargetVariable}
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-xs font-medium text-slate-500">Relevant Input Variables</p>
                      <p className="mt-1 font-mono text-xs leading-relaxed text-slate-800">
                        {obj.relevantInputVariables.join(' · ')}
                      </p>
                    </div>
                  </div>

                  {/* Single Best Algorithm Justification */}
                  <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4">
                    <div className="flex items-start gap-2.5">
                      <Award className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-blue-800">
                          Recommended Single Best Algorithm
                        </p>
                        <p className="mt-0.5 font-display text-base font-bold text-slate-900">
                          {obj.bestAlgorithm.algorithmName}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-slate-700">
                          {obj.bestAlgorithm.justification}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Ranked Algorithm Comparison Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                          <th className="px-3 py-2.5 text-center">Rank</th>
                          <th className="px-4 py-2.5">Algorithm</th>
                          <th className="px-4 py-2.5">Model Family</th>
                          <th className="px-4 py-2.5">Reasoning &amp; Dataset Fit</th>
                          <th className="px-4 py-2.5">Key Trade-offs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sortedAlgos.map((algo) => (
                          <tr key={algo.rank} className="align-top">
                            <td className="px-3 py-3 text-center font-mono font-bold text-slate-900 tabular-nums">
                              #{algo.rank}
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {algo.algorithmName}
                            </td>
                            <td className="px-4 py-3 text-slate-600">{algo.family}</td>
                            <td className="px-4 py-3 text-slate-700">
                              <p>{algo.suitabilityReason}</p>
                              <p className="mt-1 text-slate-500">
                                Handles: {algo.handlesDatasetTraits}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{algo.tradeOffs}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              );
            })}
          </section>

          {/* 6. Statistical & Analytical Techniques */}
          <section
            aria-labelledby="stats-techniques-heading"
            className="rounded-xl border border-slate-200 bg-white p-6"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <BarChart3 className="h-5 w-5 text-blue-700" aria-hidden="true" />
              <h3 id="stats-techniques-heading" className="font-display text-lg font-semibold text-slate-900">
                4. Statistical &amp; Analytical Techniques
              </h3>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                    <th className="px-4 py-2.5">Technique</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Applicable Columns</th>
                    <th className="px-4 py-2.5">Purpose &amp; Expected Insight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.statisticalAndAnalyticalTechniques.map((tech, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {tech.techniqueName}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{tech.category}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {tech.applicableColumns.join(', ')}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <p>{tech.purpose}</p>
                        <p className="mt-1 text-slate-500">Insight: {tech.expectedInsight}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 7. Business Applications, Expected Outcomes & Limitations */}
          <section
            aria-labelledby="business-impact-heading"
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <Briefcase className="h-5 w-5 text-slate-700" aria-hidden="true" />
              <h3 id="business-impact-heading" className="font-display text-lg font-semibold text-slate-900">
                5. Business Applications, Expected Outcomes &amp; Limitations
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                    <th className="px-4 py-2.5">Business Application</th>
                    <th className="px-4 py-2.5">Primary Stakeholder</th>
                    <th className="px-4 py-2.5">Decision Supported</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.businessImpact.applications.map((appItem, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="px-4 py-3 font-semibold text-slate-900">{appItem.useCase}</td>
                      <td className="px-4 py-3 text-slate-700">{appItem.stakeholder}</td>
                      <td className="px-4 py-3 text-slate-700">{appItem.decisionSupported}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-slate-100 pt-5 md:grid-cols-2">
              <div>
                <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>Expected Outcomes</span>
                </h4>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                  {analysis.businessImpact.expectedOutcomes.map((outcome, i) => (
                    <li key={i}>{outcome}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <AlertCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  <span>Limitations &amp; Analytical Risks</span>
                </h4>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                  {analysis.businessImpact.limitationsAndRisks.map((risk, i) => (
                    <li key={i}>{risk}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
