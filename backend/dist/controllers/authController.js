"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = exports.register = void 0;
const authService_1 = require("../services/authService");
const register = async (req, res, next) => {
    try {
        const user = await authService_1.authService.register(req.body);
        return res.status(201).json({ user });
    }
    catch (err) {
        return next(err);
    }
};
exports.register = register;
const login = async (req, res, next) => {
    try {
        const result = await authService_1.authService.login(req.body);
        return res.status(200).json(result);
    }
    catch (err) {
        return next(err);
    }
};
exports.login = login;
