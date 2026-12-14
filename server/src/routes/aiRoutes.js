import { Router } from 'express';
import { askSustainabilityAssistant } from '../controllers/aiController.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();
const aiRateLimiter = createRateLimiter();

router.post('/assistant', aiRateLimiter, askSustainabilityAssistant);

export default router;
