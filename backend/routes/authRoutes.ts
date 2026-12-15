import { Router } from 'express';
import {
  getAdminSetupStatus,
  getProfile,
  login,
  register,
  setupInitialAdmin,
  updateProfile,
} from '../controllers/authController.ts';
import { protect } from '../middleware/auth.ts';

const router = Router();

router.get('/admin-status', getAdminSetupStatus);
router.post('/setup-admin', setupInitialAdmin);
router.post('/register', register);
router.post('/login', login);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);

export default router;
