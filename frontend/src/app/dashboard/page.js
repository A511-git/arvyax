"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getToken, getUser } from "../../utils/api-client.js";
import { JournalService } from "../../features/journal/journal-service.js";
import { UserService } from "../../features/user/user-service.js";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser]               = useState(null);
  const [entries, setEntries]         = useState([]);
  const [insights, setInsights]       = useState(null);
  const [form, setForm]               = useState({ ambience: "forest", text: "" });
  const [analyzingId, setAnalyzingId] = useState(null);
  const [submitting, setSubmitting]   = useState(false);
  const [error, setError]             = useState("");
  const [msg, setMsg]                 = useState("");

  // auth guard
  useEffect(() => {
    const token  = getToken();
    const stored = getUser();
    if (!token || !stored) { router.replace("/login"); return; }
    setUser(stored);
  }, []);

  // load entries + insights
  const loadData = useCallback(async (userId) => {
    try {
      const [e, i] = await Promise.all([
        JournalService.getEntriesByUserId(userId),
        JournalService.getInsights(userId),
      ]);
      setEntries(Array.isArray(e) ? e : []);
      setInsights(i);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (user?._id) loadData(user._id);
  }, [user]);

  // create entry
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.text.trim()) return;
    setSubmitting(true);
    setError("");
    setMsg("");
    try {
      await JournalService.create({ ...form, userId: user._id });
      setForm((p) => ({ ...p, text: "" }));
      setMsg("Entry saved.");
      await loadData(user._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // analyze — POST /journal/analyze/:entryId, persists to DB
  // entries include text because backend uses JournalDTO.fromMany (not fromSummary)
  const handleAnalyze = async (entry) => {
    setAnalyzingId(entry._id);
    setError("");
    setMsg("");
    try {
      const updated = await JournalService.analyzeAndSaveEntry(entry._id, entry.text);
      setEntries((prev) =>
        prev.map((en) => (en._id === entry._id ? { ...en, ...updated } : en))
      );
      await loadData(user._id);
      setMsg("Analysis saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleLogout = () => {
    UserService.logout();
    router.replace("/login");
  };

  if (!user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">

      {/* header */}
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">ArvyaX Journal</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{user.email}</span>
          <button
            onClick={handleLogout}
            className="text-sm border border-gray-300 rounded px-3 py-1 hover:bg-gray-100"
          >
            Logout
          </button>
        </div>
      </div>

      {/* messages */}
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-2">
          {error}
        </p>
      )}
      {msg && !error && (
        <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded p-2">
          {msg}
        </p>
      )}

      {/* new entry */}
      <div className="border border-gray-200 rounded p-4 bg-white">
        <h2 className="font-medium mb-3">New Entry</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-sm mb-1">Ambience</label>
            <select
              value={form.ambience}
              onChange={(e) => setForm((p) => ({ ...p, ambience: e.target.value }))}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none"
            >
              <option value="forest">Forest</option>
              <option value="ocean">Ocean</option>
              <option value="mountain">Mountain</option>
            </select>
          </div>
          <div>
            <label className="block text-sm mb-1">Journal Text</label>
            <textarea
              value={form.text}
              onChange={(e) => setForm((p) => ({ ...p, text: e.target.value }))}
              rows={4}
              maxLength={5000}
              required
              placeholder="Write about your session..."
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none resize-none"
            />
            <p className="text-xs text-gray-400 text-right">{form.text.length}/5000</p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="bg-gray-900 text-white rounded px-4 py-2 text-sm disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save Entry"}
          </button>
        </form>
      </div>

      {/* insights */}
      {insights && (
        <div className="border border-gray-200 rounded p-4 bg-white">
          <h2 className="font-medium mb-3">Insights</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-gray-50 rounded p-3">
              <p className="text-gray-400 text-xs mb-1">Total Entries</p>
              <p className="font-semibold">{insights.totalEntries}</p>
            </div>
            <div className="bg-gray-50 rounded p-3">
              <p className="text-gray-400 text-xs mb-1">Top Emotion</p>
              <p className="font-semibold capitalize">{insights.topEmotion || "—"}</p>
            </div>
            <div className="bg-gray-50 rounded p-3">
              <p className="text-gray-400 text-xs mb-1">Most Used Ambience</p>
              <p className="font-semibold capitalize">{insights.mostUsedAmbience || "—"}</p>
            </div>
            <div className="bg-gray-50 rounded p-3">
              <p className="text-gray-400 text-xs mb-1">Recent Keywords</p>
              <p className="font-semibold">
                {insights.recentKeywords?.length
                  ? insights.recentKeywords.join(", ")
                  : "—"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* entries */}
      <div className="border border-gray-200 rounded p-4 bg-white">
        <h2 className="font-medium mb-3">
          Previous Entries{" "}
          <span className="text-gray-400 font-normal text-sm">({entries.length})</span>
        </h2>

        {entries.length === 0 && (
          <p className="text-sm text-gray-400">No entries yet.</p>
        )}

        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry._id}
              className="border border-gray-100 rounded p-3 text-sm space-y-2"
            >
              {/* meta row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="capitalize bg-gray-100 text-gray-600 rounded px-2 py-0.5 text-xs">
                    {entry.ambience}
                  </span>
                  <span className="text-gray-400 text-xs">
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {!entry.isAnalyzed ? (
                  <button
                    onClick={() => handleAnalyze(entry)}
                    disabled={analyzingId === entry._id}
                    className="text-xs border border-gray-300 rounded px-2 py-1 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {analyzingId === entry._id ? "Analyzing..." : "Analyze"}
                  </button>
                ) : (
                  <span className="text-xs text-green-600 bg-green-50 border border-green-200 rounded px-2 py-0.5">
                    Analyzed
                  </span>
                )}
              </div>

              {/* text preview */}
              <p className="text-gray-500 text-xs line-clamp-2">{entry.text}</p>

              {/* analysis result */}
              {entry.isAnalyzed && (
                <div className="bg-gray-50 rounded p-2 space-y-1 text-xs text-gray-600">
                  <p>
                    <span className="text-gray-400">Emotion: </span>
                    <span className="capitalize font-medium">{entry.emotion}</span>
                  </p>
                  <p>
                    <span className="text-gray-400">Keywords: </span>
                    {entry.keywords?.join(", ") || "—"}
                  </p>
                  <p>
                    <span className="text-gray-400">Summary: </span>
                    {entry.summary}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
