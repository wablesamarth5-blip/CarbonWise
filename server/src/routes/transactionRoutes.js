import { Router } from 'express';
import {
  acceptPurchaseRequest,
  cancelPurchaseRequest,
  completeTransaction,
  createPurchaseRequest,
  getMyPurchases,
  getMySales,
  getTransactionById,
  rejectPurchaseRequest,
} from '../controllers/transactionController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

// All transaction endpoints require authentication
router.use(authenticate);

router.post('/request/:productId', createPurchaseRequest);
router.get('/my-purchases', getMyPurchases);
router.get('/my-sales', getMySales);
router.get('/:id', getTransactionById);
router.patch('/:id/accept', acceptPurchaseRequest);
router.patch('/:id/reject', rejectPurchaseRequest);
router.patch('/:id/cancel', cancelPurchaseRequest);
router.patch('/:id/complete', completeTransaction);

export default router;
