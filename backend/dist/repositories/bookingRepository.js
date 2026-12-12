"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingRepository = exports.BookingRepository = void 0;
const Booking_1 = __importDefault(require("../models/Booking"));
class BookingRepository {
    async create(data) {
        return Booking_1.default.create(data);
    }
    async findById(id) {
        return Booking_1.default.findById(id);
    }
    async findByUserId(userId) {
        return Booking_1.default.find({ user: userId })
            .populate('event')
            .sort({ bookedAt: -1 });
    }
    async transitionToCancelledIfConfirmed(id) {
        return Booking_1.default.findOneAndUpdate({ _id: id, status: 'confirmed' }, { $set: { status: 'cancelled' } }, { returnDocument: 'after' });
    }
}
exports.BookingRepository = BookingRepository;
exports.bookingRepository = new BookingRepository();
