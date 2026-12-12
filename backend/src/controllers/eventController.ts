import { Request, Response, NextFunction } from 'express';
import { eventService } from '../services/eventService';

const getParamId = (param: string | string[]): string =>
    Array.isArray(param) ? param[0] : param;

export const createEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const event = await eventService.createEvent(req.body);
        return res.status(201).json({ event });
    } catch (err) {
        return next(err);
    }
};

export const getUpcomingEvents = async (
    _req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const events = await eventService.getUpcomingEvents();
        return res.status(200).json({ events });
    } catch (err) {
        return next(err);
    }
};

export const searchEvents = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const events = await eventService.searchEvents(req.query);
        return res.status(200).json({ events });
    } catch (err) {
        return next(err);
    }
};

export const updateEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const event = await eventService.updateEvent(getParamId(req.params.id), req.body);
        return res.status(200).json({ event });
    } catch (err) {
        return next(err);
    }
};

export const deleteEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        await eventService.deleteEvent(getParamId(req.params.id));
        return res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
        return next(err);
    }
};