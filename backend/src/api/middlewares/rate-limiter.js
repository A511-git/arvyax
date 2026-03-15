import rateLimit from "express-rate-limit";

export const AnalyzeRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            name: "RATE_LIMIT_EXCEEDED",
            message: "Too many analysis requests. Please wait 15 minutes and try again.",
        },
    },
    keyGenerator: (req) => req.ip,
});
