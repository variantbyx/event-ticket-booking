"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventService = exports.EventService = void 0;
const errorHandler_1 = require("../middlewares/errorHandler");
const eventRepository_1 = require("../repositories/eventRepository");
const parseValidDate = (value, errorMessage) => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        throw new errorHandler_1.AppError(errorMessage, 400);
    }
    return parsed;
};
class EventService {
    async createEvent(input) {
        const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } = input;
        if (!eventCode || !name || !venue || !category || !dateTime) {
            throw new errorHandler_1.AppError('eventCode, name, venue, category, and dateTime are required', 400);
        }
        if (ticketPrice === undefined || ticketPrice < 0) {
            throw new errorHandler_1.AppError('Ticket price must be zero or positive', 400);
        }
        if (seatsAvailable === undefined || !Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
            throw new errorHandler_1.AppError('Seats available must be a non-negative integer', 400);
        }
        const parsedDate = parseValidDate(dateTime, 'Invalid event dateTime');
        const existing = await eventRepository_1.eventRepository.findByCode(eventCode);
        if (existing) {
            throw new errorHandler_1.AppError(`Event with code ${eventCode.toUpperCase()} already exists`, 409);
        }
        return eventRepository_1.eventRepository.create({
            eventCode: eventCode.toUpperCase().trim(),
            name,
            venue,
            category,
            dateTime: parsedDate,
            ticketPrice,
            seatsAvailable,
        });
    }
    async getUpcomingEvents() {
        return eventRepository_1.eventRepository.findUpcoming();
    }
    async searchEvents(rawQuery) {
        const filters = {};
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
        if (filters.startDate &&
            filters.endDate &&
            new Date(filters.startDate) > new Date(filters.endDate)) {
            throw new errorHandler_1.AppError('startDate cannot be after endDate', 400);
        }
        if (rawQuery.minPrice !== undefined && rawQuery.minPrice !== '') {
            const parsed = Number(rawQuery.minPrice);
            if (Number.isNaN(parsed) || parsed < 0) {
                throw new errorHandler_1.AppError('minPrice must be a valid non-negative number', 400);
            }
            filters.minPrice = parsed;
        }
        if (rawQuery.maxPrice !== undefined && rawQuery.maxPrice !== '') {
            const parsed = Number(rawQuery.maxPrice);
            if (Number.isNaN(parsed) || parsed < 0) {
                throw new errorHandler_1.AppError('maxPrice must be a valid non-negative number', 400);
            }
            filters.maxPrice = parsed;
        }
        if (filters.minPrice !== undefined &&
            filters.maxPrice !== undefined &&
            filters.minPrice > filters.maxPrice) {
            throw new errorHandler_1.AppError('minPrice cannot be greater than maxPrice', 400);
        }
        return eventRepository_1.eventRepository.searchUpcoming(filters);
    }
    async updateEvent(id, updates) {
        if (updates.eventCode) {
            const normalized = updates.eventCode.toUpperCase().trim();
            const existing = await eventRepository_1.eventRepository.findByCode(normalized);
            if (existing && String(existing._id) !== id) {
                throw new errorHandler_1.AppError(`Event with code ${normalized} already exists`, 409);
            }
            updates.eventCode = normalized;
        }
        if (updates.dateTime !== undefined) {
            updates.dateTime = parseValidDate(updates.dateTime, 'Invalid event dateTime');
        }
        if (updates.ticketPrice !== undefined && updates.ticketPrice < 0) {
            throw new errorHandler_1.AppError('Ticket price must be zero or positive', 400);
        }
        if (updates.seatsAvailable !== undefined &&
            (!Number.isInteger(updates.seatsAvailable) || updates.seatsAvailable < 0)) {
            throw new errorHandler_1.AppError('Seats available must be a non-negative integer', 400);
        }
        const updated = await eventRepository_1.eventRepository.updateById(id, updates);
        if (!updated) {
            throw new errorHandler_1.AppError('Event not found', 404);
        }
        return updated;
    }
    async deleteEvent(id) {
        const deleted = await eventRepository_1.eventRepository.deleteById(id);
        if (!deleted) {
            throw new errorHandler_1.AppError('Event not found', 404);
        }
    }
}
exports.EventService = EventService;
exports.eventService = new EventService();
