import { AppError } from "../utils/appError.js";
import { logger } from "../utils/logger.js";

function errorHandler(error, req, res, next) {
    const statusCode = error.statusCode || 500;
    const message = error.message || "Internal server error";

    logger.error(`${req.method} ${req.originalUrl} - ${message}`);

    if (error instanceof AppError) {
        return res.status(statusCode).json({
            success: false,
            message
        });
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
}

export default errorHandler;
