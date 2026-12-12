import dotenv from 'dotenv';
dotenv.config();

import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../../src/app';
import connectDB from '../../src/config/db';
import User from '../../src/models/User';
import Event from '../../src/models/Event';
import Booking from '../../src/models/Booking';

describe('Bookings & Seat Allocation API', () => {
    let adminToken: string;
    let userToken: string;
    let otherUserToken: string;
    let userId: string;

    const futureDate = (daysFromNow: number) =>
        new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

    const pastDate = (daysAgo: number) =>
        new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

    beforeAll(async () => {
        await connectDB();
    }, 15000);

    beforeEach(async () => {
        await Booking.deleteMany({});
        await Event.deleteMany({});
        await User.deleteMany({});

        const admin = await User.create({
            name: 'Admin User',
            email: 'admin@example.com',
            passwordHash: 'hashed',
            role: 'ADMIN',
        });

        const user = await User.create({
            name: 'Primary User',
            email: 'user@example.com',
            passwordHash: 'hashed',
            role: 'USER',
        });

        const otherUser = await User.create({
            name: 'Other User',
            email: 'other@example.com',
            passwordHash: 'hashed',
            role: 'USER',
        });

        userId = String(user._id);
        const secret = process.env.JWT_SECRET as string;
        adminToken = jwt.sign({ userId: admin._id, role: admin.role }, secret);
        userToken = jwt.sign({ userId: user._id, role: user.role }, secret);
        otherUserToken = jwt.sign({ userId: otherUser._id, role: otherUser.role }, secret);
    });

    afterAll(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
    }, 15000);

    describe('POST /api/events/:id/book', () => {
        it('books valid tickets, snapshots totalPrice, and decrements seatsAvailable', async () => {
            const event = await Event.create({
                eventCode: 'BOOK-01',
                name: 'Symphony Night',
                venue: 'Grand Hall',
                category: 'concert',
                dateTime: futureDate(7),
                ticketPrice: 500,
                seatsAvailable: 10,
            });

            const res = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 3 });

            expect(res.statusCode).toBe(201);
            expect(res.body.booking).toMatchObject({
                tickets: 3,
                totalPrice: 1500,
                status: 'confirmed',
            });

            const updatedEvent = await Event.findById(event._id);
            expect(updatedEvent?.seatsAvailable).toBe(7);
        });

        it('rejects booking when requested tickets exceed seatsAvailable or are invalid', async () => {
            const event = await Event.create({
                eventCode: 'BOOK-02',
                name: 'Limited Workshop',
                venue: 'Room 101',
                category: 'conference',
                dateTime: futureDate(4),
                ticketPrice: 300,
                seatsAvailable: 2,
            });

            const overRes = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 5 });
            expect(overRes.statusCode).toBe(400);

            const zeroRes = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 0 });
            expect(zeroRes.statusCode).toBe(400);

            const floatRes = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 1.5 });
            expect(floatRes.statusCode).toBe(400);
        });

        it('rejects booking for an event in the past', async () => {
            const pastEvent = await Event.create({
                eventCode: 'BOOK-PAST',
                name: 'Yesterday Show',
                venue: 'Old Theatre',
                category: 'theatre',
                dateTime: pastDate(1),
                ticketPrice: 250,
                seatsAvailable: 20,
            });

            const res = await request(app)
                .post(`/api/events/${pastEvent._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 1 });

            expect(res.statusCode).toBe(400);
        });

        it('returns 404 when booking tickets for a non-existent event ObjectId', async () => {
            const nonExistentId = new mongoose.Types.ObjectId().toString();
            const res = await request(app)
                .post(`/api/events/${nonExistentId}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 2 });

            expect(res.statusCode).toBe(404);
        });

        it('rejects non-numeric, negative, and null ticket payloads without mutating seatsAvailable', async () => {
            const event = await Event.create({
                eventCode: 'BOOK-TYPES',
                name: 'Type Check Event',
                venue: 'Main Hall',
                category: 'conference',
                dateTime: futureDate(6),
                ticketPrice: 250,
                seatsAvailable: 10,
            });

            for (const tickets of ['2', -3, null]) {
                const res = await request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set('Authorization', `Bearer ${userToken}`)
                    .send({ tickets });
                expect(res.statusCode).toBe(400);
            }

            const refreshed = await Event.findById(event._id);
            expect(refreshed?.seatsAvailable).toBe(10);
        });

        it('prevents overbooking under concurrent requests for remaining seats', async () => {
            const event = await Event.create({
                eventCode: 'RACE-BOOK',
                name: 'Concurrent Show',
                venue: 'Hall',
                category: 'concert',
                dateTime: futureDate(5),
                ticketPrice: 200,
                seatsAvailable: 5,
            });

            const results = await Promise.all([
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set('Authorization', `Bearer ${userToken}`)
                    .send({ tickets: 2 }),
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set('Authorization', `Bearer ${otherUserToken}`)
                    .send({ tickets: 2 }),
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send({ tickets: 2 }),
            ]);

            const successes = results.filter((r) => r.statusCode === 201);
            const conflicts = results.filter((r) => r.statusCode === 409);
            expect(successes).toHaveLength(2);
            expect(conflicts).toHaveLength(1);

            const refreshed = await Event.findById(event._id);
            expect(refreshed?.seatsAvailable).toBe(1);
        });

        it('snapshots totalPrice with 2-decimal precision, ignores client totalPrice, handles free events, and survives price updates or event deletion', async () => {
            const decimalEvent = await Event.create({
                eventCode: 'PRICE-DEC',
                name: 'Decimal Price Event',
                venue: 'Hall',
                category: 'conference',
                dateTime: futureDate(5),
                ticketPrice: 199.99,
                seatsAvailable: 10,
            });
            const freeEvent = await Event.create({
                eventCode: 'PRICE-FREE',
                name: 'Free Community Meetup',
                venue: 'Town Hall',
                category: 'conference',
                dateTime: futureDate(6),
                ticketPrice: 0,
                seatsAvailable: 20,
            });

            const decimalBookRes = await request(app)
                .post(`/api/events/${decimalEvent._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 3, totalPrice: 1 });
            expect(decimalBookRes.statusCode).toBe(201);
            expect(decimalBookRes.body.booking.totalPrice).toBe(599.97);

            const freeBookRes = await request(app)
                .post(`/api/events/${freeEvent._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 2 });
            expect(freeBookRes.statusCode).toBe(201);
            expect(freeBookRes.body.booking.totalPrice).toBe(0);

            await Event.findByIdAndUpdate(decimalEvent._id, { ticketPrice: 999 });
            await Event.findByIdAndDelete(freeEvent._id);

            const myRes = await request(app)
                .get('/api/bookings/me')
                .set('Authorization', `Bearer ${userToken}`);
            expect(myRes.statusCode).toBe(200);
            expect(myRes.body.bookings).toHaveLength(2);

            const decBooking = myRes.body.bookings.find(
                (b: { _id: string }) => b._id === decimalBookRes.body.booking._id
            );
            const freeBooking = myRes.body.bookings.find(
                (b: { _id: string }) => b._id === freeBookRes.body.booking._id
            );
            expect(decBooking.totalPrice).toBe(599.97);
            expect(freeBooking.totalPrice).toBe(0);
            expect(freeBooking.event).toBeNull();
        });
    });

    describe('POST /api/events/:id/add-seats', () => {
        it('allows ADMIN to add seats and blocks regular USER with 403', async () => {
            const event = await Event.create({
                eventCode: 'SEATS-01',
                name: 'Cricket Final',
                venue: 'Keenan Stadium',
                category: 'sports',
                dateTime: futureDate(10),
                ticketPrice: 1000,
                seatsAvailable: 50,
            });

            const forbiddenRes = await request(app)
                .post(`/api/events/${event._id}/add-seats`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ seats: 25 });
            expect(forbiddenRes.statusCode).toBe(403);

            const adminRes = await request(app)
                .post(`/api/events/${event._id}/add-seats`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ seats: 25 });

            expect(adminRes.statusCode).toBe(200);
            expect(adminRes.body.event.seatsAvailable).toBe(75);
        });

        it('returns 400 for invalid seat counts and 404 for a non-existent event ObjectId', async () => {
            const event = await Event.create({
                eventCode: 'SEATS-VAL',
                name: 'Seat Validation Event',
                venue: 'Main Hall',
                category: 'conference',
                dateTime: futureDate(8),
                ticketPrice: 400,
                seatsAvailable: 20,
            });

            for (const seats of [0, -5, 2.5]) {
                const badRes = await request(app)
                    .post(`/api/events/${event._id}/add-seats`)
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send({ seats });
                expect(badRes.statusCode).toBe(400);
            }

            const nonExistentId = new mongoose.Types.ObjectId().toString();
            const notFoundRes = await request(app)
                .post(`/api/events/${nonExistentId}/add-seats`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ seats: 10 });
            expect(notFoundRes.statusCode).toBe(404);

            const pastEvent = await Event.create({
                eventCode: 'SEATS-PAST',
                name: 'Past Event',
                venue: 'Old Hall',
                category: 'theatre',
                dateTime: pastDate(2),
                ticketPrice: 300,
                seatsAvailable: 5,
            });
            const pastRes = await request(app)
                .post(`/api/events/${pastEvent._id}/add-seats`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ seats: 10 });
            expect(pastRes.statusCode).toBe(400);

            const refreshedPast = await Event.findById(pastEvent._id);
            expect(refreshedPast?.seatsAvailable).toBe(5);
        });
    });

    describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
        it('fetches current user bookings and cancels a valid booking while restoring seats', async () => {
            const event = await Event.create({
                eventCode: 'CANC-01',
                name: 'Comedy Special',
                venue: 'City Auditorium',
                category: 'theatre',
                dateTime: futureDate(6),
                ticketPrice: 400,
                seatsAvailable: 10,
            });

            const bookRes = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 4 });

            const bookingId = bookRes.body.booking._id;

            const myBookingsRes = await request(app)
                .get('/api/bookings/me')
                .set('Authorization', `Bearer ${userToken}`);

            expect(myBookingsRes.statusCode).toBe(200);
            expect(myBookingsRes.body.bookings).toHaveLength(1);

            // Another user cannot cancel this booking
            const unauthorizedCancel = await request(app)
                .post(`/api/bookings/${bookingId}/cancel`)
                .set('Authorization', `Bearer ${otherUserToken}`);
            expect(unauthorizedCancel.statusCode).toBe(403);

            // Owner cancels successfully
            const cancelRes = await request(app)
                .post(`/api/bookings/${bookingId}/cancel`)
                .set('Authorization', `Bearer ${userToken}`);

            expect(cancelRes.statusCode).toBe(200);
            expect(cancelRes.body.booking.status).toBe('cancelled');

            const refreshedEvent = await Event.findById(event._id);
            expect(refreshedEvent?.seatsAvailable).toBe(10);

            // Double cancellation is rejected
            const secondCancel = await request(app)
                .post(`/api/bookings/${bookingId}/cancel`)
                .set('Authorization', `Bearer ${userToken}`);
            expect(secondCancel.statusCode).toBe(400);
        });

        it('rejects cancellation once the event has already started', async () => {
            const event = await Event.create({
                eventCode: 'CANC-PAST',
                name: 'Started Event',
                venue: 'Main Arena',
                category: 'sports',
                dateTime: pastDate(1),
                ticketPrice: 500,
                seatsAvailable: 10,
            });

            const booking = await Booking.create({
                user: userId,
                event: event._id,
                tickets: 2,
                totalPrice: 1000,
                status: 'confirmed',
            });

            const res = await request(app)
                .post(`/api/bookings/${booking._id}/cancel`)
                .set('Authorization', `Bearer ${userToken}`);

            expect(res.statusCode).toBe(400);
        });

        it('returns 404 for non-existent booking ID and 400 for invalid booking ID format on cancel', async () => {
            const nonExistentId = new mongoose.Types.ObjectId().toString();
            const notFoundRes = await request(app)
                .post(`/api/bookings/${nonExistentId}/cancel`)
                .set('Authorization', `Bearer ${userToken}`);
            expect(notFoundRes.statusCode).toBe(404);

            const invalidIdRes = await request(app)
                .post('/api/bookings/invalid-booking-id/cancel')
                .set('Authorization', `Bearer ${userToken}`);
            expect(invalidIdRes.statusCode).toBe(400);
        });

        it('prevents seat inflation on concurrent cancel requests and blocks admin cancelling another user booking', async () => {
            const event = await Event.create({
                eventCode: 'RACE-CANC',
                name: 'Cancel Race Event',
                venue: 'Hall',
                category: 'theatre',
                dateTime: futureDate(5),
                ticketPrice: 300,
                seatsAvailable: 10,
            });

            const bookRes = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set('Authorization', `Bearer ${userToken}`)
                .send({ tickets: 4 });
            const bookingId = bookRes.body.booking._id;

            const adminCancel = await request(app)
                .post(`/api/bookings/${bookingId}/cancel`)
                .set('Authorization', `Bearer ${adminToken}`);
            expect(adminCancel.statusCode).toBe(403);

            const cancelResults = await Promise.all([
                request(app)
                    .post(`/api/bookings/${bookingId}/cancel`)
                    .set('Authorization', `Bearer ${userToken}`),
                request(app)
                    .post(`/api/bookings/${bookingId}/cancel`)
                    .set('Authorization', `Bearer ${userToken}`),
            ]);

            const statuses = cancelResults.map((r) => r.statusCode).sort();
            expect(statuses).toEqual([200, 400]);

            const refreshed = await Event.findById(event._id);
            expect(refreshed?.seatsAvailable).toBe(10);
        });
    });
});