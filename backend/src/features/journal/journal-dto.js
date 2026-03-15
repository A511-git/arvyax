class JournalDTO {

    static from(doc) {
        if (!doc) return null;
        const d = typeof doc.toObject === "function" ? doc.toObject() : doc;

        return {
            _id: d._id,
            userId: d.userId,
            ambience: d.ambience,
            text: d.text,
            isAnalyzed: d.isAnalyzed,
            emotion: d.emotion ?? null,
            keywords: d.keywords ?? [],
            summary: d.summary ?? null,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
        };
    }

    static fromSummary(doc) {
        if (!doc) return null;
        const d = typeof doc.toObject === "function" ? doc.toObject() : doc;

        return {
            _id: d._id,
            userId: d.userId,
            ambience: d.ambience,
            isAnalyzed: d.isAnalyzed,
            emotion: d.emotion ?? null,
            keywords: d.keywords ?? [],
            summary: d.summary ?? null,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
        };
    }

    static fromMany(docs) {
        if (!Array.isArray(docs)) return [];
        return docs.map(JournalDTO.from);
    }

    static fromManySummary(docs) {
        if (!Array.isArray(docs)) return [];
        return docs.map(JournalDTO.fromSummary);
    }
}

export { JournalDTO };