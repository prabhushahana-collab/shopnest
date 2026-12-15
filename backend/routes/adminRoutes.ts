import { Router } from 'express';
import {
  getAdminOrders,
  getAdminStats,
  getAdminUsers,
  updateAdminOrderStatus,
} from '../controllers/orderController.ts';
import { protect, requireAdmin } from '../middleware/auth.ts';

const router = Router();

router.use(protect, requireAdmin);
router.get('/stats', getAdminStats);
router.get('/orders', getAdminOrders);
router.put('/orders/:id/status', updateAdminOrderStatus);
router.get('/users', getAdminUsers);

export default router;
