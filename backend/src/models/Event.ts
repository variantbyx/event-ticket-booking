import mongoose, { Schema, Model } from 'mongoose';

export interface IEvent {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    ticketPrice: number;
    seatsAvailable: number;
    createdAt?: Date;
    updatedAt?: Date;
}

const eventSchema = new Schema<IEvent>(
    {
        eventCode: {
            type: String,
            required: [true, 'Event code is required'],
            unique: true,
            uppercase: true,
            trim: true,
        },
        name: {
            type: String,
            required: [true, 'Event name is required'],
            trim: true,
        },
        venue: {
            type: String,
            required: [true, 'Venue is required'],
            trim: true,
        },
        category: {
            type: String,
            required: [true, 'Category is required'],
            lowercase: true,
            trim: true,
        },
        dateTime: {
            type: Date,
            required: [true, 'Event date and time is required'],
        },
        ticketPrice: {
            type: Number,
            required: [true, 'Ticket price is required'],
            min: [0, 'Ticket price cannot be negative'],
        },
        seatsAvailable: {
            type: Number,
            required: [true, 'Available seats count is required'],
            min: [0, 'Available seats cannot be negative'],
        },
    },
    { timestamps: true }
);

const Event: Model<IEvent> = mongoose.model<IEvent>('Event', eventSchema);

export default Event;
