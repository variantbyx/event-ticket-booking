"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const errorHandler_1 = require("../middlewares/errorHandler");
const userRepository_1 = require("../repositories/userRepository");
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
class AuthService {
    generateToken(userId, role) {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new errorHandler_1.AppError('JWT_SECRET is not configured', 500);
        }
        const options = {
            expiresIn: (process.env.JWT_EXPIRES_IN || '1d'),
        };
        return jsonwebtoken_1.default.sign({ userId, role }, secret, options);
    }
    async register(input) {
        const { name, email, password, role } = input;
        if (!name || !email || !password) {
            throw new errorHandler_1.AppError('Name, email, and password are required', 400);
        }
        if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
            throw new errorHandler_1.AppError('Please provide a valid email address', 400);
        }
        if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
            throw new errorHandler_1.AppError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`, 400);
        }
        const existing = await userRepository_1.userRepository.findByEmail(email);
        if (existing) {
            throw new errorHandler_1.AppError('Email is already registered', 409);
        }
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const user = await userRepository_1.userRepository.create({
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
    async login(input) {
        const { email, password } = input;
        if (!email || !password) {
            throw new errorHandler_1.AppError('Email and password are required', 400);
        }
        const user = await userRepository_1.userRepository.findByEmail(email);
        if (!user) {
            throw new errorHandler_1.AppError('Invalid email or password', 401);
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!isMatch) {
            throw new errorHandler_1.AppError('Invalid email or password', 401);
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
exports.AuthService = AuthService;
exports.authService = new AuthService();
