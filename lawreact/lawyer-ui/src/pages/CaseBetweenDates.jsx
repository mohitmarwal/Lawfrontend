import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import { printTable, printSections } from "../utils/printTable";

// Large enough to pull the entire matching dataset in one request (backend's
// Pageable max page size) so search and print/PDF work across every page.
const FETCH_ALL_SIZE = 2000;

export default function CaseBetweenDates() {
  const [startDate, setStartDate] = useState("2026-07-01");
  const [endDate, setEndDate] = useState("2026-07-31");
  const [cases, setCases] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const [visibleColumns, setVisibleColumns] = useState({
    offFileNo: true,
    regCaseNo: true,
    partiesName: true,
    court: true,
    prevDate: true,
    nextDate: true,
    action: true,
  });

  const [editForm, setEditForm] = useState({});

  useEffect(() => {
    fetchCasesInRange();
  }, [startDate, endDate]);

  const fetchCasesInRange = async () => {
    if (!startDate || !endDate) return;
    try {
      setLoading(true);
      setError("");
      // Fetch every matching row (not just one page) so search and print/PDF
      // operate across the full result set; pagination below is client-side.
      const response = await axiosInstance.get(
        "/api/cases/next-date-range/paged",
        { params: { start: startDate, end: endDate, page: 0, size: FETCH_ALL_SIZE } }
      );
      setCases(response.data?.content || []);
      setPage(0);
    } catch (err) {
      console.error("Error evaluating range parameters against API server logs:", err);
      setError("Unable to process targeted timeline query sequence.");
    } finally {
      setLoading(false);
    }
  };

  const filteredCases = cases.filter(c =>
    c.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.defendant?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.officeFileNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.courtId || c.courtName)?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const totalElements = filteredCases.length;
  const totalPages = Math.max(1, Math.ceil(filteredCases.length / pageSize));
  const displayRows = filteredCases.slice(page * pageSize, page * pageSize + pageSize);

  const openDetails = (caseItem) => {
    setSelectedCase(caseItem);
    setIsEditMode(false);
  };

  const openEdit = (caseItem) => {
    setSelectedCase(caseItem);
    setEditForm({ ...caseItem });
    setIsEditMode(true);
  };

  const closeModal = () => {
    setSelectedCase(null);
    setIsEditMode(false);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({ ...prev, [name]: value }));
  };

  const saveEdit = async () => {
    try {
      await axiosInstance.put(`/api/cases/${selectedCase.id}`, editForm);
      alert("Case updated successfully!");
      closeModal();
      fetchCasesInRange();
    } catch (err) {
      alert("Failed to update case.");
    }
  };

  const handleCopy = () => {
    const text = displayRows.map(r => `${r.officeFileNumber}\t${r.caseNumber}\t${r.plaintiff} vs ${r.defendant}\t${r.courtId || r.courtName}\t${r.nextDate}`).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied dataset entries inside date frame boundaries!");
  };

  const handleExportFile = (type) => {
    const headers = ["Off. File No", "Reg. Case No", "Parties Name", "Court", "Previous Date", "Next Date"];
    const rows = displayRows.map(r => [r.officeFileNumber, r.caseNumber, `${r.plaintiff} vs ${r.defendant}`, r.courtId || r.courtName, r.previousDate, r.nextDate]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Case_Range_${startDate}_to_${endDate}.${type === "csv" ? "csv" : "xls"}`);
    link.click();
  };

  const handlePrintTable = () => {
    const headers = ["Off. File No", "Reg. Case No", "Parties Name", "Court", "Previous Date", "Next Date"];
    const rows = filteredCases.map(r => [
      r.officeFileNumber, r.caseNumber, `${r.plaintiff} vs ${r.defendant}`,
      r.court?.name || r.courtId || r.courtName, r.previousDate, r.nextDate,
    ]);
    printTable({
      title: "Case Between Dates",
      subtitle: `${startDate} to ${endDate} — ${filteredCases.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
      headers,
      rows,
    });
  };

  const printCaseDetails = (caseItem) => {
    printSections({
      title: `Case Details — ${caseItem.caseNumber || ""}`,
      subtitle: `${caseItem.plaintiff || ""} vs ${caseItem.defendant || ""}`,
      sections: [
        { fields: [
          { label: "Office File No.", value: caseItem.officeFileNumber },
          { label: "Court", value: caseItem.court?.name || caseItem.courtId || caseItem.courtName },
        ] },
        { fields: [
          { label: "Filing Date", value: caseItem.filingDate },
          { label: "Next Date", value: caseItem.nextDate },
        ] },
        { type: "text", label: "Description / Summary", value: caseItem.description || "No description available" },
        { fields: [
          { label: "Status", value: caseItem.status },
        ] },
      ],
    });
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="print:hidden">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">Cases / Filters</span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Case Between Dates</h1>
      </div>

      {/* Date Search Parameters Area */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs flex flex-col sm:flex-row items-end gap-4 print:hidden">
        <div className="flex-1 max-w-xs">
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setPage(0); }}
            className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-1 focus:ring-purple-500 bg-gray-50/50 dark:bg-gray-700/50 font-medium text-gray-800 dark:text-gray-100"
          />
        </div>
        <div className="flex-1 max-w-xs">
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setPage(0); }}
            className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-1 focus:ring-purple-500 bg-gray-50/50 dark:bg-gray-700/50 font-medium text-gray-800 dark:text-gray-100"
          />
        </div>
        <button
          onClick={fetchCasesInRange}
          className="px-5 py-2 text-xs font-bold text-white bg-purple-700 rounded-lg hover:bg-purple-800 transition-colors"
        >
          Search
        </button>
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">

        {/* Actions Bar layout */}
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleCopy} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Copy</button>
            <button onClick={() => handleExportFile("xls")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Excel</button>
            <button onClick={handlePrintTable} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">PDF</button>
            <button onClick={() => handleExportFile("csv")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">CSV</button>
            <button onClick={handlePrintTable} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Print</button>

            <div className="relative">
              <button
                onClick={() => setShowColVisibility(!showColVisibility)}
                className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1"
              >
                Column visibility ▾
              </button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-48 space-y-1 text-xs">
                  {Object.keys(visibleColumns).map((colKey) => (
                    <label key={colKey} className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer capitalize">
                      <input
                        type="checkbox"
                        checked={visibleColumns[colKey]}
                        onChange={() => setVisibleColumns(prev => ({ ...prev, [colKey]: !prev[colKey] }))}
                        className="rounded text-purple-600 focus:ring-purple-500 h-3.5 w-3.5"
                      />
                      <span>{colKey.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <input
              type="text"
              placeholder="Search data records..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
              className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56 dark:text-gray-100"
            />
          </div>
        </div>

        {/* Data Matrix Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                {visibleColumns.offFileNo && <th className="p-3 w-16">#Off. File No.</th>}
                {visibleColumns.regCaseNo && <th className="p-3">Reg. Case No.</th>}
                {visibleColumns.partiesName && <th className="p-3">Parties Name</th>}
                {visibleColumns.court && <th className="p-3">Court</th>}
                {visibleColumns.prevDate && <th className="p-3">Previous Date</th>}
                {visibleColumns.nextDate && <th className="p-3">Next Date</th>}
                {visibleColumns.action && <th className="p-3 w-20 print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-400 dark:text-gray-400 font-medium bg-gray-50/10 dark:bg-gray-700/50 animate-pulse">
                    Scanning live range registry indexes...
                  </td>
                </tr>
              ) : displayRows.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-400 dark:text-gray-400 bg-gray-50/20 dark:bg-gray-700/50">
                    No matching litigation records found inside the specified date framework boundaries.
                  </td>
                </tr>
              ) : (
                displayRows.map((row) => (
                  <tr key={row.id || row.caseNumber} className="hover:bg-gray-50/50 dark:hover:bg-gray-700 transition-colors">
                    {visibleColumns.offFileNo && <td className="p-3 font-semibold text-gray-500 dark:text-gray-400 ">{row.officeFileNumber}</td>}
                    {visibleColumns.regCaseNo && <td className="p-3 font-bold text-purple-900 dark:text-purple-400 ">{row.caseNumber}</td>}
                    {visibleColumns.partiesName && (
                      <td className="p-3 font-medium text-gray-900 dark:text-gray-100 ">
                        {row.plaintiff} <span className="text-gray-400 dark:text-gray-400  font-normal">vs</span> {row.defendant}
                      </td>
                    )}
                    {visibleColumns.court && <td className="p-3 font-medium text-gray-800 dark:text-gray-100 ">{row.court?.name || row.courtId || row.courtName}</td>}
                    {visibleColumns.prevDate && <td className="p-3 text-gray-500 dark:text-gray-400 ">{row.previousDate || "N/A"}</td>}
                    {visibleColumns.nextDate && <td className="p-3 font-bold text-gray-900 dark:text-gray-100 bg-purple-50/20 dark:bg-purple-900/20">{row.nextDate}</td>}
                    {visibleColumns.action && (
                      <td className="p-3 flex items-center space-x-1.5 print:hidden">
                        <button
                          onClick={() => openDetails(row)}
                          className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/40 rounded"
                          title="View Details"
                        >
                          👁️
                        </button>
                        <button
                          onClick={() => openEdit(row)}
                          className="p-1 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/40 rounded"
                          title="Edit"
                        >
                          ✏️
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-100 dark:border-gray-700 text-[11px] text-gray-400 dark:text-gray-400 font-medium flex justify-between items-center">
          <span>Displaying {displayRows.length} of {cases.length} on this page ({totalElements} total in range)</span>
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

      {/* View / Edit Modal */}
      {selectedCase && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto shadow-2xl">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 rounded-t-2xl">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 ">{isEditMode ? "Edit Case" : "Case Details"}</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">{selectedCase.caseNumber}</p>
              </div>
              <button onClick={closeModal} className="text-3xl text-gray-400 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
            </div>

            <div className="p-6 space-y-6">
              {isEditMode ? (
                // Edit Form
                <div className="space-y-4">
                  <input
                    name="caseNumber" value={editForm.caseNumber || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Case Number"
                  />
                  <input
                    name="plaintiff" value={editForm.plaintiff || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Plaintiff"
                  />
                  <input
                    name="defendant" value={editForm.defendant || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Defendant"
                  />
                  <input
                    name="nextDate" type="date" value={editForm.nextDate || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                  <textarea
                    name="description" value={editForm.description || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Description"
                  />
                  <select
                    name="status" value={editForm.status || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="">Select Status</option>
                    <option value="Pending">Pending</option>
                    <option value="Filed">Filed</option>
                    <option value="Disposed">Disposed</option>
                  </select>
                </div>
              ) : (
                // View Mode
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Plaintiff</p>
                      <p className="font-medium text-lg">{selectedCase.plaintiff}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Defendant</p>
                      <p className="font-medium text-lg">{selectedCase.defendant}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Description / Summary</p>
                    <p className="mt-1 text-gray-700 dark:text-gray-300 ">{selectedCase.description || "No description available"}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Filing Date</p>
                      <p>{selectedCase.filingDate || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Next Date</p>
                      <p className="font-bold text-lg">{selectedCase.nextDate}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Court</p>
                      <p className="font-medium">{selectedCase.court?.name || selectedCase.courtId || selectedCase.courtName}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Status</p>
                      <p className="capitalize font-medium">{selectedCase.status}</p>
                    </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400  mb-2">Office File No.</p>
                    <p className="font-medium">{selectedCase.officeFileNumber}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t flex justify-end gap-3 bg-gray-50 dark:bg-gray-700/50 rounded-b-2xl">
              {isEditMode ? (
                <>
                  <button onClick={closeModal} className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                  <button onClick={saveEdit} className="px-6 py-3 bg-purple-700 text-white rounded-xl hover:bg-purple-800">Save Changes</button>
                </>
              ) : (
                <>
                  <button onClick={() => printCaseDetails(selectedCase)} className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">Print</button>
                  <button onClick={closeModal} className="px-8 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-900">Close</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}