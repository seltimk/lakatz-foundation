import { ZodError } from "zod";
export class HttpError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
export const errorHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
        res.status(400).json({
            success: false,
            error: { code: "VALIDATION_ERROR", message: "Invalid request", details: error.flatten() }
        });
        return;
    }
    if (error instanceof HttpError) {
        res.status(error.status).json({
            success: false,
            error: { code: "REQUEST_ERROR", message: error.message }
        });
        return;
    }
    console.error(error);
    res.status(500).json({
        success: false,
        error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" }
    });
};
