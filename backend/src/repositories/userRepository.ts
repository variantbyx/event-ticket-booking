import { HydratedDocument } from 'mongoose';
import User, { IUser } from '../models/User';

export class UserRepository {
    async findByEmail(email: string): Promise<HydratedDocument<IUser> | null> {
        return User.findOne({ email: email.toLowerCase().trim() });
    }

    async findById(id: string): Promise<HydratedDocument<IUser> | null> {
        return User.findById(id).select('-passwordHash');
    }

    async create(data: {
        name: string;
        email: string;
        passwordHash: string;
        role?: 'USER' | 'ADMIN';
    }): Promise<HydratedDocument<IUser>> {
        return User.create(data);
    }
}

export const userRepository = new UserRepository();