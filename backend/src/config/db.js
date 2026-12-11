const mongoose = require('mongoose');

const connectDB = async (uri) => {
    const mongoUri =
        uri ||
        (process.env.NODE_ENV === 'test'
            ? process.env.MONGO_URI_TEST
            : process.env.MONGO_URI);

    await mongoose.connect(mongoUri);
    if (process.env.NODE_ENV !== 'test') {
        console.log(`MongoDB connected: ${mongoose.connection.host}`);
    }
};

module.exports = connectDB;