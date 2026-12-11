import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler';

export interface AuthPayload {
    userId: string;
    role: 'USER' | 'ADMIN';
}

export interface AuthenticatedRequest extends Request {
    user?: AuthPayload;
}

export const verifyToken = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new AppError('Authentication token missing', 401));
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        return next(new AppError('JWT_SECRET is not configured', 500));
    }

    try {
        const decoded = jwt.verify(token, secret) as AuthPayload;
        req.user = decoded;
        return next();
    } catch {
        return next(new AppError('Invalid or expired token', 401));
    }
};

export const requireAdmin = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
) => {
    if (!req.user || req.user.role !== 'ADMIN') {
        return next(new AppError('Admin access required', 403));
    }
    return next();
};