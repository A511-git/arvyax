import { GoogleGenerativeAI } from "@google/generative-ai";
import { GEMINI_API_KEY } from "../../config/index.js";
import { APIError } from "../../utils/index.js";
import simhash from "simhash"
const gemini = new GoogleGenerativeAI(GEMINI_API_KEY);
const geminiModel = gemini.getGenerativeModel({ model: "gemini-1.5-flash" });

const sh = simhash();

const _analysisCacheBuckets = [
    new Map(),
    new Map(),
    new Map(),
    new Map(),
];

const HAMMING_THRESHOLD = 6;

const _tokenize = (text) =>
    text
        .trim()
        .toLowerCase()
        .replace(/[^\w\s]/g, "")
        .split(/\s+/)
        .filter(Boolean);

const _simhashText = (text) => {
    const tokens = _tokenize(text);
    if (tokens.length === 0) return 0n;
    const bits = sh(tokens);
    return BigInt("0b" + bits.join(""));
};

const _splitHash = (hash) => {
    const mask = 0xffffn;

    return [
        Number(hash & mask),
        Number((hash >> 16n) & mask),
        Number((hash >> 32n) & mask),
        Number((hash >> 48n) & mask),
    ];
};

const _hammingDistance = (a, b) => {
    let x = a ^ b;
    let dist = 0n;

    while (x) {
        dist++;
        x &= x - 1n;
    }
    return Number(dist);
};

const _findSimilar = (hash) => {
    const parts = _splitHash(hash);
    const candidates = new Set();

    parts.forEach((part, i) => {
        const bucket = _analysisCacheBuckets[i].get(part);
        if (!bucket) return;
        for (const entry of bucket) {
            candidates.add(entry);
        }
    });

    for (const entry of candidates) {
        if (_hammingDistance(hash, entry.hash) <= HAMMING_THRESHOLD)
            return entry.data;
    }

    return null;
};

const _addToCache = (hash, data) => {
    const parts = _splitHash(hash);
    const entry = { hash, data };

    parts.forEach((part, i) => {
        if (!_analysisCacheBuckets[i].has(part)) {
            _analysisCacheBuckets[i].set(part, []);
        }
        _analysisCacheBuckets[i].get(part).push(entry);
    });
};

const buildAnalysisPrompt = (text) => `
You are an emotion analysis assistant for a wellness journaling app.
Analyze the journal entry below and respond ONLY with a valid JSON object.
Do NOT include markdown, backticks, or any text outside the JSON.

Required JSON structure:
{
  "emotion": "<single lowercase word describing the primary emotion>",
  "keywords": ["<3 to 5 relevant lowercase keywords>"],
  "summary": "<one concise sentence describing the user emotional state>"
}

Journal entry:
"${text}"
`.trim();

export const analyzeTextWithGemini = async (text) => {
    const fingerprint = _simhashText(text);

    const cached = _findSimilar(fingerprint);
    if (cached) {
        return { ...cached, cached: true };
    }

    try {
        const prompt = buildAnalysisPrompt(text);
        const result = await geminiModel.generateContent(prompt);
        const raw = result.response.text().trim();

        const cleaned = raw.replace(/^```(?:json)?|```$/gm, "").trim();
        const parsed = JSON.parse(cleaned);

        const analysis = {
            emotion: String(parsed.emotion || "neutral").toLowerCase(),
            keywords: Array.isArray(parsed.keywords)
                ? parsed.keywords.map((k) => String(k).toLowerCase())
                : [],
            summary: String(parsed.summary || ""),
            cached: false,
        };

        _addToCache(fingerprint, {
            emotion: analysis.emotion,
            keywords: analysis.keywords,
            summary: analysis.summary,
        });

        return analysis;
    } catch (err) {
        throw new APIError(
            "LLM_ERROR",
            500,
            "Failed to analyze journal entry. Please try again."
        );
    }
};

export const getAnalysisCacheStats = () => {
    let size = 0;

    for (const bucket of _analysisCacheBuckets) {
        for (const arr of bucket.values()) {
            size += arr.length;
        }
    }

    return { size };
};

export const clearAnalysisCache = () => {
    _analysisCacheBuckets.forEach((bucket) => bucket.clear());
};