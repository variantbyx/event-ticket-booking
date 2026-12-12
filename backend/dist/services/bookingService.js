"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingService = exports.BookingService = void 0;
const errorHandler_1 = require("../middlewares/errorHandler");
const eventRepository_1 = require("../repositories/eventRepository");
const bookingRepository_1 = require("../repositories/bookingRepository");
class BookingService {
    async bookTickets(userId, eventId, tickets) {
        if (typeof tickets !== 'number' ||
            !Number.isInteger(tickets) ||
            tickets < 1) {
            throw new errorHandler_1.AppError('Tickets must be a positive whole number', 400);
        }
        const now = new Date();
        const existingEvent = await eventRepository_1.eventRepository.findById(eventId);
        if (!existingEvent) {
            throw new errorHandler_1.AppError('Event not found', 404);
        }
        if (existingEvent.dateTime <= now) {
            throw new errorHandler_1.AppError('Cannot book tickets for a past or started event', 400);
        }
        if (existingEvent.seatsAvailable < tickets) {
            throw new errorHandler_1.AppError('Not enough seats available', 400);
        }
        const updatedEvent = await eventRepository_1.eventRepository.decrementSeatsIfUpcomingAndAvailable(eventId, tickets, now);
        if (!updatedEvent) {
            throw new errorHandler_1.AppError('Unable to allocate seats; event may have started or sold out', 400);
        }
        try {
            return await bookingRepository_1.bookingRepository.create({
                user: userId,
                event: eventId,
                tickets,
                totalPrice: updatedEvent.ticketPrice * tickets,
                status: 'confirmed',
            });
        }
        catch (err) {
            await eventRepository_1.eventRepository.incrementSeats(eventId, tickets);
            throw err;
        }
    }
    async addSeats(eventId, seats) {
        if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
            throw new errorHandler_1.AppError('Seats to add must be a positive whole number', 400);
        }
        const updated = await eventRepository_1.eventRepository.incrementSeats(eventId, seats);
        if (!updated) {
            throw new errorHandler_1.AppError('Event not found', 404);
        }
        return updated;
    }
    async getUserBookings(userId) {
        return bookingRepository_1.bookingRepository.findByUserId(userId);
    }
    async cancelBooking(userId, bookingId) {
        const booking = await bookingRepository_1.bookingRepository.findById(bookingId);
        if (!booking) {
            throw new errorHandler_1.AppError('Booking not found', 404);
        }
        if (String(booking.user) !== userId) {
            throw new errorHandler_1.AppError('You are not authorized to cancel this booking', 403);
        }
        if (booking.status === 'cancelled') {
            throw new errorHandler_1.AppError('Booking is already cancelled', 400);
        }
        const event = await eventRepository_1.eventRepository.findById(String(booking.event));
        if (!event) {
            throw new errorHandler_1.AppError('Associated event not found', 404);
        }
        if (event.dateTime <= new Date()) {
            throw new errorHandler_1.AppError('Cannot cancel booking after the event has started', 400);
        }
        const cancelledBooking = await bookingRepository_1.bookingRepository.transitionToCancelledIfConfirmed(bookingId);
        if (!cancelledBooking) {
            throw new errorHandler_1.AppError('Booking is already cancelled', 400);
        }
        await eventRepository_1.eventRepository.incrementSeats(String(booking.event), booking.tickets);
        return cancelledBooking;
    }
}
exports.BookingService = BookingService;
exports.bookingService = new BookingService();
