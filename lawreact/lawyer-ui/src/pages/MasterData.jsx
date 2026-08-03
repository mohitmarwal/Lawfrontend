import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import { printTable, printSections } from "../utils/printTable";
import { useAdminAccess } from "../hooks/useAdminAccess";

// Large enough to pull the entire dataset in one request (backend's Pageable
// max page size) so search and print/PDF work across every page.
const FETCH_ALL_SIZE = 2000;

export default function MasterData() {
  const { checking, allowed } = useAdminAccess();
  if (checking) {
    return <div className="p-6 text-sm text-gray-400 dark:text-gray-400 animate-pulse">Checking access…</div>;
  }
  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  const [litigants, setLitigants] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const [visibleColumns, setVisibleColumns] = useState({
    caseNo: true,
    fileNo: true,
    parties: true,
    mobile: true,
    email: true,
    action: true,
  });

  useEffect(() => {
    fetchMasterData();
  }, []);

  const fetchMasterData = async () => {
    try {
      setLoading(true);
      setError("");

      // Fetch every case (not just one page) so search and print/PDF operate
      // across the full result set; pagination below is client-side.
      const [casesRes, contactsRes] = await Promise.all([
        axiosInstance.get("/api/cases/paged", { params: { page: 0, size: FETCH_ALL_SIZE } }),
        axiosInstance.get("/api/mobile-contacts")
      ]);

      const cases = casesRes.data?.content || [];
      const contacts = contactsRes.data || [];

      const merged = cases.map(caseItem => {
        const relatedContact = contacts.find(c => c.caseDetails?.id === caseItem.id);
        return {
          ...caseItem,
          mobile: relatedContact?.mobile || caseItem.assignedUser?.phone || "-",
          email: relatedContact?.email || caseItem.assignedUser?.email || "-"
        };
      });

      setLitigants(merged);
      setPage(0);
    } catch (err) {
      console.error(err);
      setError("Unable to load master data.");
    } finally {
      setLoading(false);
    }
  };

  const filteredLitigants = litigants.filter(l =>
    l.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.defendant?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.officeFileNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const totalElements = filteredLitigants.length;
  const totalPages = Math.max(1, Math.ceil(filteredLitigants.length / pageSize));
  const displayLitigants = filteredLitigants.slice(page * pageSize, page * pageSize + pageSize);

  const openDetails = (caseItem) => {
    setSelectedCase(caseItem);
  };

  const closeDetails = () => {
    setSelectedCase(null);
  };

  const handleCopy = () => {
    const text = filteredLitigants.map(l =>
      `${l.caseNumber}\t${l.officeFileNumber}\t${l.plaintiff} vs ${l.defendant}\t${l.mobile}\t${l.email}`
    ).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const handleExport = (type) => {
    const headers = ["Reg. Case No", "File No", "Parties Name", "Mobile", "Email"];
    const rows = filteredLitigants.map(l => [
      l.caseNumber, l.officeFileNumber, `${l.plaintiff} vs ${l.defendant}`, l.mobile, l.email
    ]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Master_Data.${type === "csv" ? "csv" : "xls"}`;
    link.click();
  };

  const handlePrint = () => {
    const headers = ["Reg. Case No", "File No", "Parties Name", "Mobile", "Email"];
    const rows = filteredLitigants.map(l => [
      l.caseNumber, l.officeFileNumber, `${l.plaintiff} vs ${l.defendant}`, l.mobile, l.email,
    ]);
    printTable({
      title: "Authoritative Client / Litigant Directory",
      subtitle: `${filteredLitigants.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
      headers,
      rows,
    });
  };

  const printLitigantDetails = (l) => {
    printSections({
      title: `${l.caseNumber || ""}`,
      subtitle: l.court?.name,
      sections: [
        { fields: [
          { label: "Plaintiff", value: l.plaintiff },
          { label: "Defendant", value: l.defendant },
        ] },
        { type: "text", label: "Description", value: l.description || "No description available" },
        { fields: [
          { label: "Filing Date", value: l.filingDate },
          { label: "Next Date", value: l.nextDate },
          { label: "Status", value: l.status },
          { label: "Assigned To", value: l.assignedUser ? `${l.assignedUser.name || ""} ${l.assignedUser.surname || ""}`.trim() : "-" },
        ] },
        { fields: [
          { label: "Mobile", value: l.mobile },
          { label: "Email", value: l.email },
        ] },
      ],
    });
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="print:hidden">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">Master Data</span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Authoritative Client / Litigant Directory</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Unified contact registry for quick communications mapping.</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleCopy} className="px-4 py-1.5 text-xs border dark:border-gray-700 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Copy</button>
            <button onClick={() => handleExport("xls")} className="px-4 py-1.5 text-xs border dark:border-gray-700 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Excel</button>
            <button onClick={() => handleExport("csv")} className="px-4 py-1.5 text-xs border dark:border-gray-700 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700">CSV</button>
            <button onClick={handlePrint} className="px-4 py-1.5 text-xs border dark:border-gray-700 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700">PDF</button>
            <button onClick={handlePrint} className="px-4 py-1.5 text-xs border dark:border-gray-700 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Print</button>

            <div className="relative">
              <button onClick={() => setShowColVisibility(!showColVisibility)} className="px-4 py-1.5 text-xs border dark:border-gray-700 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1">Column visibility ▾</button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-56 text-sm space-y-1">
                  {Object.keys(visibleColumns).map(key => (
                    <label key={key} className="flex items-center gap-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer">
                      <input type="checkbox" checked={visibleColumns[key]} onChange={() => setVisibleColumns(p => ({...p, [key]: !p[key]}))} className="accent-purple-600" />
                      <span className="capitalize dark:text-gray-300">{key.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <input
            placeholder="Search litigants..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700 text-xs uppercase font-semibold text-gray-600 dark:text-gray-300">
                {visibleColumns.caseNo && <th className="p-4 text-left">#Reg. Case No.</th>}
                {visibleColumns.fileNo && <th className="p-4 text-left">File No.</th>}
                {visibleColumns.parties && <th className="p-4 text-left">Parties Name</th>}
                {visibleColumns.mobile && <th className="p-4 text-left">Mobile Number(s)</th>}
                {visibleColumns.email && <th className="p-4 text-left">Email Address</th>}
                {visibleColumns.action && <th className="p-4 text-center print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700 text-gray-700 dark:text-gray-300">
              {loading ? (
                <tr><td colSpan="6" className="p-12 text-center text-gray-400 dark:text-gray-400">Loading master data...</td></tr>
              ) : displayLitigants.length === 0 ? (
                <tr><td colSpan="6" className="p-12 text-center text-gray-400 dark:text-gray-400">No records found</td></tr>
              ) : (
                displayLitigants.map((l) => (
                  <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    {visibleColumns.caseNo && <td className="p-4 font-semibold">{l.caseNumber}</td>}
                    {visibleColumns.fileNo && <td className="p-4">{l.officeFileNumber}</td>}
                    {visibleColumns.parties && (
                      <td className="p-4">
                        {l.plaintiff} <span className="text-gray-400 dark:text-gray-400">vs</span> {l.defendant}
                      </td>
                    )}
                    {visibleColumns.mobile && <td className="p-4 text-sm">{l.mobile}</td>}
                    {visibleColumns.email && <td className="p-4 text-sm">{l.email}</td>}
                    {visibleColumns.action && (
                      <td className="p-4 text-center print:hidden">
                        <button
                          onClick={() => openDetails(l)}
                          className="text-purple-700 dark:text-purple-400 hover:underline font-bold"
                        >
                          View Details
                        </button>
                      </td>
                    )}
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

      {/* View Details Modal */}
      {selectedCase && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold dark:text-gray-100">{selectedCase.caseNumber}</h2>
                <p className="text-gray-500 dark:text-gray-400">{selectedCase.court?.name}</p>
              </div>
              <button onClick={closeDetails} className="text-2xl">✕</button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Plaintiff</p>
                  <p className="font-medium text-lg dark:text-gray-100">{selectedCase.plaintiff}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Defendant</p>
                  <p className="font-medium text-lg dark:text-gray-100">{selectedCase.defendant}</p>
                </div>
              </div>

              <div>
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Description</p>
                <p className="mt-1 text-gray-700 dark:text-gray-300">{selectedCase.description || "No description available"}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Filing Date</p>
                  <p className="dark:text-gray-100">{selectedCase.filingDate || "-"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Next Date</p>
                  <p className="dark:text-gray-100">{selectedCase.nextDate || "-"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Status</p>
                  <p className="capitalize font-medium dark:text-gray-100">{selectedCase.status}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Assigned To</p>
                  <p className="dark:text-gray-100">{selectedCase.assignedUser?.name} {selectedCase.assignedUser?.surname}</p>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-gray-700/50 p-5 rounded-xl">
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400 mb-3">Contact Information</p>
                <div className="space-y-2 dark:text-gray-100">
                  <p><strong>Mobile:</strong> {selectedCase.mobile}</p>
                  <p><strong>Email:</strong> {selectedCase.email}</p>
                </div>
              </div>
            </div>

            <div className="p-6 border-t dark:border-gray-700 flex justify-end gap-3">
              <button
                onClick={() => printLitigantDetails(selectedCase)}
                className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Print
              </button>
              <button
                onClick={closeDetails}
                className="px-8 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}