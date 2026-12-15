import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  getMyOrders,
  getOrderById,
} from '../controllers/orderController.ts';
import { protect } from '../middleware/auth.ts';

const router = Router();

router.use(protect);
router.post('/', createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrderById);
router.post('/:id/cancel', cancelMyOrder);

export default router;
