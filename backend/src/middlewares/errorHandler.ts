import { ErrorRequestHandler, NextFunction, Request, Response } from 'express';

export class AppError extends Error {
    public readonly statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.statusCode = statusCode;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

interface MongoErrorLike extends Error {
    code?: number;
    statusCode?: number;
    keyPattern?: Record<string, unknown>;
    errors?: Record<string, { message: string }>;
}

export const errorHandler: ErrorRequestHandler = (
    err: MongoErrorLike,
    _req: Request,
    res: Response,
    _next: NextFunction
) => {
    // Handle MongoDB duplicate key error (e.g., duplicate email or eventCode)
    if (err.code === 11000) {
        const field = Object.keys(err.keyPattern || {})[0] || 'field';
        res.status(409).json({
            error: `Duplicate value for ${field}. It must be unique.`,
        });
        return;
    }

    // Handle Mongoose validation errors
    if (err.name === 'ValidationError' && err.errors) {
        const messages = Object.values(err.errors).map((e) => e.message);
        res.status(400).json({ error: messages.join(', ') });
        return;
    }

    // Handle invalid MongoDB ObjectId
    if (err.name === 'CastError') {
        res.status(400).json({ error: 'Invalid ID format' });
        return;
    }

    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';
    res.status(statusCode).json({ error: message });
};
