import React, { useEffect, useState } from "react";
import axiosInstance from "../api/axios";
import CaseDocuments from "../components/CaseDocuments";
import { generateCaseReport } from "../utils/caseReport";

export default function MyCase() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMyCases = async () => {
      try {
        setLoading(true);
        setError("");
        // Scoped server-side to the logged-in client's linked party record -
        // see CaseDetailsService.getAll().
        const res = await axiosInstance.get("/api/cases");
        setCases(res.data || []);
      } catch (err) {
        console.error("Error loading your case(s):", err);
        setError("Unable to load your case details.");
      } finally {
        setLoading(false);
      }
    };
    fetchMyCases();
  }, []);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Case</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Your matter(s) with the firm, and any related documents.</p>
      </div>

      {error && <div className="text-xs text-red-600 dark:text-red-400 font-semibold">{error}</div>}

      {loading ? (
        <div className="p-8 text-center text-gray-400 dark:text-gray-400 text-sm animate-pulse">Loading your case details...</div>
      ) : cases.length === 0 ? (
        <div className="p-8 text-center text-gray-400 dark:text-gray-400 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl">
          No case is currently linked to your account.
        </div>
      ) : (
        cases.map((c) => (
          <div key={c.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="grid grid-cols-2 gap-6 flex-1">
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Case Number</p>
                  <p className="font-medium text-lg text-gray-900 dark:text-gray-100">{c.caseNumber || "-"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Office File No.</p>
                  <p className="font-medium text-lg text-gray-900 dark:text-gray-100">{c.officeFileNumber || "-"}</p>
                </div>
              </div>
              <button onClick={() => generateCaseReport(c)} className="shrink-0 px-3 py-1.5 text-xs font-bold text-purple-700 dark:text-purple-400 bg-white dark:bg-gray-800 border border-purple-200 dark:border-purple-800 rounded-lg hover:bg-purple-50 dark:hover:bg-gray-700">
                📄 Full Report
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Plaintiff</p>
                <p className="font-medium text-gray-900 dark:text-gray-100">{c.plaintiff}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Defendant</p>
                <p className="font-medium text-gray-900 dark:text-gray-100">{c.defendant}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Court</p>
                <p className="font-medium text-gray-900 dark:text-gray-100">{c.court?.name || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Next Date</p>
                <p className="font-bold text-lg text-gray-900 dark:text-gray-100">{c.nextDate || "-"}</p>
              </div>
            </div>

            <div>
              <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Status</p>
              <span className={`inline-block mt-1 px-2 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider ${
                c.status?.toLowerCase().startsWith("disp") ? "bg-gray-100 text-gray-600 dark:bg-gray-700/50 dark:text-gray-300" : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
              }`}>
                {c.status?.toLowerCase().startsWith("disp") ? "Disposed of" : "Pending"}
              </span>
            </div>

            <div>
              <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Description / Summary</p>
              <p className="mt-1 text-gray-700 dark:text-gray-300">{c.description || "No description available"}</p>
            </div>

            <CaseDocuments caseId={c.id} />
          </div>
        ))
      )}
    </div>
  );
}
