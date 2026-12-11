import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface RequestWithBody extends IncomingMessage {
  body?: unknown;
}

const advisoryResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetUnderstanding: {
      type: Type.OBJECT,
      properties: {
        domain: { type: Type.STRING },
        summary: { type: Type.STRING },
        grainDescription: { type: Type.STRING },
        keyEntities: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['domain', 'summary', 'grainDescription', 'keyEntities'],
    },
    dataQualityAndPreprocessing: {
      type: Type.OBJECT,
      properties: {
        overallReadiness: { type: Type.STRING },
        issues: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              issue: { type: Type.STRING },
              severity: { type: Type.STRING },
              affectedColumns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              preprocessingSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['issue', 'severity', 'affectedColumns', 'preprocessingSteps'],
          },
        },
        generalPreprocessingChecklist: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['overallReadiness', 'issues', 'generalPreprocessingChecklist'],
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objectiveTitle: { type: Type.STRING },
          taskType: { type: Type.STRING },
          description: { type: Type.STRING },
          suggestedTargetVariable: { type: Type.STRING },
          relevantInputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          rankedAlgorithms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                family: { type: Type.STRING },
                suitabilityReason: { type: Type.STRING },
                tradeOffs: { type: Type.STRING },
                handlesDatasetTraits: { type: Type.STRING },
              },
              required: [
                'rank',
                'algorithmName',
                'family',
                'suitabilityReason',
                'tradeOffs',
                'handlesDatasetTraits',
              ],
            },
          },
          bestAlgorithm: {
            type: Type.OBJECT,
            properties: {
              algorithmName: { type: Type.STRING },
              justification: { type: Type.STRING },
            },
            required: ['algorithmName', 'justification'],
          },
        },
        required: [
          'objectiveTitle',
          'taskType',
          'description',
          'suggestedTargetVariable',
          'relevantInputVariables',
          'rankedAlgorithms',
          'bestAlgorithm',
        ],
      },
    },
    statisticalAndAnalyticalTechniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          category: { type: Type.STRING },
          applicableColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          purpose: { type: Type.STRING },
          expectedInsight: { type: Type.STRING },
        },
        required: [
          'techniqueName',
          'category',
          'applicableColumns',
          'purpose',
          'expectedInsight',
        ],
      },
    },
    businessImpact: {
      type: Type.OBJECT,
      properties: {
        applications: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              useCase: { type: Type.STRING },
              stakeholder: { type: Type.STRING },
              decisionSupported: { type: Type.STRING },
            },
            required: ['useCase', 'stakeholder', 'decisionSupported'],
          },
        },
        expectedOutcomes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        limitationsAndRisks: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['applications', 'expectedOutcomes', 'limitationsAndRisks'],
    },
  },
  required: [
    'datasetUnderstanding',
    'dataQualityAndPreprocessing',
    'analyticalObjectives',
    'statisticalAndAnalyticalTechniques',
    'businessImpact',
  ],
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: RequestWithBody): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  const maxBytes = 2 * 1024 * 1024;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new Error('Request payload exceeds 2MB limit.');
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function getFriendlyErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(raw)) {
    return {
      status: 403,
      message:
        'The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in your environment settings.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached. Please wait a moment and retry, or verify your billing/quota settings.',
    };
  }
  if (/503|UNAVAILABLE/i.test(raw)) {
    return {
      status: 503,
      message:
        'Gemini service is temporarily unavailable (503). Please retry in a few seconds.',
    };
  }
  return {
    status: 500,
    message: `Analysis request failed: ${raw}`,
  };
}

export default async function handler(req: RequestWithBody, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    sendJson(res, 500, {
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid JSON request body.',
    });
    return;
  }

  const profilePayload = body.profilePayload as
    | {
        datasetMetadata?: unknown;
        columns?: unknown[];
        sampleRows?: unknown[];
      }
    | undefined;

  if (
    !profilePayload ||
    typeof profilePayload !== 'object' ||
    !profilePayload.datasetMetadata ||
    !Array.isArray(profilePayload.columns) ||
    !Array.isArray(profilePayload.sampleRows)
  ) {
    sendJson(res, 400, {
      error: 'Invalid analysis request: profilePayload with columns and sampleRows is required.',
    });
    return;
  }

  const sanitizedPayload = {
    datasetMetadata: profilePayload.datasetMetadata,
    columns: profilePayload.columns,
    sampleRows: profilePayload.sampleRows.slice(0, 20),
  };

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const systemInstruction = [
    'You are a Principal Data Scientist and Analytics Advisor.',
    'Analyze the provided dataset profile summary and ~20 sample rows.',
    'Every recommendation MUST be grounded strictly in the observed columns, row counts, data types, missingness, skewness, outliers, cardinality, and sample values.',
    'For machine learning algorithms: do NOT restrict yourself to a fixed template list. Select and rank algorithms genuinely suited to this dataset size, feature types, missingness, class balance or target distribution, outliers, collinearity, and interpretability requirements (for example: CatBoost, LightGBM, XGBoost, TabNet, Logistic/Ridge/Lasso/ElasticNet Regression, Generalized Additive Models, Random Forest, Extra Trees, HistGradientBoosting, Survival/Cox models, Isolation Forest, Prophet/ARIMA/SARIMAX/Temporal Fusion, K-Prototypes, HDBSCAN, etc. as appropriate).',
    'Rank algorithms cleanly starting from rank 1 (best) downward, with 3-5 ranked algorithms per objective.',
    'For severity in dataQualityAndPreprocessing.issues, output exactly one of: "High", "Medium", or "Low".',
    'If there is no meaningful supervised target for an objective (e.g., clustering or anomaly detection), clearly state "Unsupervised (No target variable)" in suggestedTargetVariable.',
    'Do not include markdown formatting inside JSON string fields.',
  ].join(' ');

  const prompt = `Analyze this profiled dataset and provide structured analytical, preprocessing, machine learning, statistical, and business recommendations.\n\nDataset Profile & Sample Rows:\n${JSON.stringify(sanitizedPayload, null, 2)}`;

  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
  let lastError: unknown;

  for (const modelName of modelsToTry) {
    // Retry transient 503 / 500 / network errors with exponential backoff before falling back
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: advisoryResponseSchema,
            ...(modelName === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        });

        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          throw new Error('Empty response returned from Gemini API.');
        }

        const parsed = JSON.parse(rawText);
        sendJson(res, 200, { analysis: parsed });
        return;
      } catch (err) {
        lastError = err;
        const errMsg = err instanceof Error ? err.message : String(err);

        // Retry 503 / 500 / network errors on the same model with exponential backoff
        if (/503|UNAVAILABLE|500|ECONNRESET|ETIMEDOUT/i.test(errMsg) && attempt < 2) {
          const delayMs = 800 * 2 ** attempt;
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }

        // Fall back to next model on 429 quota exhaustion or persistent 503
        if (/429|RESOURCE_EXHAUSTED|503|UNAVAILABLE|500|ECONNRESET|ETIMEDOUT/i.test(errMsg)) {
          break;
        }

        // Non-retryable client/auth error
        const friendly = getFriendlyErrorMessage(lastError);
        sendJson(res, friendly.status, { error: friendly.message });
        return;
      }
    }
  }

  const friendly = getFriendlyErrorMessage(lastError);
  sendJson(res, friendly.status, { error: friendly.message });
}
