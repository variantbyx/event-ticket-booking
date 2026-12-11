import mongoose, { Schema, Model, Types } from 'mongoose';

export interface IBooking {
    user: Types.ObjectId;
    event: Types.ObjectId;
    tickets: number;
    totalPrice: number;
    bookedAt: Date;
    status: 'confirmed' | 'cancelled';
    createdAt?: Date;
    updatedAt?: Date;
}

const bookingSchema = new Schema<IBooking>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        event: {
            type: Schema.Types.ObjectId,
            ref: 'Event',
            required: true,
        },
        tickets: {
            type: Number,
            required: true,
            min: [1, 'At least 1 ticket must be booked'],
        },
        totalPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        bookedAt: {
            type: Date,
            default: Date.now,
        },
        status: {
            type: String,
            enum: ['confirmed', 'cancelled'],
            default: 'confirmed',
        },
    },
    { timestamps: true }
);

const Booking: Model<IBooking> = mongoose.model<IBooking>('Booking', bookingSchema);

export default Booking;
