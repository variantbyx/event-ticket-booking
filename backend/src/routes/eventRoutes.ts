import { Router } from 'express';
import {
    createEvent,
    getUpcomingEvents,
    searchEvents,
    updateEvent,
    deleteEvent,
} from '../controllers/eventController';
import { verifyToken, requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.get('/', verifyToken, getUpcomingEvents);
router.get('/search', verifyToken, searchEvents);
router.post('/', verifyToken, requireAdmin, createEvent);
router.put('/:id', verifyToken, requireAdmin, updateEvent);
router.delete('/:id', verifyToken, requireAdmin, deleteEvent);

export default router;