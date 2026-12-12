import { HydratedDocument } from 'mongoose';
import { AppError } from '../middlewares/errorHandler';
import { IEvent } from '../models/Event';
import { eventRepository, EventSearchFilters } from '../repositories/eventRepository';

const parseValidDate = (value: string | Date, errorMessage: string): Date => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        throw new AppError(errorMessage, 400);
    }
    return parsed;
};

export class EventService {
    async createEvent(input: {
        eventCode: string;
        name: string;
        venue: string;
        category: string;
        dateTime: string | Date;
        ticketPrice: number;
        seatsAvailable: number;
    }): Promise<HydratedDocument<IEvent>> {
        const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } = input;

        if (!eventCode || !name || !venue || !category || !dateTime) {
            throw new AppError('eventCode, name, venue, category, and dateTime are required', 400);
        }

        if (ticketPrice === undefined || ticketPrice < 0) {
            throw new AppError('Ticket price must be zero or positive', 400);
        }

        if (seatsAvailable === undefined || !Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
            throw new AppError('Seats available must be a non-negative integer', 400);
        }

        const parsedDate = parseValidDate(dateTime, 'Invalid event dateTime');

        const existing = await eventRepository.findByCode(eventCode);
        if (existing) {
            throw new AppError(`Event with code ${eventCode.toUpperCase()} already exists`, 409);
        }

        return eventRepository.create({
            eventCode: eventCode.toUpperCase().trim(),
            name,
            venue,
            category,
            dateTime: parsedDate,
            ticketPrice,
            seatsAvailable,
        });
    }

    async getUpcomingEvents(): Promise<HydratedDocument<IEvent>[]> {
        return eventRepository.findUpcoming();
    }

    async searchEvents(rawQuery: Record<string, unknown>): Promise<HydratedDocument<IEvent>[]> {
        const filters: EventSearchFilters = {};

        if (typeof rawQuery.name === 'string' && rawQuery.name.trim()) {
            filters.name = rawQuery.name.trim();
        }
        if (typeof rawQuery.venue === 'string' && rawQuery.venue.trim()) {
            filters.venue = rawQuery.venue.trim();
        }
        if (typeof rawQuery.category === 'string' && rawQuery.category.trim()) {
            filters.category = rawQuery.category.trim();
        }
        if (typeof rawQuery.startDate === 'string' && rawQuery.startDate.trim()) {
            const start = rawQuery.startDate.trim();
            parseValidDate(start, 'Invalid startDate');
            filters.startDate = start;
        }
        if (typeof rawQuery.endDate === 'string' && rawQuery.endDate.trim()) {
            const end = rawQuery.endDate.trim();
            parseValidDate(end, 'Invalid endDate');
            filters.endDate = end;
        }
        if (
            filters.startDate &&
            filters.endDate &&
            new Date(filters.startDate) > new Date(filters.endDate)
        ) {
            throw new AppError('startDate cannot be after endDate', 400);
        }
        if (rawQuery.minPrice !== undefined && rawQuery.minPrice !== '') {
            const parsed = Number(rawQuery.minPrice);
            if (Number.isNaN(parsed) || parsed < 0) {
                throw new AppError('minPrice must be a valid non-negative number', 400);
            }
            filters.minPrice = parsed;
        }
        if (rawQuery.maxPrice !== undefined && rawQuery.maxPrice !== '') {
            const parsed = Number(rawQuery.maxPrice);
            if (Number.isNaN(parsed) || parsed < 0) {
                throw new AppError('maxPrice must be a valid non-negative number', 400);
            }
            filters.maxPrice = parsed;
        }
        if (
            filters.minPrice !== undefined &&
            filters.maxPrice !== undefined &&
            filters.minPrice > filters.maxPrice
        ) {
            throw new AppError('minPrice cannot be greater than maxPrice', 400);
        }

        return eventRepository.searchUpcoming(filters);
    }

    async updateEvent(id: string, updates: Partial<IEvent>): Promise<HydratedDocument<IEvent>> {
        if ('eventCode' in updates) {
            if (typeof updates.eventCode !== 'string' || !updates.eventCode.trim()) {
                throw new AppError('eventCode must be a non-empty string', 400);
            }
            const normalized = updates.eventCode.toUpperCase().trim();
            const existing = await eventRepository.findByCode(normalized);
            if (existing && String(existing._id) !== id) {
                throw new AppError(`Event with code ${normalized} already exists`, 409);
            }
            updates.eventCode = normalized;
        }

        if (updates.dateTime !== undefined) {
            updates.dateTime = parseValidDate(updates.dateTime, 'Invalid event dateTime');
        }

        if (updates.ticketPrice !== undefined && updates.ticketPrice < 0) {
            throw new AppError('Ticket price must be zero or positive', 400);
        }

        if (
            updates.seatsAvailable !== undefined &&
            (!Number.isInteger(updates.seatsAvailable) || updates.seatsAvailable < 0)
        ) {
            throw new AppError('Seats available must be a non-negative integer', 400);
        }

        const updated = await eventRepository.updateById(id, updates);
        if (!updated) {
            throw new AppError('Event not found', 404);
        }

        return updated;
    }

    async deleteEvent(id: string): Promise<void> {
        const deleted = await eventRepository.deleteById(id);
        if (!deleted) {
            throw new AppError('Event not found', 404);
        }
    }
}

export const eventService = new EventService();