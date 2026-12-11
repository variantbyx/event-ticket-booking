"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.AppError = void 0;
class AppError extends Error {
    statusCode;
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}
exports.AppError = AppError;
const errorHandler = (err, _req, res, _next) => {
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
exports.errorHandler = errorHandler;
