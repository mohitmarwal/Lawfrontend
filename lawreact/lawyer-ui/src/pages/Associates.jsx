import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import DataTable from "../components/DataTable";
import Pagination from "../components/Pagination";
import { printTable } from "../utils/printTable";
import { NEW_UI } from "../config/ui";
import { useAdminAccess } from "../hooks/useAdminAccess";
import { useCurrentUser } from "../hooks/useCurrentUser";

// Large enough to pull the entire dataset in one request (backend's Pageable
// max page size) so search and print/PDF work across every page.
const FETCH_ALL_SIZE = 2000;

export default function Associates() {
  const { allowed: isAdminUser } = useAdminAccess();
  const { user: currentUser } = useCurrentUser();
  const isSeniorAssociate = currentUser?.role?.toLowerCase() === "senior_associate";
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "", surname: "", email: "", password: "", phone: "", whatsapp: "", role: "associate", client: { id: "" }
  });
  const [clientsList, setClientsList] = useState([]);
  const [associates, setAssociates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const allColumns = [
    { header: "Name", accessor: "name", key: "name" },
    { header: "Designation", accessor: "designation", key: "designation" },
    { header: "Contact Email", accessor: "email", key: "email" },
    { header: "Pending Cases", accessor: "pendingCases", key: "pendingCases" },
    { header: "Open Tasks", accessor: "openTasks", key: "openTasks" },
  ];

  const [visibleColumns, setVisibleColumns] = useState({
    name: true,
    designation: true,
    email: true,
    pendingCases: true,
    openTasks: true,
  });

  useEffect(() => {
    fetchAssociates();
    axiosInstance.get("/api/clients").then((res) => setClientsList(res.data || [])).catch((err) => console.error("Error loading clients:", err));
  }, []);

  const fetchAssociates = async () => {
    try {
      setLoading(true);
      setError("");

      // Fetch every associate (not just one page) so search and print/PDF
      // operate across the full result set; pagination below is client-side.
      // Pending-case/open-task counts come from a server-side aggregate
      // (GROUP BY) rather than fetching every case/task row - at a few
      // hundred rows each, doing that client-side made this page's load
      // slow enough to time out under concurrent requests.
      const [usersRes, summaryRes] = await Promise.all([
        axiosInstance.get("/api/users/paged", { params: { page: 0, size: FETCH_ALL_SIZE } }),
        axiosInstance.get("/api/users/associate-summary"),
      ]);

      const countsByUserId = new Map(
        (summaryRes.data || []).map((s) => [s.userId, s])
      );

      const filtered = (usersRes.data?.content || [])
        .filter((u) => u.role?.toLowerCase() !== "client")
        .map((u) => {
          const counts = countsByUserId.get(u.id);

          return {
            id: u.id,
            name: `${u.name} ${u.surname}`,
            designation: u.role,
            email: u.email,
            pendingCases: counts?.pendingCases ?? 0,
            openTasks: counts?.openTasks ?? 0,
          };
        });

      setAssociates(filtered);
      setPage(0);
    } catch (err) {
      console.error("Error loading personnel:", err);
      setError("Unable to load associates.");
    } finally {
      setLoading(false);
    }
  };

  const filteredData = associates.filter(
    (a) =>
      a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.email.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const totalElements = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const displayRows = filteredData.slice(page * pageSize, page * pageSize + pageSize);

  const filteredColumns = allColumns.filter((c) => visibleColumns[c.key]);

  const handleSaveAssociate = async (e) => {
    e.preventDefault();
    try {
      // Only a "client"-role account should carry a client link - sending
      // a blank one for every other role trips a foreign-key constraint on
      // the backend (client_id references a client row that doesn't exist).
      const { client, ...rest } = formData;
      const payload = formData.role === "client" ? formData : rest;
      await axiosInstance.post("/api/users", payload);
      setIsModalOpen(false);
      setFormData({ name: "", surname: "", email: "", password: "", phone: "", whatsapp: "", role: "associate", client: { id: "" } });
      fetchAssociates();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || err.response?.data?.message || "Failed to save associate.");
    }
  };

  const handleCopy = () => {
    const text = filteredData
      .map((a) => filteredColumns.map((c) => a[c.accessor]).join("\t"))
      .join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied successfully.");
  };

  const handleExportFile = (type) => {
    const headers = filteredColumns.map((c) => c.header);
    const rows = filteredData.map((a) => filteredColumns.map((c) => a[c.accessor]));
    const delimiter = type === "csv" ? "," : "\t";
    const content = [
      headers.join(delimiter),
      ...rows.map((r) => r.join(delimiter)),
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Associates.${type === "csv" ? "csv" : "xls"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    printTable({
      title: "Associates Registry",
      subtitle: `${filteredData.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
      headers: filteredColumns.map((c) => c.header),
      rows: filteredData.map((a) => filteredColumns.map((c) => a[c.accessor])),
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 print:p-0 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen">
      {/* Header */}
      <div className="print:hidden flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Associates Registry</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage case ownership and active internal tasks allocation balances.
          </p>
        </div>
        {NEW_UI && (isAdminUser || isSeniorAssociate) && (
          <button onClick={() => setIsModalOpen(true)} className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg print:hidden">➕ New associate</button>
        )}
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Copy
          </button>
          <button
            onClick={() => handleExportFile("xls")}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Excel
          </button>
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            PDF
          </button>
          <button
            onClick={() => handleExportFile("csv")}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            CSV
          </button>
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Print
          </button>

          <div className="relative">
            <button
              onClick={() => setShowColVisibility(!showColVisibility)}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1"
            >
              Column visibility ▾
            </button>
            {showColVisibility && (
              <div className="absolute left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-48 space-y-1 text-xs">
                {allColumns.map((col) => (
                  <label
                    key={col.key}
                    className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={visibleColumns[col.key]}
                      onChange={() =>
                        setVisibleColumns((prev) => ({
                          ...prev,
                          [col.key]: !prev[col.key],
                        }))
                      }
                      className="rounded text-purple-600 dark:text-purple-400 focus:ring-purple-500 h-3.5 w-3.5"
                    />
                    <span>{col.header}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <input
          type="text"
          placeholder="Search associates..."
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
          className="px-3 py-1.5 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56 dark:text-gray-100"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="p-8 text-center text-gray-400 dark:text-gray-400 text-sm animate-pulse">
          Loading associates...
        </div>
      ) : (
        <>
          <DataTable columns={filteredColumns} data={displayRows} />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalElements={totalElements}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(0); }}
          />
        </>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveAssociate} className="bg-white dark:bg-gray-800 p-6 rounded-xl w-96 space-y-4 shadow-2xl">
            <h2 className="font-bold text-lg text-gray-900 dark:text-gray-100">Add New Personnel</h2>
            <input placeholder="Name" value={formData.name} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, name: e.target.value })} required />
            <input placeholder="Surname" value={formData.surname} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, surname: e.target.value })} />
            <input type="email" placeholder="Email" value={formData.email} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, email: e.target.value })} required />
            <input type="password" placeholder="Password" value={formData.password} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, password: e.target.value })} required minLength={4} autoComplete="new-password" />
            <input placeholder="Phone" value={formData.phone} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, phone: e.target.value })} />
            <input placeholder="WhatsApp Number" value={formData.whatsapp} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, whatsapp: e.target.value })} required />
            <select value={formData.role} disabled={!isAdminUser} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400" onChange={e => setFormData({ ...formData, role: e.target.value })}>
              <option value="associate">Associate</option>
              {isAdminUser && <option value="senior_associate">Senior Associate</option>}
              {isAdminUser && <option value="admin">Admin</option>}
              {isAdminUser && <option value="client">Client</option>}
            </select>
            {formData.role === "client" && (
              <select
                value={formData.client.id}
                className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none"
                onChange={e => setFormData({ ...formData, client: { id: e.target.value } })}
                required
              >
                <option value="">Link to Client (party)</option>
                {clientsList.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded text-gray-700 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-purple-700 text-white rounded hover:bg-purple-800">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}