import { HydratedDocument } from 'mongoose';
import Booking, { IBooking } from '../models/Booking';

export class BookingRepository {
    async create(data: {
        user: string;
        event: string;
        tickets: number;
        totalPrice: number;
        status?: 'confirmed' | 'cancelled';
    }): Promise<HydratedDocument<IBooking>> {
        return Booking.create(data);
    }

    async findById(id: string): Promise<HydratedDocument<IBooking> | null> {
        return Booking.findById(id);
    }

    async findByUserId(userId: string): Promise<HydratedDocument<IBooking>[]> {
        return Booking.find({ user: userId })
            .populate('event')
            .sort({ bookedAt: -1 });
    }

    async transitionToCancelledIfConfirmed(
        id: string,
        userId: string
    ): Promise<HydratedDocument<IBooking> | null> {
        return Booking.findOneAndUpdate(
            { _id: id, user: userId, status: 'confirmed' },
            { $set: { status: 'cancelled' } },
            { returnDocument: 'after' }
        );
    }
}

export const bookingRepository = new BookingRepository();