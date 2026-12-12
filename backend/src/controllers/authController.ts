import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';

export const register = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const body = req.body ?? {};
        const user = await authService.register(body);
        return res.status(201).json({ user });
    } catch (err) {
        return next(err);
    }
};

export const login = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const body = req.body ?? {};
        const result = await authService.login(body);
        return res.status(200).json(result);
    } catch (err) {
        return next(err);
    }
};