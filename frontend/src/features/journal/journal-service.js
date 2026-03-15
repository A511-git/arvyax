import apiClient from "../../utils/api-client.js";

const JournalService = {
  async create(payload) {
    return apiClient.post("/journal", payload);
  },

  async getEntriesByUserId(userId) {
    return apiClient.get("/journal/" + userId);
  },

  // POST /journal/analyze/:entryId — analyze and persist to DB
  async analyzeAndSaveEntry(entryId, text) {
    return apiClient.post("/journal/analyze/" + entryId, { text });
  },

  async getInsights(userId) {
    return apiClient.get("/journal/insights/" + userId);
  },
};

export { JournalService };
