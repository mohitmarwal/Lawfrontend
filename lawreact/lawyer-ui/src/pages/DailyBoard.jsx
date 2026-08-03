import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import { printTable } from "../utils/printTable";

// Large enough to pull the entire matching dataset in one request (backend's
// Pageable max page size) so search and print/PDF work across every page.
const FETCH_ALL_SIZE = 2000;

export default function DailyBoard() {
  const [selectedDate, setSelectedDate] = useState("2026-07-05");
  const [searchTerm, setSearchTerm] = useState("");
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const [visibleCols, setVisibleCols] = useState({
    fileNo: true, regNo: true, parties: true, court: true, prevDate: true, nextDate: true
  });

  const toggleColumn = (col) => setVisibleCols(prev => ({ ...prev, [col]: !prev[col] }));

  const handleExportFile = (type) => {
    const headers = ["Off. File No", "Reg. Case No", "Parties Name", "Court", "Previous Date", "Next Date"];
    const rows = filteredCases.map(r => [r.fileNo, r.regNo, r.parties, r.court, r.prevDate, r.nextDate]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `DailyBoard_${selectedDate}.${type}`);
    link.click();
  };

const handleCopy = () => {
    // Create a plain text version of your filtered cases for the clipboard
    const textToCopy = filteredCases.map(item =>
      `${item.fileNo || ""}, ${item.regNo || ""}, ${item.parties || ""}, ${item.court || ""}, ${item.nextDate || ""}`
    ).join("\n");

    if (navigator.clipboard && window.isSecureContext) {
      // Modern method
      navigator.clipboard.writeText(textToCopy)
        .then(() => alert("Data copied to clipboard!"))
        .catch(err => console.error("Failed to copy:", err));
    } else {
      // Fallback method for older browser versions
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        alert("Data copied to clipboard!");
      } catch (err) {
        console.error("Fallback copy failed", err);
      }
      document.body.removeChild(textArea);
    }
  };

  const handlePrintTable = () => {
    const headers = ["Off. File No", "Reg. Case No", "Parties Name", "Court", "Previous Date", "Next Date"];
    const rows = filteredCases.map(r => [r.fileNo, r.regNo, r.parties, r.court, r.prevDate, r.nextDate]);
    printTable({
      title: "Daily Board",
      subtitle: `${selectedDate} — ${filteredCases.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
      headers,
      rows,
    });
  };

  useEffect(() => {
    const fetchDailyBoard = async () => {
      setLoading(true);
      try {
        // Fetch every matching row (not just one page) so search and
        // print/PDF operate across the full result set; pagination below is
        // client-side.
        const response = await axiosInstance.get("/api/cases/daily-board/paged", {
          params: { date: selectedDate, page: 0, size: FETCH_ALL_SIZE },
        });
        setCases(response.data?.content || []);
        setPage(0);
      } catch (error) { setCases([]); } finally { setLoading(false); }
    };
    fetchDailyBoard();
  }, [selectedDate]);

  const filteredCases = cases.filter((item) => {
    const searchString = `${item.fileNo || ""} ${item.regNo || ""} ${item.parties || ""} ${item.court || ""}`.toLowerCase();
    return searchString.includes(searchTerm.toLowerCase());
  });
  const totalElements = filteredCases.length;
  const totalPages = Math.max(1, Math.ceil(filteredCases.length / pageSize));
  const displayRows = filteredCases.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div className="p-6 space-y-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 ">Daily Board</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 ">Cases listed for {selectedDate}.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase">Select Date:</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => { setSelectedDate(e.target.value); setPage(0); }}
            className="border border-gray-300 dark:border-gray-600 rounded-md px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 focus:ring-1 focus:ring-gray-400 outline-none"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex justify-between items-center gap-4">
        <div className="flex gap-2">
          <button onClick={() => handleCopy()} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Copy</button>
          <button onClick={() => handleExportFile('xls')} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Excel</button>
          <button onClick={() => handleExportFile('csv')} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">CSV</button>
          <button onClick={handlePrintTable} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Print</button>

          <div className="relative">
            <button
              onClick={() => setShowColVisibility(!showColVisibility)}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              Column visibility
            </button>
            {showColVisibility && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl p-2 z-10 text-xs">
                {Object.keys(visibleCols).map(col => (
                  <label key={col} className="flex items-center gap-2 p-1 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 ">
                    <input type="checkbox" checked={visibleCols[col]} onChange={() => toggleColumn(col)} />
                    {col.toUpperCase()}
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
        <input
            placeholder="Search records..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
            className="bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm w-64 focus:ring-1 focus:ring-gray-400 outline-none dark:text-gray-100"
        />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-400 text-[11px] font-bold uppercase">
            <tr>
              <th className="p-4">#</th>
              {visibleCols.fileNo && <th className="p-4">Off. File No.</th>}
              {visibleCols.regNo && <th className="p-4">Reg. Case No.</th>}
              {visibleCols.parties && <th className="p-4">Parties Name</th>}
              {visibleCols.court && <th className="p-4">Court</th>}
              {visibleCols.prevDate && <th className="p-4">Previous Date</th>}
              {visibleCols.nextDate && <th className="p-4">Next Date</th>}
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {loading ? <tr><td colSpan="7" className="p-10 text-center">Loading...</td></tr> :
             displayRows.length > 0 ? displayRows.map((item, idx) => (
              <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700 ">
                <td className="p-4 text-gray-400 dark:text-gray-400 ">{page * pageSize + idx + 1}</td>
                {visibleCols.fileNo && <td className="p-4 text-purple-900 dark:text-purple-400 font-semibold">{item.fileNo || "-"}</td>}
                {visibleCols.regNo && <td className="p-4 font-mono text-xs">{item.regNo}</td>}
                {visibleCols.parties && <td className="p-4">{item.parties}</td>}
                {visibleCols.court && <td className="p-4">{item.court}</td>}
                {visibleCols.prevDate && <td className="p-4 text-gray-500 dark:text-gray-400 text-xs">{item.prevDate || "-"}</td>}
                {visibleCols.nextDate && <td className="p-4 text-purple-700 dark:text-purple-400 font-bold text-xs">{item.nextDate}</td>}
              </tr>
            )) : <tr><td colSpan="7" className="p-12 text-center text-gray-500 dark:text-gray-400 ">No records found.</td></tr>}

          </tbody>
        </table>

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