import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import { useAdminAccess } from "../hooks/useAdminAccess";
import Pagination from "../components/Pagination";

const ACTION_STYLES = {
  CREATE: "bg-emerald-100 text-emerald-700",
  UPDATE: "bg-amber-100 text-amber-800",
  DELETE: "bg-rose-100 text-rose-700",
};

function DiffCell({ diffJson }) {
  const [open, setOpen] = useState(false);
  let fields = [];
  try {
    const parsed = JSON.parse(diffJson || "{}");
    fields = Object.entries(parsed);
  } catch {
    fields = [];
  }

  if (fields.length === 0) {
    return <span className="text-gray-300">—</span>;
  }

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="px-2 py-0.5 text-[11px] font-medium text-purple-700 bg-purple-50 border border-purple-100 rounded hover:bg-purple-100"
      >
        {fields.length} field{fields.length === 1 ? "" : "s"} {open ? "▴" : "▾"}
      </button>
      {open && (
        <div className="mt-1.5 space-y-1 text-[11px]">
          {fields.map(([field, change]) => (
            <div key={field} className="flex flex-wrap items-baseline gap-1">
              <span className="font-semibold text-gray-700">{field}:</span>
              <span className="text-rose-500 line-through">{change?.before ?? "null"}</span>
              <span className="text-gray-400">→</span>
              <span className="text-emerald-700 font-medium">{change?.after ?? "null"}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AuditLog() {
  const { checking, allowed } = useAdminAccess();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [entityType, setEntityType] = useState("");
  const [actor, setActor] = useState("");

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  useEffect(() => {
    if (!allowed) return;
    fetchPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, page, pageSize]);

  const fetchPage = async () => {
    try {
      setLoading(true);
      setError("");

      let url = "/api/audit/paged";
      if (entityType.trim()) {
        url = `/api/audit/entity/${encodeURIComponent(entityType.trim())}/paged`;
      } else if (actor.trim()) {
        url = `/api/audit/actor/${encodeURIComponent(actor.trim())}/paged`;
      }

      const res = await axiosInstance.get(url, {
        params: { page, size: pageSize, sort: "createdAt,desc" },
      });

      setEntries(res.data.content || []);
      setTotalPages(res.data.totalPages ?? 0);
      setTotalElements(res.data.totalElements ?? 0);
    } catch (err) {
      console.error(err);
      setError("Could not load audit log.");
      setEntries([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    setPage(0);
    fetchPage();
  };

  const clearFilters = () => {
    setEntityType("");
    setActor("");
    setPage(0);
    setTimeout(fetchPage, 0);
  };

  if (checking) {
    return <div className="p-6 text-sm text-gray-400 animate-pulse">Checking access…</div>;
  }
  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="p-6 bg-[#FBFBFC] min-h-screen space-y-6">
      <div className="border-b border-gray-100 pb-4">
        <span className="text-xs font-semibold text-gray-400">Admin</span>
        <h1 className="text-2xl font-black text-gray-900 mt-1">Audit Log</h1>
        <p className="text-xs text-gray-400 mt-0.5">Who changed what — every create, update, and delete, system-wide.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-3 bg-gray-50/50 border-b border-gray-100 flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Entity type (e.g. Task, CaseDetails)"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-md w-56 focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
          <input
            type="text"
            placeholder="Actor email"
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-md w-56 focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
          <button
            onClick={applyFilters}
            className="px-3 py-1.5 text-xs font-medium text-white bg-purple-700 hover:bg-purple-800 rounded-md"
          >
            Filter
          </button>
          <button
            onClick={clearFilters}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50"
          >
            Clear
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="p-3">When</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Entity</th>
                <th className="p-3">Entity ID</th>
                <th className="p-3">Changes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {loading ? (
                <tr><td colSpan="6" className="p-8 text-center text-gray-400 animate-pulse">Loading audit log…</td></tr>
              ) : error ? (
                <tr><td colSpan="6" className="p-8 text-center text-rose-500">{error}</td></tr>
              ) : entries.length === 0 ? (
                <tr><td colSpan="6" className="p-10 text-center text-gray-400">No audit entries found</td></tr>
              ) : (
                entries.map((e) => (
                  <tr key={e.id} className="hover:bg-purple-50/20 transition-colors align-top">
                    <td className="p-3 text-gray-500 whitespace-nowrap">{e.createdAt?.replace("T", " ") || "-"}</td>
                    <td className="p-3 font-medium">{e.actor || "system"}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${ACTION_STYLES[e.action] || "bg-gray-100 text-gray-600"}`}>
                        {e.action}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-gray-800">{e.entityType}</td>
                    <td className="p-3 text-gray-400 font-mono text-[11px]">{e.entityId}</td>
                    <td className="p-3"><DiffCell diffJson={e.diffJson} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(0); }}
        />
      </div>
    </div>
  );
}
