import { BaseRepository } from "../base/base-repository.js";
import { JournalModel } from "../../database/models/index.js";

class JournalRepositoryClass extends BaseRepository {
    constructor() {
        super(JournalModel);
    }

    async findByUserId(userId) {
        return super.find({ userId });
    }

    async findAnalyzedByUserId(userId) {
        return super.find({ userId, isAnalyzed: true });
    }

    async updateAnalysis(id, analysisData) {
        return super.update(id, { ...analysisData, isAnalyzed: true });
    }
}

export const JournalRepository = new JournalRepositoryClass();
