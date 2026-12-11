export type ColumnType =
  | 'numeric'
  | 'categorical'
  | 'datetime'
  | 'text'
  | 'boolean'
  | 'id';

export interface NumericStats {
  count: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  std: number;
  skewness: number;
  q1: number;
  q3: number;
  iqr: number;
  outlierCount: number;
}

export interface CategoricalValueCount {
  value: string;
  count: number;
  pct: number;
}

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  nonNullCount: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  isConstant: boolean;
  isHighCardinality: boolean;
  numericStats?: NumericStats;
  topValues?: CategoricalValueCount[];
  sampleValues: string[];
}

export interface QualitySummary {
  completenessPct: number;
  duplicateRowCount: number;
  duplicateRowPct: number;
  constantColumns: string[];
  highCardinalityColumns: string[];
  highMissingColumns: Array<{ name: string; missingPct: number }>;
  outlierColumns: Array<{ name: string; outlierCount: number }>;
  possibleIdColumns: string[];
}

export type DataRow = Record<string, string | number | boolean | null>;

export interface DatasetProfile {
  fileName: string;
  sheetName?: string;
  availableSheets?: string[];
  rowCount: number;
  columnCount: number;
  columns: ColumnProfile[];
  quality: QualitySummary;
  previewRows: DataRow[];
  geminiSampleRows: DataRow[];
}

export interface ParsedWorkbook {
  fileName: string;
  sheetNames: string[];
  activeSheet: string;
  profile: DatasetProfile;
  selectSheet: (sheetName: string) => DatasetProfile;
}

export interface AlgorithmRecommendation {
  rank: number;
  algorithmName: string;
  family: string;
  suitabilityReason: string;
  tradeOffs: string;
  handlesDatasetTraits: string;
}

export interface AnalyticalObjective {
  objectiveTitle: string;
  taskType: string;
  description: string;
  suggestedTargetVariable: string;
  relevantInputVariables: string[];
  rankedAlgorithms: AlgorithmRecommendation[];
  bestAlgorithm: {
    algorithmName: string;
    justification: string;
  };
}

export interface QualityIssueRecommendation {
  issue: string;
  severity: 'High' | 'Medium' | 'Low';
  affectedColumns: string[];
  preprocessingSteps: string[];
}

export interface StatisticalTechnique {
  techniqueName: string;
  category: string;
  applicableColumns: string[];
  purpose: string;
  expectedInsight: string;
}

export interface GeminiAdvisoryResponse {
  datasetUnderstanding: {
    domain: string;
    summary: string;
    grainDescription: string;
    keyEntities: string[];
  };
  dataQualityAndPreprocessing: {
    overallReadiness: string;
    issues: QualityIssueRecommendation[];
    generalPreprocessingChecklist: string[];
  };
  analyticalObjectives: AnalyticalObjective[];
  statisticalAndAnalyticalTechniques: StatisticalTechnique[];
  businessImpact: {
    applications: Array<{
      useCase: string;
      stakeholder: string;
      decisionSupported: string;
    }>;
    expectedOutcomes: string[];
    limitationsAndRisks: string[];
  };
}
