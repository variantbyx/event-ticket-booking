"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelBooking = exports.getMyBookings = exports.addEventSeats = exports.bookEventTickets = void 0;
const bookingService_1 = require("../services/bookingService");
const params_1 = require("../utils/params");
const bookEventTickets = async (req, res, next) => {
    try {
        const body = req.body ?? {};
        const booking = await bookingService_1.bookingService.bookTickets(req.user.userId, (0, params_1.getParamId)(req.params.id), body.tickets);
        return res.status(201).json({ booking });
    }
    catch (err) {
        return next(err);
    }
};
exports.bookEventTickets = bookEventTickets;
const addEventSeats = async (req, res, next) => {
    try {
        const body = req.body ?? {};
        const event = await bookingService_1.bookingService.addSeats((0, params_1.getParamId)(req.params.id), body.seats);
        return res.status(200).json({ event });
    }
    catch (err) {
        return next(err);
    }
};
exports.addEventSeats = addEventSeats;
const getMyBookings = async (req, res, next) => {
    try {
        const bookings = await bookingService_1.bookingService.getUserBookings(req.user.userId);
        return res.status(200).json({ bookings });
    }
    catch (err) {
        return next(err);
    }
};
exports.getMyBookings = getMyBookings;
const cancelBooking = async (req, res, next) => {
    try {
        const booking = await bookingService_1.bookingService.cancelBooking(req.user.userId, (0, params_1.getParamId)(req.params.id));
        return res.status(200).json({ booking });
    }
    catch (err) {
        return next(err);
    }
};
exports.cancelBooking = cancelBooking;
