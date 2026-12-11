"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const os_1 = __importDefault(require("os"));
const mongoose_1 = __importDefault(require("mongoose"));
const connectDB = async (uri) => {
    const mongoUri = uri ||
        (process.env.NODE_ENV === 'test'
            ? process.env.MONGO_URI_TEST
            : process.env.MONGO_URI);
    if (!mongoUri) {
        throw new Error('MongoDB connection URI is not defined');
    }
    await mongoose_1.default.connect(mongoUri, {
        runtimeAdapters: { os: os_1.default },
    });
    if (process.env.NODE_ENV !== 'test') {
        console.log(`MongoDB connected: ${mongoose_1.default.connection.host}`);
    }
};
exports.default = connectDB;
