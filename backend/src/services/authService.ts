import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { AppError } from '../middlewares/errorHandler';
import { userRepository } from '../repositories/userRepository';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export class AuthService {
    private generateToken(userId: string, role: 'USER' | 'ADMIN'): string {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new AppError('JWT_SECRET is not configured', 500);
        }

        const options: SignOptions = {
            expiresIn: (process.env.JWT_EXPIRES_IN || '1d') as SignOptions['expiresIn'],
        };

        return jwt.sign({ userId, role }, secret, options);
    }

    async register(input: {
        name: string;
        email: string;
        password: string;
        role?: 'USER' | 'ADMIN';
    }) {
        const { name, email, password, role } = input;

        if (!name || !email || !password) {
            throw new AppError('Name, email, and password are required', 400);
        }

        if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
            throw new AppError('Please provide a valid email address', 400);
        }

        if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
            throw new AppError(
                `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
                400
            );
        }

        const existing = await userRepository.findByEmail(email);
        if (existing) {
            throw new AppError('Email is already registered', 409);
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await userRepository.create({
            name,
            email,
            passwordHash,
            role: role || 'USER',
        });

        return {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
        };
    }

    async login(input: { email: string; password: string }) {
        const { email, password } = input;

        if (!email || !password) {
            throw new AppError('Email and password are required', 400);
        }

        const user = await userRepository.findByEmail(email);
        if (!user) {
            throw new AppError('Invalid email or password', 401);
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            throw new AppError('Invalid email or password', 401);
        }

        const token = this.generateToken(String(user._id), user.role);

        return {
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        };
    }
}

export const authService = new AuthService();