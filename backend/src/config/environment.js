import dotenv from "dotenv";

dotenv.config();

export default {
    PORT: process.env.PORT || 3000,
    MONGO_URL: process.env.MONGODB || "",
    NODE_ENV: process.env.NODE_ENV || "development",
    JWT_SECRET: process.env.JWT_SECRET || "change-me",
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "15m",
    SESSION_SECRET: process.env.SESSION_SECRET || "change-session-secret",
    SESSION_EXPIRES_IN_DAYS: Number(process.env.SESSION_EXPIRES_IN_DAYS || 7)
};
