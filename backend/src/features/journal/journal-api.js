import { Router } from "express";
import { UserAuth } from "../../api/middlewares/auth.js";
import { AnalyzeRateLimiter } from "../../api/middlewares/index.js";
import { ApiResponse, AsyncHandler } from "../../utils/index.js";
import { JournalService } from "./journal-service.js";
import { JournalValidator } from "./journal-validator.js";


export const journal = () => {
    const router = Router();

    router.post("/", UserAuth, AsyncHandler(async (req, res) => {
        const data = JournalValidator.create(req.body);
        const result = await JournalService.create(data);
        res.status(201).json(new ApiResponse(201, result, "Journal entry created successfully"));
    }));

    router.post("/analyze/:entryId", UserAuth, AnalyzeRateLimiter, AsyncHandler(async (req, res) => {
        const { entryId } = req.params;
        const { text } = JournalValidator.analyze(req.body);
        const result = await JournalService.analyzeAndSaveEntry(entryId, text);
        res.status(200).json(new ApiResponse(200, result, "Entry analyzed and saved"));
    }));

    router.get("/insights/:userId", UserAuth, AsyncHandler(async (req, res) => {
        const { userId } = JournalValidator.getById(req.params);
        const result = await JournalService.getInsights(userId);
        res.status(200).json(new ApiResponse(200, result, "Insights fetched successfully"));
    }));

    router.get("/:userId", UserAuth, AsyncHandler(async (req, res) => {
        const { userId } = JournalValidator.getById(req.params);
        const result = await JournalService.getEntriesByUserId(userId);
        res.status(200).json(new ApiResponse(200, result, "Journal entries fetched successfully"));
    }));

    router.post("/analyze", UserAuth, AnalyzeRateLimiter, AsyncHandler(async (req, res) => {
        const { text } = JournalValidator.analyze(req.body);
        const result = await JournalService.analyzeText(text);
        res.status(200).json(new ApiResponse(200, result, "Analysis complete"));
    }));

    return router;
};