import dotenv from 'dotenv';
dotenv.config();

import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../../src/app';
import connectDB from '../../src/config/db';
import User from '../../src/models/User';
import Event from '../../src/models/Event';

describe('Events API (/api/events)', () => {
    let adminToken: string;
    let userToken: string;

    const futureDate = (daysFromNow: number) =>
        new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

    const pastDate = (daysAgo: number) =>
        new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

    beforeAll(async () => {
        await connectDB();
    }, 15000);

    beforeEach(async () => {
        await User.deleteMany({});
        await Event.deleteMany({});

        const admin = await User.create({
            name: 'Admin User',
            email: 'admin@example.com',
            passwordHash: 'hashedpassword',
            role: 'ADMIN',
        });

        const user = await User.create({
            name: 'Regular User',
            email: 'user@example.com',
            passwordHash: 'hashedpassword',
            role: 'USER',
        });

        const secret = process.env.JWT_SECRET as string;
        adminToken = jwt.sign({ userId: admin._id, role: admin.role }, secret);
        userToken = jwt.sign({ userId: user._id, role: user.role }, secret);
    });

    afterAll(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
    }, 15000);

    describe('Authentication Guard (/api/events)', () => {
        it('rejects requests without Authorization header or with an invalid token with 401', async () => {
            const noAuthRes = await request(app).get('/api/events');
            expect(noAuthRes.statusCode).toBe(401);

            const badFormatRes = await request(app)
                .get('/api/events')
                .set('Authorization', 'Basic abc123');
            expect(badFormatRes.statusCode).toBe(401);

            const invalidTokenRes = await request(app)
                .get('/api/events')
                .set('Authorization', 'Bearer invalid.jwt.token');
            expect(invalidTokenRes.statusCode).toBe(401);
        });
    });

    describe('POST /api/events', () => {
        it('allows ADMIN to create a new event and returns 201', async () => {
            const res = await request(app)
                .post('/api/events')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    eventCode: 'EVT-101',
                    name: 'Rock Night Live',
                    venue: 'Jamshedpur Arena',
                    category: 'concert',
                    dateTime: futureDate(10),
                    ticketPrice: 1200,
                    seatsAvailable: 100,
                });

            expect(res.statusCode).toBe(201);
            expect(res.body.event).toMatchObject({
                eventCode: 'EVT-101',
                name: 'Rock Night Live',
                venue: 'Jamshedpur Arena',
                category: 'concert',
                ticketPrice: 1200,
                seatsAvailable: 100,
            });
        });

        it('blocks non-admin USER from creating an event with 403', async () => {
            const res = await request(app)
                .post('/api/events')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    eventCode: 'EVT-102',
                    name: 'Unauthorized Event',
                    venue: 'Main Hall',
                    category: 'conference',
                    dateTime: futureDate(5),
                    ticketPrice: 500,
                    seatsAvailable: 50,
                });

            expect(res.statusCode).toBe(403);
        });

        it('rejects duplicate eventCode with 409', async () => {
            const payload = {
                eventCode: 'EVT-DUP',
                name: 'Tech Summit',
                venue: 'Auditorium',
                category: 'conference',
                dateTime: futureDate(7),
                ticketPrice: 800,
                seatsAvailable: 200,
            };

            await request(app)
                .post('/api/events')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(payload);

            const res = await request(app)
                .post('/api/events')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(payload);

            expect(res.statusCode).toBe(409);
        });

        it('rejects creating an event with missing fields, negative price/seats, or invalid dateTime with 400', async () => {
            const missingRes = await request(app)
                .post('/api/events')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ eventCode: 'EVT-MISS', name: 'Incomplete' });
            expect(missingRes.statusCode).toBe(400);

            const negPriceRes = await request(app)
                .post('/api/events')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    eventCode: 'EVT-NEGP',
                    name: 'Neg Price',
                    venue: 'Hall',
                    category: 'concert',
                    dateTime: futureDate(5),
                    ticketPrice: -10,
                    seatsAvailable: 10,
                });
            expect(negPriceRes.statusCode).toBe(400);

            const negSeatsRes = await request(app)
                .post('/api/events')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    eventCode: 'EVT-NEGS',
                    name: 'Neg Seats',
                    venue: 'Hall',
                    category: 'concert',
                    dateTime: futureDate(5),
                    ticketPrice: 100,
                    seatsAvailable: -5,
                });
            expect(negSeatsRes.statusCode).toBe(400);

            const badDateRes = await request(app)
                .post('/api/events')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    eventCode: 'EVT-BADDATE',
                    name: 'Bad Date',
                    venue: 'Hall',
                    category: 'concert',
                    dateTime: 'not-a-valid-date',
                    ticketPrice: 100,
                    seatsAvailable: 10,
                });
            expect(badDateRes.statusCode).toBe(400);
        });
    });

    describe('GET /api/events & GET /api/events/search', () => {
        beforeEach(async () => {
            await Event.create([
                {
                    eventCode: 'EVT-PAST',
                    name: 'Old Jazz Night',
                    venue: 'Club One',
                    category: 'concert',
                    dateTime: pastDate(3),
                    ticketPrice: 400,
                    seatsAvailable: 20,
                },
                {
                    eventCode: 'EVT-FUT-1',
                    name: 'Indie Music Fest',
                    venue: 'Open Grounds',
                    category: 'concert',
                    dateTime: futureDate(5),
                    ticketPrice: 1000,
                    seatsAvailable: 150,
                },
                {
                    eventCode: 'EVT-FUT-2',
                    name: 'AI Developers Conf',
                    venue: 'Tech Park',
                    category: 'conference',
                    dateTime: futureDate(15),
                    ticketPrice: 2500,
                    seatsAvailable: 80,
                },
            ]);
        });

        it('returns only upcoming events on GET /api/events', async () => {
            const res = await request(app)
                .get('/api/events')
                .set('Authorization', `Bearer ${userToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.events).toHaveLength(2);
            const codes = res.body.events.map((e: { eventCode: string }) => e.eventCode);
            expect(codes).not.toContain('EVT-PAST');
        });

        it('filters upcoming events by category and price range on GET /api/events/search', async () => {
            const res = await request(app)
                .get('/api/events/search')
                .query({ category: 'concert', maxPrice: 1500 })
                .set('Authorization', `Bearer ${userToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.events).toHaveLength(1);
            expect(res.body.events[0].eventCode).toBe('EVT-FUT-1');
        });

        it('filters upcoming events by name, venue, startDate, endDate, and minPrice', async () => {
            const byNameRes = await request(app)
                .get('/api/events/search')
                .query({ name: 'Indie', venue: 'Open' })
                .set('Authorization', `Bearer ${userToken}`);
            expect(byNameRes.statusCode).toBe(200);
            expect(byNameRes.body.events).toHaveLength(1);
            expect(byNameRes.body.events[0].eventCode).toBe('EVT-FUT-1');

            const byRangeRes = await request(app)
                .get('/api/events/search')
                .query({
                    startDate: futureDate(10),
                    endDate: futureDate(20),
                    minPrice: 2000,
                })
                .set('Authorization', `Bearer ${userToken}`);
            expect(byRangeRes.statusCode).toBe(200);
            expect(byRangeRes.body.events).toHaveLength(1);
            expect(byRangeRes.body.events[0].eventCode).toBe('EVT-FUT-2');

            const regexSafeRes = await request(app)
                .get('/api/events/search')
                .query({ name: 'Indie (Test) [Live] +' })
                .set('Authorization', `Bearer ${userToken}`);
            expect(regexSafeRes.statusCode).toBe(200);
            expect(regexSafeRes.body.events).toHaveLength(0);
        });

        it('rejects invalid price and date search parameters with 400', async () => {
            const badMinPrice = await request(app)
                .get('/api/events/search')
                .query({ minPrice: 'abc' })
                .set('Authorization', `Bearer ${userToken}`);
            expect(badMinPrice.statusCode).toBe(400);

            const badMaxPrice = await request(app)
                .get('/api/events/search')
                .query({ maxPrice: -5 })
                .set('Authorization', `Bearer ${userToken}`);
            expect(badMaxPrice.statusCode).toBe(400);

            const invertedPrice = await request(app)
                .get('/api/events/search')
                .query({ minPrice: 2000, maxPrice: 500 })
                .set('Authorization', `Bearer ${userToken}`);
            expect(invertedPrice.statusCode).toBe(400);

            const badStartDate = await request(app)
                .get('/api/events/search')
                .query({ startDate: 'invalid-date' })
                .set('Authorization', `Bearer ${userToken}`);
            expect(badStartDate.statusCode).toBe(400);

            const badEndDate = await request(app)
                .get('/api/events/search')
                .query({ endDate: 'invalid-date' })
                .set('Authorization', `Bearer ${userToken}`);
            expect(badEndDate.statusCode).toBe(400);

            const invertedDates = await request(app)
                .get('/api/events/search')
                .query({ startDate: futureDate(10), endDate: futureDate(2) })
                .set('Authorization', `Bearer ${userToken}`);
            expect(invertedDates.statusCode).toBe(400);
        });
    });

    describe('PUT & DELETE /api/events/:id', () => {
        it('allows ADMIN to update and delete an event', async () => {
            const created = await Event.create({
                eventCode: 'EVT-EDIT',
                name: 'Initial Title',
                venue: 'City Stadium',
                category: 'sports',
                dateTime: futureDate(12),
                ticketPrice: 600,
                seatsAvailable: 300,
            });

            const updateRes = await request(app)
                .put(`/api/events/${created._id}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ name: 'Updated Championship', ticketPrice: 750 });

            expect(updateRes.statusCode).toBe(200);
            expect(updateRes.body.event.name).toBe('Updated Championship');
            expect(updateRes.body.event.ticketPrice).toBe(750);

            const deleteRes = await request(app)
                .delete(`/api/events/${created._id}`)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(deleteRes.statusCode).toBe(200);
        });

        it('validates duplicate code (409), invalid fields (400), and missing/invalid IDs (404/400) on update & delete', async () => {
            const first = await Event.create({
                eventCode: 'EVT-ONE',
                name: 'Event One',
                venue: 'Venue A',
                category: 'concert',
                dateTime: futureDate(8),
                ticketPrice: 500,
                seatsAvailable: 100,
            });
            const second = await Event.create({
                eventCode: 'EVT-TWO',
                name: 'Event Two',
                venue: 'Venue B',
                category: 'sports',
                dateTime: futureDate(9),
                ticketPrice: 700,
                seatsAvailable: 50,
            });

            const dupCodeRes = await request(app)
                .put(`/api/events/${second._id}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ eventCode: 'EVT-ONE' });
            expect(dupCodeRes.statusCode).toBe(409);

            const badDateRes = await request(app)
                .put(`/api/events/${first._id}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ dateTime: 'not-a-date' });
            expect(badDateRes.statusCode).toBe(400);

            const negPriceRes = await request(app)
                .put(`/api/events/${first._id}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ ticketPrice: -100 });
            expect(negPriceRes.statusCode).toBe(400);

            const badSeatsRes = await request(app)
                .put(`/api/events/${first._id}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ seatsAvailable: -1 });
            expect(badSeatsRes.statusCode).toBe(400);

            const nonExistentId = new mongoose.Types.ObjectId().toString();
            const updateNotFoundRes = await request(app)
                .put(`/api/events/${nonExistentId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ name: 'Ghost Event' });
            expect(updateNotFoundRes.statusCode).toBe(404);

            const deleteNotFoundRes = await request(app)
                .delete(`/api/events/${nonExistentId}`)
                .set('Authorization', `Bearer ${adminToken}`);
            expect(deleteNotFoundRes.statusCode).toBe(404);

            const invalidIdRes = await request(app)
                .delete('/api/events/not-an-object-id')
                .set('Authorization', `Bearer ${adminToken}`);
            expect(invalidIdRes.statusCode).toBe(400);
        });

        it('allows updating an event with its own normalized eventCode and rejects case/whitespace duplicates or empty codes', async () => {
            const ev1 = await Event.create({
                eventCode: 'EVT-SELF',
                name: 'Self Event',
                venue: 'Hall A',
                category: 'concert',
                dateTime: futureDate(6),
                ticketPrice: 500,
                seatsAvailable: 40,
            });
            const ev2 = await Event.create({
                eventCode: 'EVT-OTHER',
                name: 'Other Event',
                venue: 'Hall B',
                category: 'sports',
                dateTime: futureDate(7),
                ticketPrice: 600,
                seatsAvailable: 50,
            });

            const selfRes = await request(app)
                .put(`/api/events/${ev1._id}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ eventCode: ' evt-self ', venue: 'Hall Updated' });
            expect(selfRes.statusCode).toBe(200);
            expect(selfRes.body.event.eventCode).toBe('EVT-SELF');
            expect(selfRes.body.event.venue).toBe('Hall Updated');

            const caseDupRes = await request(app)
                .put(`/api/events/${ev2._id}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ eventCode: '  evt-self  ' });
            expect(caseDupRes.statusCode).toBe(409);

            for (const badCode of ['', '   ', null]) {
                const emptyCodeRes = await request(app)
                    .put(`/api/events/${ev1._id}`)
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send({ eventCode: badCode });
                expect(emptyCodeRes.statusCode).toBe(400);
            }
        });

        it('handles concurrent duplicate event creation via unique index with 409', async () => {
            const payload = {
                eventCode: 'EVT-RACE',
                name: 'Race Event',
                venue: 'Arena',
                category: 'sports',
                dateTime: futureDate(10),
                ticketPrice: 300,
                seatsAvailable: 50,
            };

            const results = await Promise.all([
                request(app)
                    .post('/api/events')
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send(payload),
                request(app)
                    .post('/api/events')
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send(payload),
            ]);

            const statuses = results.map((r) => r.statusCode).sort();
            expect(statuses).toEqual([201, 409]);
        });
    });
});