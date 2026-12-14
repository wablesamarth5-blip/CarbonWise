import { AppError } from '../middleware/errorHandler.js';
import { retrieveRelevantProductContext } from '../services/aiContextService.js';
import { generateSustainabilityResponse } from '../services/geminiService.js';

export const MAX_AI_MESSAGE_LENGTH = 1000;
const SUSTAINABILITY_DISCLAIMER =
  'Carbon estimates are indicative only and are based on configurable category factors, not scientifically verified lifecycle measurements.';

/**
 * POST /api/ai/assistant
 * Grounded sustainability Q&A powered by Google Gemini and MongoDB product context.
 */
export const askSustainabilityAssistant = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw new AppError(400, 'Request body must be a JSON object');
    }

    const { message } = req.body;
    if (typeof message !== 'string') {
      throw new AppError(400, 'Message must be a text string');
    }

    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      throw new AppError(400, 'Message is required and cannot be empty');
    }

    if (trimmedMessage.length > MAX_AI_MESSAGE_LENGTH) {
      throw new AppError(
        400,
        `Message cannot exceed ${MAX_AI_MESSAGE_LENGTH} characters`
      );
    }

    // Retrieve concise, seller-free product context from MongoDB when relevant
    const relatedProducts = await retrieveRelevantProductContext(trimmedMessage);

    const { answer, recommendation } = await generateSustainabilityResponse({
      message: trimmedMessage,
      productContext: relatedProducts,
    });

    res.status(200).json({
      success: true,
      data: {
        answer,
        recommendation,
        relatedProducts,
        disclaimer: SUSTAINABILITY_DISCLAIMER,
      },
    });
  } catch (error) {
    next(error);
  }
};
