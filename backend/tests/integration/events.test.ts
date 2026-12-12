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
    });
});