import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import connectDB from './config/db';

const PORT = process.env.PORT || 5000;

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        console.error('MongoDB connection error:', message);
        process.exit(1);
    });
