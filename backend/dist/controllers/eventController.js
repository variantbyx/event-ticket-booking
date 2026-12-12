"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteEvent = exports.updateEvent = exports.searchEvents = exports.getUpcomingEvents = exports.createEvent = void 0;
const eventService_1 = require("../services/eventService");
const params_1 = require("../utils/params");
const createEvent = async (req, res, next) => {
    try {
        const event = await eventService_1.eventService.createEvent(req.body);
        return res.status(201).json({ event });
    }
    catch (err) {
        return next(err);
    }
};
exports.createEvent = createEvent;
const getUpcomingEvents = async (_req, res, next) => {
    try {
        const events = await eventService_1.eventService.getUpcomingEvents();
        return res.status(200).json({ events });
    }
    catch (err) {
        return next(err);
    }
};
exports.getUpcomingEvents = getUpcomingEvents;
const searchEvents = async (req, res, next) => {
    try {
        const events = await eventService_1.eventService.searchEvents(req.query);
        return res.status(200).json({ events });
    }
    catch (err) {
        return next(err);
    }
};
exports.searchEvents = searchEvents;
const updateEvent = async (req, res, next) => {
    try {
        const event = await eventService_1.eventService.updateEvent((0, params_1.getParamId)(req.params.id), req.body);
        return res.status(200).json({ event });
    }
    catch (err) {
        return next(err);
    }
};
exports.updateEvent = updateEvent;
const deleteEvent = async (req, res, next) => {
    try {
        await eventService_1.eventService.deleteEvent((0, params_1.getParamId)(req.params.id));
        return res.status(200).json({ message: 'Event deleted successfully' });
    }
    catch (err) {
        return next(err);
    }
};
exports.deleteEvent = deleteEvent;
