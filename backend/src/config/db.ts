import os from 'os';
import mongoose from 'mongoose';

const connectDB = async (uri?: string): Promise<void> => {
    const mongoUri =
        uri ||
        (process.env.NODE_ENV === 'test'
            ? process.env.MONGO_URI_TEST
            : process.env.MONGO_URI);

    if (!mongoUri) {
        throw new Error('MongoDB connection URI is not defined');
    }

    await mongoose.connect(mongoUri, {
        runtimeAdapters: { os },
    });
    if (process.env.NODE_ENV !== 'test') {
        console.log(`MongoDB connected: ${mongoose.connection.host}`);
    }
};

export default connectDB;
