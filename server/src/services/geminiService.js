import { GoogleGenAI } from '@google/genai';
import { AppError } from '../middleware/errorHandler.js';

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_TIMEOUT_MS = 20000;

export const SUSTAINABILITY_SYSTEM_PROMPT = `You are the CarbonWise Electronics Sustainability Assistant, an expert advisor helping college students make sustainable, safe, and cost-effective decisions with second-hand electronic components (such as Arduino boards, sensors, resistors, microcontrollers, and development kits).

Core topics you cover:
- Electronic waste (e-waste) reduction and extending hardware lifespans
- Safe reuse, testing, and responsible recycling of electronics
- Arduino boards, sensors, passives, and development boards
- Sustainable purchasing decisions (second-hand vs. buying new)
- Evaluating used product condition and suitability for student projects
- Environmental impact of reusing components

Strict accuracy and honesty rules:
1. Use simple, clear, student-friendly language.
2. NEVER invent product prices, stock counts, seller details, or numeric carbon emission factors. Only reference prices or carbon estimates explicitly provided in the Marketplace Context block.
3. Clearly distinguish established facts (e.g., reusing functional electronics avoids demand for new manufacturing) from approximate estimates (such as indicative kgCO2e figures).
4. Explain your reasoning and assumptions briefly (e.g., assuming the component is tested and meets voltage/pin requirements).
5. NEVER claim that carbon savings estimates are scientifically verified LCA measurements.
6. When technical details, project requirements, or product conditions are insufficient, recommend consulting official component datasheets, pinout specifications, and inspecting/testing the hardware before purchase.
7. Always respond strictly in the requested JSON schema with "answer" and "recommendation" string fields.`;

const RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    answer: {
      type: 'string',
      description:
        'Clear, simple explanation addressing the student question, assumptions, and sustainability impact.',
    },
    recommendation: {
      type: 'string',
      description:
        'Actionable, concise recommendation including specification or condition checks when relevant.',
    },
  },
  required: ['answer', 'recommendation'],
  additionalProperties: false,
};

/**
 * Formats grounded MongoDB product records into a concise, seller-safe prompt context block.
 */
const formatContextPrompt = (message, productContext) => {
  if (!Array.isArray(productContext) || productContext.length === 0) {
    return [
      'Marketplace Context: No matching available listings were found in the database for this query.',
      'Do not invent product listings, prices, or carbon numbers.',
      '',
      `Student Question: ${message}`,
    ].join('\n');
  }

  const contextLines = productContext.map((item, idx) => {
    const ce = item.carbonEstimate;
    const carbonSummary = ce
      ? `est. new=${ce.estimatedNewProductFootprint} ${ce.unit}, est. reuse=${ce.estimatedReuseFootprint} ${ce.unit}, est. saved=${ce.estimatedCarbonSaved} ${ce.unit} (indicative estimate)`
      : 'carbon estimate unavailable';

    return `${idx + 1}. Title: ${item.title} | Category: ${item.category} | Condition: ${item.condition} | Price: INR ${item.price} | Carbon: ${carbonSummary}`;
  });

  return [
    'Marketplace Context (Available listings from CarbonWise database; carbon values are indicative estimates only):',
    ...contextLines,
    '',
    `Student Question: ${message}`,
  ].join('\n');
};

/**
 * Maps Google Gen AI SDK and network errors to safe, client-friendly HTTP errors
 * without exposing API keys or internal stack details.
 */
const mapGeminiError = (error) => {
  if (error instanceof AppError) {
    return error;
  }

  if (error?.name === 'AbortError' || /timeout|aborted/i.test(error?.message || '')) {
    return new AppError(504, 'AI assistant request timed out. Please try again.');
  }

  const status = error?.status || error?.statusCode;
  const rawMessage = String(error?.message || '');

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMessage)) {
    return new AppError(429, 'AI service rate limit reached. Please wait a moment and try again.');
  }

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|unauthenticated/i.test(rawMessage)
  ) {
    return new AppError(502, 'AI service authentication failed. Please verify server configuration.');
  }

  if (status === 400 && /API_KEY_INVALID|API key/i.test(rawMessage)) {
    return new AppError(502, 'AI service authentication failed. Please verify server configuration.');
  }

  if (status === 404) {
    return new AppError(502, 'Configured Gemini model is unavailable.');
  }

  if (status === 500 || status === 503 || /UNAVAILABLE|overloaded/i.test(rawMessage)) {
    return new AppError(503, 'AI service is temporarily busy. Please try again in a moment.');
  }

  return new AppError(502, 'Unable to generate an AI response right now. Please try again.');
};

/**
 * Generates a grounded sustainability response from Google Gemini.
 *
 * @param {Object} params
 * @param {string} params.message - Validated student question
 * @param {Array<Object>} [params.productContext=[]] - Sanitized marketplace product context
 * @param {number} [params.timeoutMs=20000] - Request timeout in milliseconds
 * @returns {Promise<{ answer: string, recommendation: string }>}
 */
export const generateSustainabilityResponse = async ({
  message,
  productContext = [],
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(503, 'AI assistant is not configured on the server.');
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const callGemini = () =>
    ai.models.generateContent({
      model,
      contents: formatContextPrompt(message, productContext),
      config: {
        systemInstruction: SUSTAINABILITY_SYSTEM_PROMPT,
        temperature: 0.4,
        maxOutputTokens: 900,
        responseMimeType: 'application/json',
        responseJsonSchema: RESPONSE_JSON_SCHEMA,
        abortSignal: controller.signal,
        httpOptions: { timeout: timeoutMs },
      },
    });

  try {
    let response;
    const retryDelaysMs = [800, 1600];
    for (let attempt = 0; ; attempt += 1) {
      try {
        response = await callGemini();
        break;
      } catch (err) {
        const status = err?.status || err?.statusCode;
        if ((status === 503 || status === 500) && attempt < retryDelaysMs.length) {
          await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
          continue;
        }
        throw err;
      }
    }

    const rawText = response?.text?.trim();
    if (!rawText) {
      throw new AppError(502, 'AI service returned an empty response. Please try again.');
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new AppError(502, 'AI service returned an unreadable response format.');
    }

    const answer = typeof parsed?.answer === 'string' ? parsed.answer.trim() : '';
    const recommendation =
      typeof parsed?.recommendation === 'string' ? parsed.recommendation.trim() : '';

    if (!answer) {
      throw new AppError(502, 'AI service returned an incomplete response. Please try again.');
    }

    return {
      answer,
      recommendation:
        recommendation ||
        'Consult the component datasheet and verify physical condition before purchasing.',
    };
  } catch (error) {
    const mapped = mapGeminiError(error);
    const statusInfo = error?.status || error?.statusCode || error?.name || 'unknown';
    console.error(`[GeminiService] Request failed (upstream=${statusInfo} -> ${mapped.statusCode}): ${mapped.message}`);
    throw mapped;
  } finally {
    clearTimeout(timer);
  }
};
