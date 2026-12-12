"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventRepository = exports.EventRepository = void 0;
const Event_1 = __importDefault(require("../models/Event"));
class EventRepository {
    async create(data) {
        return Event_1.default.create(data);
    }
    async findById(id) {
        return Event_1.default.findById(id);
    }
    async findByCode(eventCode) {
        return Event_1.default.findOne({ eventCode: eventCode.toUpperCase().trim() });
    }
    async findUpcoming() {
        return Event_1.default.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 });
    }
    async searchUpcoming(filters) {
        const now = new Date();
        const query = {
            dateTime: { $gt: now },
        };
        if (filters.name) {
            query.name = { $regex: filters.name, $options: 'i' };
        }
        if (filters.venue) {
            query.venue = { $regex: filters.venue, $options: 'i' };
        }
        if (filters.category) {
            query.category = filters.category.toLowerCase().trim();
        }
        if (filters.startDate || filters.endDate) {
            const dateCondition = { $gt: now };
            if (filters.startDate) {
                const start = new Date(filters.startDate);
                if (start > now)
                    dateCondition.$gte = start;
            }
            if (filters.endDate) {
                dateCondition.$lte = new Date(filters.endDate);
            }
            query.dateTime = dateCondition;
        }
        if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
            const priceCondition = {};
            if (filters.minPrice !== undefined)
                priceCondition.$gte = filters.minPrice;
            if (filters.maxPrice !== undefined)
                priceCondition.$lte = filters.maxPrice;
            query.ticketPrice = priceCondition;
        }
        return Event_1.default.find(query).sort({ dateTime: 1 });
    }
    async updateById(id, updates) {
        return Event_1.default.findByIdAndUpdate(id, updates, {
            returnDocument: 'after',
            runValidators: true,
        });
    }
    async deleteById(id) {
        return Event_1.default.findByIdAndDelete(id);
    }
    async decrementSeatsIfUpcomingAndAvailable(eventId, tickets, now) {
        return Event_1.default.findOneAndUpdate({
            _id: eventId,
            dateTime: { $gt: now },
            seatsAvailable: { $gte: tickets },
        }, { $inc: { seatsAvailable: -tickets } }, { returnDocument: 'after' });
    }
    async incrementSeats(eventId, seats) {
        return Event_1.default.findByIdAndUpdate(eventId, { $inc: { seatsAvailable: seats } }, { returnDocument: 'after' });
    }
}
exports.EventRepository = EventRepository;
exports.eventRepository = new EventRepository();
