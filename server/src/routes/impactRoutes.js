import { Router } from 'express';
import { getMyDashboardImpact, getPlatformImpact } from '../controllers/impactController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/platform', getPlatformImpact);
router.get('/my-dashboard', authenticate, getMyDashboardImpact);

export default router;
