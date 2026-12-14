import { Router } from 'express';
import {
  createProduct,
  getAllProducts,
  getMyListings,
  getProductById,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/my-listings', authenticate, getMyListings);
router.route('/').post(authenticate, createProduct).get(getAllProducts);
router
  .route('/:id')
  .get(getProductById)
  .put(authenticate, updateProduct)
  .delete(authenticate, deleteProduct);

export default router;
