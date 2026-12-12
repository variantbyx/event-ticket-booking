import { Router } from 'express';
import { getMyBookings, cancelBooking } from '../controllers/bookingController';
import { verifyToken } from '../middlewares/authMiddleware';

const router = Router();

router.get('/me', verifyToken, getMyBookings);
router.post('/:id/cancel', verifyToken, cancelBooking);

export default router;