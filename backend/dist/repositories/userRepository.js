"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRepository = exports.UserRepository = void 0;
const User_1 = __importDefault(require("../models/User"));
class UserRepository {
    async findByEmail(email) {
        return User_1.default.findOne({ email: email.toLowerCase().trim() });
    }
    async findById(id) {
        return User_1.default.findById(id).select('-passwordHash');
    }
    async create(data) {
        return User_1.default.create(data);
    }
}
exports.UserRepository = UserRepository;
exports.userRepository = new UserRepository();
