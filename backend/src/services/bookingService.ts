import { HydratedDocument } from 'mongoose';
import { AppError } from '../middlewares/errorHandler';
import { IBooking } from '../models/Booking';
import { IEvent } from '../models/Event';
import { eventRepository } from '../repositories/eventRepository';
import { bookingRepository } from '../repositories/bookingRepository';

export class BookingService {
    async bookTickets(
        userId: string,
        eventId: string,
        tickets: unknown
    ): Promise<HydratedDocument<IBooking>> {
        if (
            typeof tickets !== 'number' ||
            !Number.isInteger(tickets) ||
            tickets < 1
        ) {
            throw new AppError('Tickets must be a positive whole number', 400);
        }

        const now = new Date();
        const existingEvent = await eventRepository.findById(eventId);
        if (!existingEvent) {
            throw new AppError('Event not found', 404);
        }

        if (existingEvent.dateTime <= now) {
            throw new AppError('Cannot book tickets for a past or started event', 400);
        }

        if (existingEvent.seatsAvailable < tickets) {
            throw new AppError('Not enough seats available', 400);
        }

        const updatedEvent = await eventRepository.decrementSeatsIfUpcomingAndAvailable(
            eventId,
            tickets,
            now
        );

        if (!updatedEvent) {
            throw new AppError('Unable to allocate seats; event may have started or sold out', 409);
        }

        try {
            return await bookingRepository.create({
                user: userId,
                event: eventId,
                tickets,
                totalPrice: Math.round(updatedEvent.ticketPrice * tickets * 100) / 100,
                status: 'confirmed',
            });
        } catch (err) {
            await eventRepository.incrementSeats(eventId, tickets);
            throw err;
        }
    }

    async addSeats(eventId: string, seats: unknown): Promise<HydratedDocument<IEvent>> {
        if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
            throw new AppError('Seats to add must be a positive whole number', 400);
        }

        const existingEvent = await eventRepository.findById(eventId);
        if (!existingEvent) {
            throw new AppError('Event not found', 404);
        }

        if (existingEvent.dateTime <= new Date()) {
            throw new AppError('Cannot add seats to a past event', 400);
        }

        const updated = await eventRepository.incrementSeats(eventId, seats);
        if (!updated) {
            throw new AppError('Event not found', 404);
        }

        return updated;
    }

    async getUserBookings(userId: string): Promise<HydratedDocument<IBooking>[]> {
        return bookingRepository.findByUserId(userId);
    }

    async cancelBooking(userId: string, bookingId: string): Promise<HydratedDocument<IBooking>> {
        const booking = await bookingRepository.findById(bookingId);
        if (!booking) {
            throw new AppError('Booking not found', 404);
        }

        if (String(booking.user) !== userId) {
            throw new AppError('You are not authorized to cancel this booking', 403);
        }

        if (booking.status === 'cancelled') {
            throw new AppError('Booking is already cancelled', 400);
        }

        const event = await eventRepository.findById(String(booking.event));
        if (!event) {
            throw new AppError('Associated event not found', 404);
        }

        if (event.dateTime <= new Date()) {
            throw new AppError('Cannot cancel booking after the event has started', 400);
        }

        const cancelledBooking = await bookingRepository.transitionToCancelledIfConfirmed(
            bookingId,
            userId
        );
        if (!cancelledBooking) {
            throw new AppError('Booking is already cancelled', 400);
        }

        await eventRepository.incrementSeats(String(booking.event), booking.tickets);
        return cancelledBooking;
    }
}

export const bookingService = new BookingService();