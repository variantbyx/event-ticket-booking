import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';

export const register = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await authService.register(req.body);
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
        const result = await authService.login(req.body);
        return res.status(200).json(result);
    } catch (err) {
        return next(err);
    }
};