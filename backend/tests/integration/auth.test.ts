import dotenv from 'dotenv';
dotenv.config();

import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../src/app';
import connectDB from '../../src/config/db';
import User from '../../src/models/User';

describe('Auth API (/api/auth)', () => {
    beforeAll(async () => {
        await connectDB();
    }, 15000);

    beforeEach(async () => {
        await User.deleteMany({});
    });

    afterAll(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
    }, 15000);

    // these are 4 test cases we have written on the basis of system is built (Auth model)

    describe('POST /api/auth/register', () => {
        it('registers a new user and returns 201 without passwordHash', async () => {
            const res = await request(app).post('/api/auth/register').send({
                name: 'Lukesh',
                email: 'lukesh@example.com',
                password: 'Password@123',
            });

            expect(res.statusCode).toBe(201);
            expect(res.body.user).toMatchObject({
                name: 'Lukesh',
                email: 'lukesh@example.com',
                role: 'USER',
            });
            expect(res.body.user.passwordHash).toBeUndefined();
        });

        it('rejects duplicate email registration with 409', async () => {
            await request(app).post('/api/auth/register').send({
                name: 'User One',
                email: 'dup@example.com',
                password: 'Password@123',
            });

            const res = await request(app).post('/api/auth/register').send({
                name: 'User Two',
                email: 'dup@example.com',
                password: 'Password@123',
            });

            expect(res.statusCode).toBe(409);
        });

        it('rejects registration with missing fields, invalid email, or short password with 400', async () => {
            const missingRes = await request(app).post('/api/auth/register').send({
                name: 'Incomplete User',
            });
            expect(missingRes.statusCode).toBe(400);

            const emptyBodyRes = await request(app).post('/api/auth/register');
            expect(emptyBodyRes.statusCode).toBe(400);

            const badEmailRes = await request(app).post('/api/auth/register').send({
                name: 'Bad Email',
                email: 'not-an-email',
                password: 'Password@123',
            });
            expect(badEmailRes.statusCode).toBe(400);

            const shortPwdRes = await request(app).post('/api/auth/register').send({
                name: 'Short Pwd',
                email: 'short@example.com',
                password: '12345',
            });
            expect(shortPwdRes.statusCode).toBe(400);
        });
    });

    describe('POST /api/auth/login', () => {
        beforeEach(async () => {
            await request(app).post('/api/auth/register').send({
                name: 'Login User',
                email: 'login@example.com',
                password: 'Password@123',
            });
        });

        it('logs in with valid credentials and returns a JWT token', async () => {
            const res = await request(app).post('/api/auth/login').send({
                email: 'login@example.com',
                password: 'Password@123',
            });

            expect(res.statusCode).toBe(200);
            expect(res.body.token).toBeDefined();
            expect(res.body.user.email).toBe('login@example.com');
        });

        it('rejects invalid password with 401', async () => {
            const res = await request(app).post('/api/auth/login').send({
                email: 'login@example.com',
                password: 'WrongPassword',
            });

            expect(res.statusCode).toBe(401);
        });

        it('rejects login with missing email or password with 400', async () => {
            const missingPwdRes = await request(app).post('/api/auth/login').send({
                email: 'login@example.com',
            });
            expect(missingPwdRes.statusCode).toBe(400);

            const missingEmailRes = await request(app).post('/api/auth/login').send({
                password: 'Password@123',
            });
            expect(missingEmailRes.statusCode).toBe(400);

            const emptyBodyRes = await request(app).post('/api/auth/login');
            expect(emptyBodyRes.statusCode).toBe(400);
        });
    });
});