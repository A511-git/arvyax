import { JournalRepository } from "./journal-repository.js";
import { BaseService } from "../base/base-service.js";
import { analyzeTextWithGemini } from "./journal-llm.js";
import { NotFoundError } from "../../utils/index.js";
import { JournalDTO } from "./journal-dto.js";

class JournalServiceClass extends BaseService {
    constructor() {
        super(JournalRepository);
    }

    async create(data) {
        const result = await super.create(data);
        return JournalDTO.from(result);
    }

    async analyzeText(text) {
        return analyzeTextWithGemini(text);
    }

    async getEntriesByUserId(userId) {
        const results = await this.repository.findByUserId(userId);
        return JournalDTO.fromMany(results);
    }

    async analyzeAndSaveEntry(entryId, text) {
        const entry = await this.getById(entryId);
        if (!entry) throw new NotFoundError("Journal entry not found");

        const analysis = await analyzeTextWithGemini(text);

        const result = await this.update(entryId, {
            emotion: analysis.emotion,
            keywords: analysis.keywords,
            summary: analysis.summary,
            isAnalyzed: true,
        });
        return JournalDTO.from(result);
    }

    async getInsights(userId) {
        const [allEntries, analyzedEntries] = await Promise.all([
            this.repository.findByUserId(userId),
            this.repository.findAnalyzedByUserId(userId),
        ]);

        return {
            totalEntries: allEntries.length,
            topEmotion: _getMostFrequent(analyzedEntries, "emotion"),
            mostUsedAmbience: _getMostFrequent(allEntries, "ambience"),
            recentKeywords: _getRecentKeywords(analyzedEntries, 5),
        };
    }
}

//---------------------------------------------------------------------------------

const _getMostFrequent = (items, field) => {
    const counts = {};
    for (const item of items) {
        const val = item[field];
        if (val) counts[val] = (counts[val] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

const _getRecentKeywords = (analyzedEntries, fromCount) => {
    const seen = new Set();
    const keywords = [];
    for (const entry of analyzedEntries.slice(0, fromCount)) {
        for (const kw of entry.keywords ?? []) {
            if (!seen.has(kw)) { seen.add(kw); keywords.push(kw); }
        }
    }
    return keywords;
};

export const JournalService = new JournalServiceClass();