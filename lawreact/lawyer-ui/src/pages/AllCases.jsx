import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import CaseDocuments from "../components/CaseDocuments";
import { generateCaseReport } from "../utils/caseReport";
import { NEW_UI } from "../config/ui";
import { printTable, printSections } from "../utils/printTable";
import { formatDateDDMMYY } from "../utils/formatDate";
import AddNewCase from "./AddNewCase";
import CaseForAParticularDate from "./CaseForAParticularDate";
import CaseBetweenDates from "./CaseBetweenDates";
import CaseBeforeDates from "./CaseBeforeDates";
import DailyBoard from "./DailyBoard";
import { useAdminAccess } from "../hooks/useAdminAccess";
import { useCurrentUser } from "../hooks/useCurrentUser";

// Large enough to pull the entire matching dataset in one request (backend's
// Pageable max page size) so search and print/PDF work across every page,
// not just the 20 rows currently shown on screen.
const FETCH_ALL_SIZE = 2000;

export default function AllCases() {
  const location = useLocation();
  const { allowed: isAdminUser } = useAdminAccess();
  const { user: currentUser } = useCurrentUser();
  const [cases, setCases] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [taskModalCase, setTaskModalCase] = useState(null);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const [visibleColumns, setVisibleColumns] = useState({
    offFileNo: true,
    regCaseNo: true,
    partiesName: true,
    court: true,
    prevDate: true,
    nextDate: true,
    status: true,
    openTasks: true,
    action: true,
  });

  const [editForm, setEditForm] = useState({});
  const [courtsList, setCourtsList] = useState([]);
  const [associatesList, setAssociatesList] = useState([]);

  useEffect(() => {
    axiosInstance.get("/api/courts").then((res) => setCourtsList(res.data || [])).catch((err) => console.error("Error loading courts:", err));
    axiosInstance.get("/api/users").then((res) => setAssociatesList(res.data || [])).catch((err) => console.error("Error loading associates:", err));
    axiosInstance.get("/api/tasks").then((res) => setTasks(res.data || [])).catch((err) => console.error("Error loading tasks:", err));
  }, []);

  const getOpenTasksForCase = (caseId) =>
    tasks.filter((t) => t.caseDetails?.id === caseId && t.status?.toUpperCase() !== "COMPLETED");

  // New-UI only: consolidates AllCases/PendingCases/DisposeOfCase, plus the
  // New Case / date-filter / daily-board tools, into buttons on this one
  // page instead of separate sidebar entries.
  const [activeTab, setActiveTab] = useState(location.state?.activeTab || "all");
  const [view, setView] = useState("list"); // list | new | particular-date | between-dates | before-dates | daily-board
  const [tabCounts, setTabCounts] = useState({ all: 0, pending: 0, disposed: 0, mine: 0 });
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    if (!NEW_UI) return;
    const resolveCurrentUser = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const jsonPayload = decodeURIComponent(
          window.atob(base64).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")
        );
        const decoded = JSON.parse(jsonPayload);
        const email = decoded.sub || decoded.email;
        if (!email) return;
        const res = await axiosInstance.get(`/api/users/email/${email}`);
        setCurrentUserId(res.data?.id || null);
      } catch (err) {
        console.error("Could not resolve current user for My cases tab:", err);
      }
    };
    resolveCurrentUser();
  }, []);

  useEffect(() => {
    if (!NEW_UI) return;
    const fetchCounts = async () => {
      try {
        const [allRes, pendingRes, disposedRes] = await Promise.all([
          axiosInstance.get("/api/cases/paged", { params: { page: 0, size: 1 } }),
          axiosInstance.get("/api/cases/status/Pending/paged", { params: { page: 0, size: 1 } }),
          axiosInstance.get("/api/cases/status/Disposed/paged", { params: { page: 0, size: 1 } }),
        ]);
        setTabCounts((prev) => ({
          ...prev,
          all: allRes.data?.totalElements || 0,
          pending: pendingRes.data?.totalElements || 0,
          disposed: disposedRes.data?.totalElements || 0,
        }));
      } catch (err) {
        console.error("Could not load case tab counts:", err);
      }
    };
    fetchCounts();
  }, [cases]);

  useEffect(() => {
    if (view !== "list") return;
    fetchAllCases();
  }, [activeTab, currentUserId, view]);

  const fetchAllCases = async () => {
    if (NEW_UI && activeTab === "mine" && !currentUserId) return;
    try {
      setLoading(true);
      setError("");

      const endpoint = !NEW_UI ? "/api/cases/paged"
        : activeTab === "pending" ? "/api/cases/status/Pending/paged"
        : activeTab === "disposed" ? "/api/cases/status/Disposed/paged"
        : activeTab === "mine" ? `/api/cases/lawyer/${currentUserId}/paged`
        : "/api/cases/paged";

      // Fetch every matching row (not just one page) so search and print/PDF
      // operate across the full result set; pagination below is client-side.
      const response = await axiosInstance.get(endpoint, { params: { page: 0, size: FETCH_ALL_SIZE } });
      setCases(response.data?.content || []);
      setPage(0);
      if (NEW_UI && activeTab === "mine") {
        setTabCounts((prev) => ({ ...prev, mine: response.data?.totalElements || 0 }));
      }
    } catch (err) {
      console.error("Error loading complete litigation directory:", err);
      setError("Failed to fetch full directory records from the API server.");
    } finally {
      setLoading(false);
    }
  };

  const changeTab = (tab) => {
    setActiveTab(tab);
    setPage(0);
  };

  const filteredCases = cases.filter(c =>
    c.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.defendant?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.officeFileNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.status?.toLowerCase().includes(searchTerm.toLowerCase()) ||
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
    setEditForm({
      ...caseItem,
      courtId: caseItem.court?.id || "",
      assignedUserId: caseItem.assignedUser?.id || "",
    });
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
      const payload = {
        ...editForm,
        court: editForm.courtId ? { id: editForm.courtId } : null,
        assignedUser: editForm.assignedUserId ? { id: editForm.assignedUserId } : null,
      };
      delete payload.courtId;
      delete payload.assignedUserId;
      await axiosInstance.put(`/api/cases/${selectedCase.id}`, payload);
      alert("Case updated successfully!");
      closeModal();
      fetchAllCases();
    } catch (err) {
      alert("Failed to update case.");
    }
  };

  const handleCopy = () => {
    const text = displayRows.map(r => `${r.officeFileNumber}\t${r.caseNumber}\t${r.plaintiff} vs ${r.defendant}\t${r.courtId || r.courtName}\t${r.status}`).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied complete folder registry directory to clipboard!");
  };

  const handleExportFile = (type) => {
    const headers = ["Off. File No", "Reg. Case No", "Parties Name", "Court", "Previous Date", "Next Date", "Status"];
    const rows = displayRows.map(r => [r.officeFileNumber, r.caseNumber, `${r.plaintiff} vs ${r.defendant}`, r.courtId || r.courtName, r.previousDate, r.nextDate, r.status]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `All_Registered_Cases.${type === "csv" ? "csv" : "xls"}`);
    link.click();
  };

  const handlePrintTable = () => {
    const headers = ["Off. File No", "Reg. Case No", "Parties Name", "Court", "Previous Date", "Next Date", "Status"];
    const rows = filteredCases.map(r => [
      r.officeFileNumber, r.caseNumber, `${r.plaintiff} vs ${r.defendant}`,
      r.court?.name || r.courtId || r.courtName, r.previousDate, r.nextDate,
      r.status?.toLowerCase().startsWith("disp") ? "Disposed of" : "Pending",
    ]);
    const tabLabel = activeTab === "pending" ? "Pending cases" : activeTab === "disposed" ? "Disposed cases" : activeTab === "mine" ? "My cases" : "All cases";
    printTable({
      title: "Cases",
      subtitle: `${tabLabel} — ${filteredCases.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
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
          { label: "Case Number", value: caseItem.caseNumber },
          { label: "Office File No.", value: caseItem.officeFileNumber },
        ] },
        { fields: [
          { label: "Plaintiff", value: caseItem.plaintiff },
          { label: "Defendant", value: caseItem.defendant },
        ] },
        { fields: [
          { label: "Filing Date", value: caseItem.filingDate },
          { label: "Next Date", value: caseItem.nextDate },
        ] },
        { fields: [
          { label: "Court", value: caseItem.court?.name || caseItem.courtId || caseItem.courtName },
          { label: "Assigned Associate / Lawyer", value: caseItem.assignedUser ? `${caseItem.assignedUser.name || ""} ${caseItem.assignedUser.surname || ""}`.trim() : "-" },
        ] },
        { fields: [
          { label: "Case Type", value: caseItem.caseType },
          { label: "Matter Type", value: caseItem.matterType },
          { label: "Limitation Date", value: caseItem.limitationDate },
        ] },
        { type: "text", label: "Description / Summary", value: caseItem.description || "No description available" },
        { fields: [
          { label: "Status", value: caseItem.status },
        ] },
      ],
    });
  };

  const toolButtonClass = (key) =>
    `px-3 py-1.5 text-xs font-medium rounded-md border ${
      view === key
        ? "bg-purple-700 text-white border-purple-700"
        : "text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
    }`;

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      {/* Title Header Section */}
      <div className="border-b border-gray-100 dark:border-gray-700 pb-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <span className="text-xs font-semibold text-gray-400 dark:text-gray-400 print:hidden">Cases / Directories</span>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Cases</h1>
          <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">Full directory of every registered matter.</p>
        </div>
        {NEW_UI && (
          <div className="flex flex-wrap gap-1.5 print:hidden">
            <button onClick={() => setView("new")} className={toolButtonClass("new")}>+ Add New Case</button>
            <button onClick={() => setView("list")} className={toolButtonClass("list")}>Cases list</button>
            <button onClick={() => setView("particular-date")} className={toolButtonClass("particular-date")}>Particular date</button>
            <button onClick={() => setView("between-dates")} className={toolButtonClass("between-dates")}>Between dates</button>
            <button onClick={() => setView("before-dates")} className={toolButtonClass("before-dates")}>Before dates</button>
            <button onClick={() => setView("daily-board")} className={toolButtonClass("daily-board")}>Daily board</button>
          </div>
        )}
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      {view === "new" && <AddNewCase />}
      {view === "particular-date" && <CaseForAParticularDate />}
      {view === "between-dates" && <CaseBetweenDates />}
      {view === "before-dates" && <CaseBeforeDates />}
      {view === "daily-board" && <DailyBoard />}

      {view === "list" && (
      <>
      {NEW_UI && (
        <div className="flex gap-1.5 -mt-2">
          {[
            ["all", `All cases (${tabCounts.all})`],
            ["pending", `Pending (${tabCounts.pending})`],
            ["disposed", `Disposed (${tabCounts.disposed})`],
            ["mine", "My cases"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => changeTab(key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                activeTab === key ? "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300" : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Main Table Layout Panel */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">

        {/* Actions Export & Text-Search Filter Row */}
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleCopy} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Copy</button>
            <button onClick={() => handleExportFile("xls")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Excel</button>
            <button onClick={handlePrintTable} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">PDF</button>
            <button onClick={() => handleExportFile("csv")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">CSV</button>
            <button onClick={handlePrintTable} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Print</button>

            <div className="relative">
              <button onClick={() => setShowColVisibility(!showColVisibility)} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1">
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
              placeholder="Search complete system directory..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
              className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56 dark:text-gray-100"
            />
          </div>
        </div>

        {/* Structural Core Data Matrix Table */}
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
                {visibleColumns.status && <th className="p-3 w-24">Status</th>}
                {visibleColumns.openTasks && <th className="p-3 w-24">Open Tasks</th>}
                {visibleColumns.action && <th className="p-3 w-20 print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
              {loading ? (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-gray-400 dark:text-gray-400 font-medium bg-gray-50/10 dark:bg-gray-700/50 animate-pulse">
                    Parsing master legal matter archives...
                  </td>
                </tr>
              ) : displayRows.length === 0 ? (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-gray-400 dark:text-gray-400 font-medium bg-gray-50/20 dark:bg-gray-700/50">
                    No records found inside the directory index.
                  </td>
                </tr>
              ) : (
                displayRows.map((row) => {
                  const isDisposed = row.status?.toLowerCase().startsWith("disp");
                  return (
                    <tr key={row.id || row.caseNumber} className="hover:bg-gray-50/50 dark:hover:bg-gray-700 transition-colors">
                      {visibleColumns.offFileNo && <td className="p-3 font-semibold text-gray-500 dark:text-gray-400 ">{row.officeFileNumber}</td>}
                      {visibleColumns.regCaseNo && <td className="p-3 font-bold text-purple-900 dark:text-purple-400 ">{row.caseNumber}</td>}
                      {visibleColumns.partiesName && (
                        <td className="p-3 font-medium text-gray-900 dark:text-gray-100 ">
                          {row.plaintiff} <span className="text-gray-400 dark:text-gray-400  font-normal">vs</span> {row.defendant}
                        </td>
                      )}
                      {visibleColumns.court && <td className="p-3 font-medium text-gray-800 dark:text-gray-100 ">{row.court?.name || row.courtId || row.courtName}</td>}
                      {visibleColumns.prevDate && <td className="p-3 text-gray-500 dark:text-gray-400 ">{formatDateDDMMYY(row.previousDate) || "N/A"}</td>}
                      {visibleColumns.nextDate && <td className="p-3 font-bold text-gray-900 dark:text-gray-100">{formatDateDDMMYY(row.nextDate) || "N/A"}</td>}
                      {visibleColumns.status && (
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider ${
                            isDisposed ? "bg-gray-100 dark:bg-gray-900/40 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700" : "bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                          }`}>
                            {isDisposed ? "Disposed" : "Active"}
                          </span>
                        </td>
                      )}
                      {visibleColumns.openTasks && (
                        <td className="p-3">
                          <button
                            onClick={() => setTaskModalCase(row)}
                            className="text-purple-700 dark:text-purple-400 font-bold hover:underline"
                            title="View open tasks"
                          >
                            {getOpenTasksForCase(row.id).length}
                          </button>
                        </td>
                      )}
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
                            title="Edit Entry"
                          >
                            ✏️
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Summary Stats Counter */}
        <div className="p-3 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-100 dark:border-gray-700 text-[11px] text-gray-400 dark:text-gray-400 font-medium flex justify-between items-center">
          <span>Displaying {displayRows.length} of {cases.length} on this page ({totalElements} total across all pages)</span>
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
      </>
      )}

      {/* View / Edit Modal */}
      {selectedCase && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto shadow-2xl">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 rounded-t-2xl">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 ">{isEditMode ? "Edit Case" : "Case Details"}</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">{selectedCase.caseNumber}</p>
              </div>
              <div className="flex items-center gap-3">
                {!isEditMode && (
                  <button onClick={() => generateCaseReport(selectedCase)} className="px-3 py-1.5 text-xs font-bold text-purple-700 dark:text-purple-400 bg-white dark:bg-gray-800 border border-purple-200 dark:border-purple-800 rounded-lg hover:bg-purple-50 dark:hover:bg-gray-700">
                    📄 Full Report
                  </button>
                )}
                <button onClick={closeModal} className="text-3xl text-gray-400 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {isEditMode ? (
                // Edit Form
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Court Case Number</label>
                      <input
                        name="caseNumber" value={editForm.caseNumber || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Court Case Number"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Office File Number</label>
                      <input
                        name="officeFileNumber" value={editForm.officeFileNumber || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Office File Number"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Plaintiff / Appellant / Petitioner / Applicant / Complainant</label>
                      <input
                        name="plaintiff" value={editForm.plaintiff || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Plaintiff / Appellant / Petitioner / Applicant / Complainant"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Defendant / Respondent / Non-Applicant / Accused</label>
                      <input
                        name="defendant" value={editForm.defendant || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Defendant / Respondent / Non-Applicant / Accused"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Your Client</label>
                      <input
                        name="yourClient" value={editForm.yourClient || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Other</label>
                      <input
                        name="otherParty" value={editForm.otherParty || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Filing Date</label>
                      <input
                        name="filingDate" type="date" value={editForm.filingDate || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Next Date</label>
                      <input
                        name="nextDate" type="date" value={editForm.nextDate || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Court</label>
                      <select
                        name="courtId" value={editForm.courtId || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      >
                        <option value="">Select Court</option>
                        {courtsList.map((court) => (
                          <option key={court.id} value={court.id}>{court.name} — {court.location}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Assigned Associate / Lawyer</label>
                      {isAdminUser ? (
                        <select
                          name="assignedUserId" value={editForm.assignedUserId || ""} onChange={handleEditChange}
                          className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        >
                          <option value="">Select Associate</option>
                          {associatesList.map((associate) => (
                            <option key={associate.id} value={associate.id}>{associate.name} {associate.surname} ({associate.email})</option>
                          ))}
                        </select>
                      ) : (
                        <select disabled value={editForm.assignedUserId || ""} className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-lg">
                          <option value={editForm.assignedUserId || ""}>
                            {currentUser ? `${currentUser.name} ${currentUser.surname} (${currentUser.email})` : "Loading..."}
                          </option>
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Case Type / Matter Type / Limitation Date - hidden from
                      the UI per QA request; state/payload wiring stays
                      intact (see AddNewCase.jsx for the same treatment). */}
                  {false && (
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Case Type</label>
                      <input
                        name="caseType" value={editForm.caseType || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="e.g. Civil Suit"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Matter Type</label>
                      <input
                        name="matterType" value={editForm.matterType || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="e.g. Property Dispute"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Limitation Date</label>
                      <input
                        name="limitationDate" type="date" value={editForm.limitationDate || ""} onChange={handleEditChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Case Summary</label>
                    <textarea
                      name="description" value={editForm.description || ""} onChange={handleEditChange}
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent h-28" placeholder="Case Summary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Status</label>
                    <select
                      name="status" value={editForm.status || ""} onChange={handleEditChange}
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    >
                      <option value="">Select Status</option>
                      <option value="Pending">Active</option>
                      <option value="Disposed">Disposed</option>
                    </select>
                  </div>
                </div>
              ) : (
                // View Mode
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Court Case Number</p>
                      <p className="font-medium text-lg">{selectedCase.caseNumber || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Office File No.</p>
                      <p className="font-medium text-lg">{selectedCase.officeFileNumber || "-"}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Plaintiff / Appellant / Petitioner / Applicant / Complainant</p>
                      <p className="font-medium text-lg">{selectedCase.plaintiff}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Defendant / Respondent / Non-Applicant / Accused</p>
                      <p className="font-medium text-lg">{selectedCase.defendant}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Your Client</p>
                      <p className="font-medium text-lg">{selectedCase.yourClient || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Other</p>
                      <p className="font-medium text-lg">{selectedCase.otherParty || "-"}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Filing Date</p>
                      <p>{formatDateDDMMYY(selectedCase.filingDate) || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Next Date</p>
                      <p className="font-bold text-lg">{formatDateDDMMYY(selectedCase.nextDate) || "-"}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Court</p>
                      <p className="font-medium">{selectedCase.court?.name || selectedCase.courtId || selectedCase.courtName || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Assigned Associate / Lawyer</p>
                      <p className="font-medium">
                        {selectedCase.assignedUser
                          ? `${selectedCase.assignedUser.name || ""} ${selectedCase.assignedUser.surname || ""}`.trim()
                          : "-"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-6">
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Case Type</p>
                      <p className="font-medium">{selectedCase.caseType || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Matter Type</p>
                      <p className="font-medium">{selectedCase.matterType || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Limitation Date</p>
                      <p className="font-medium">{selectedCase.limitationDate || "-"}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Description / Summary</p>
                    <p className="mt-1 text-gray-700 dark:text-gray-300 ">{selectedCase.description || "No description available"}</p>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400  mb-2">Status</p>
                    <p className="font-medium capitalize">{selectedCase.status}</p>
                  </div>

                  <CaseDocuments caseId={selectedCase.id} />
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
                <button onClick={closeModal} className="px-8 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-900">Close</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Open Tasks Modal */}
      {taskModalCase && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 ">Open Tasks</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">{taskModalCase.caseNumber}</p>
              </div>
              <button onClick={() => setTaskModalCase(null)} className="text-2xl text-gray-400 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3">Task</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Priority</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Due Date</th>
                    <th className="p-3">Assigned To</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
                  {getOpenTasksForCase(taskModalCase.id).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-400 dark:text-gray-400">No open tasks for this case.</td>
                    </tr>
                  ) : (
                    getOpenTasksForCase(taskModalCase.id).map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700">
                        <td className="p-3 font-medium text-gray-900 dark:text-gray-100 ">{t.task}</td>
                        <td className="p-3">{t.type || "-"}</td>
                        <td className="p-3">{t.priority || "-"}</td>
                        <td className="p-3">{t.status || "-"}</td>
                        <td className="p-3">{t.dueDate || "-"}</td>
                        <td className="p-3">{t.assignedTo ? `${t.assignedTo.name} ${t.assignedTo.surname}` : "-"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t flex justify-end">
              <button
                onClick={() => setTaskModalCase(null)}
                className="px-6 py-2 bg-gray-800 text-white rounded-xl hover:bg-gray-900"
              >
                ← Back
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
