import { HydratedDocument, QueryFilter } from 'mongoose';
import Event, { IEvent } from '../models/Event';

export interface EventSearchFilters {
    name?: string;
    venue?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
    minPrice?: number;
    maxPrice?: number;
}

const escapeRegex = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export class EventRepository {
    async create(data: Partial<IEvent>): Promise<HydratedDocument<IEvent>> {
        return Event.create(data);
    }

    async findById(id: string): Promise<HydratedDocument<IEvent> | null> {
        return Event.findById(id);
    }

    async findByCode(eventCode: string): Promise<HydratedDocument<IEvent> | null> {
        return Event.findOne({ eventCode: eventCode.toUpperCase().trim() });
    }

    async findUpcoming(): Promise<HydratedDocument<IEvent>[]> {
        return Event.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 });
    }

    async searchUpcoming(filters: EventSearchFilters): Promise<HydratedDocument<IEvent>[]> {
        const now = new Date();
        const query: QueryFilter<IEvent> = {
            dateTime: { $gt: now },
        };

        if (filters.name) {
            query.name = { $regex: escapeRegex(filters.name), $options: 'i' };
        }

        if (filters.venue) {
            query.venue = { $regex: escapeRegex(filters.venue), $options: 'i' };
        }

        if (filters.category) {
            query.category = filters.category.toLowerCase().trim();
        }

        if (filters.startDate || filters.endDate) {
            const dateCondition: Record<string, Date> = { $gt: now };
            if (filters.startDate) {
                const start = new Date(filters.startDate);
                if (start > now) dateCondition.$gte = start;
            }
            if (filters.endDate) {
                dateCondition.$lte = new Date(filters.endDate);
            }
            query.dateTime = dateCondition;
        }

        if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
            const priceCondition: Record<string, number> = {};
            if (filters.minPrice !== undefined) priceCondition.$gte = filters.minPrice;
            if (filters.maxPrice !== undefined) priceCondition.$lte = filters.maxPrice;
            query.ticketPrice = priceCondition;
        }

        return Event.find(query).sort({ dateTime: 1 });
    }

    async updateById(id: string, updates: Partial<IEvent>): Promise<HydratedDocument<IEvent> | null> {
        return Event.findByIdAndUpdate(id, updates, {
            returnDocument: 'after',
            runValidators: true,
        });
    }

    async deleteById(id: string): Promise<HydratedDocument<IEvent> | null> {
        return Event.findByIdAndDelete(id);
    }

    async decrementSeatsIfUpcomingAndAvailable(
        eventId: string,
        tickets: number,
        now: Date
    ): Promise<HydratedDocument<IEvent> | null> {
        return Event.findOneAndUpdate(
            {
                _id: eventId,
                dateTime: { $gt: now },
                seatsAvailable: { $gte: tickets },
            },
            { $inc: { seatsAvailable: -tickets } },
            { returnDocument: 'after' }
        );
    }

    async incrementSeats(eventId: string, seats: number): Promise<HydratedDocument<IEvent> | null> {
        return Event.findByIdAndUpdate(
            eventId,
            { $inc: { seatsAvailable: seats } },
            { returnDocument: 'after' }
        );
    }
}

export const eventRepository = new EventRepository();