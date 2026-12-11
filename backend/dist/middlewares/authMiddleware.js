"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = exports.verifyToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const errorHandler_1 = require("./errorHandler");
const verifyToken = (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new errorHandler_1.AppError('Authentication token missing', 401));
    }
    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        return next(new errorHandler_1.AppError('JWT_SECRET is not configured', 500));
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, secret);
        req.user = decoded;
        return next();
    }
    catch {
        return next(new errorHandler_1.AppError('Invalid or expired token', 401));
    }
};
exports.verifyToken = verifyToken;
const requireAdmin = (req, _res, next) => {
    if (!req.user || req.user.role !== 'ADMIN') {
        return next(new errorHandler_1.AppError('Admin access required', 403));
    }
    return next();
};
exports.requireAdmin = requireAdmin;
