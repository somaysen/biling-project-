class AppError extends Error {
    constructor(message, statusCode, error = null) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.error = error;
        this.isOperational = true;
    }
}

export { AppError };


