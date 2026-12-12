import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { bookingService } from '../services/bookingService';
import { getParamId } from '../utils/params';

export const bookEventTickets = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const body = req.body ?? {};
        const booking = await bookingService.bookTickets(
            req.user!.userId,
            getParamId(req.params.id),
            body.tickets
        );
        return res.status(201).json({ booking });
    } catch (err) {
        return next(err);
    }
};

export const addEventSeats = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const body = req.body ?? {};
        const event = await bookingService.addSeats(getParamId(req.params.id), body.seats);
        return res.status(200).json({ event });
    } catch (err) {
        return next(err);
    }
};

export const getMyBookings = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const bookings = await bookingService.getUserBookings(req.user!.userId);
        return res.status(200).json({ bookings });
    } catch (err) {
        return next(err);
    }
};

export const cancelBooking = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const booking = await bookingService.cancelBooking(
            req.user!.userId,
            getParamId(req.params.id)
        );
        return res.status(200).json({ booking });
    } catch (err) {
        return next(err);
    }
};