import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import AllNotices from "./AllNotices";
import NoticeDetailModal from "../components/NoticeDetailModal";
import { printTable } from "../utils/printTable";
import { NEW_UI } from "../config/ui";
import { useAdminAccess } from "../hooks/useAdminAccess";

// Large enough to pull the entire dataset in one request (backend's Pageable
// max page size) so search and print/PDF work across every page, not just
// the 20 rows currently shown on screen.
const FETCH_ALL_SIZE = 2000;

export default function Notices() {
  const { allowed: isAdminUser } = useAdminAccess();
  const [view, setView] = useState("list"); // list | followups
  const [selectedIds, setSelectedIds] = useState([]);
  const [approving, setApproving] = useState(false);
  const [notices, setNotices] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const [visibleColumns, setVisibleColumns] = useState({
    caseNumber: true,
    officeFileNo: true,
    referenceNo: true,
    plaintiff: true,
    defendant: true,
    noticeDate: true,
    dispatchDate: true,
    courier: true,
    tracking: true,
    delivery: true,
    suitStatus: true,
    approved: true,
  });

  const [formData, setFormData] = useState({
    officeFileNo: "",
    referenceNo: "",
    noticeDate: "",
    dispatchDate: "",
    courierName: "",
    trackingNumber: "",
    deliveryStatus: "PENDING",
    suitStatus: "Not Filed",
    clientSide: "Plaintiff",
    yourClient: "",
    others: "",
    description: "",
    summary: "",
    contactName: "",
    whatsappNumber: "",
    email: "",
    caseDetails: { id: "" }
  });
  const [currentUserId, setCurrentUserId] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [savingNotice, setSavingNotice] = useState(false);

  useEffect(() => {
    fetchNotices();
    fetchCases();
  }, []);

  useEffect(() => {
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
        console.error("Could not resolve current user for notice creation:", err);
      }
    };
    resolveCurrentUser();
  }, []);

  const fetchNotices = async () => {
    try {
      setLoading(true);
      // Fetch every notice (not just one page) so search/filter/print work
      // across the full result set; pagination below is done client-side.
      const response = await axiosInstance.get("/api/notices/paged", { params: { page: 0, size: FETCH_ALL_SIZE } });
      setNotices(response.data?.content || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load notices.");
    } finally {
      setLoading(false);
    }
  };

  const fetchCases = async () => {
    try {
      const res = await axiosInstance.get("/api/cases");
      setCases(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };


const filteredNotices = notices.filter((n) => {

  const search = searchTerm.toLowerCase();

  const matchesSearch =
    search === "" ||
    (n.officeFileNo?.toLowerCase().includes(search) ||
      n.referenceNo?.toLowerCase().includes(search) ||
      n.caseDetails?.plaintiff?.toLowerCase().includes(search) ||
      n.caseDetails?.defendant?.toLowerCase().includes(search));

  const status = (n.deliveryStatus || "")
    .replace(/\s+/g, "_")
    .toUpperCase();

  let matchesFilter = true;

  if (filterStatus === "DELIVERED") {
    matchesFilter = status === "DELIVERED";
  } else if (filterStatus === "UNDELIVERED") {
    matchesFilter = [
      "UNDELIVERED",
      "FAILED",
      "IN_TRANSIT",
      "RETURNED",
      "PENDING"
    ].includes(status);
  }

  return matchesFilter && matchesSearch;

});

const totalElements = filteredNotices.length;
const totalPages = Math.max(1, Math.ceil(filteredNotices.length / pageSize));
const displayRows = filteredNotices.slice(page * pageSize, page * pageSize + pageSize);
const columnCount = (isAdminUser ? 1 : 0) + Object.values(visibleColumns).filter(Boolean).length;

// Every pending notice matching the current search/tab filter is
// selectable - not just the current page - so "select all" really means
// all, regardless of pagination. Approving an already-approved one is a
// no-op there's no reason to offer.
const selectableIds = filteredNotices.filter((n) => !n.approved).map((n) => n.id);
const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));

const toggleSelect = (id) => {
  setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
};

const toggleSelectAll = () => {
  setSelectedIds((prev) =>
    allSelected ? prev.filter((id) => !selectableIds.includes(id)) : [...new Set([...prev, ...selectableIds])]
  );
};

const handleBulkApprove = async () => {
  if (selectedIds.length === 0) return;
  if (!window.confirm(`Approve ${selectedIds.length} selected notice(s)?`)) return;
  setApproving(true);
  try {
    await Promise.all(selectedIds.map((id) => axiosInstance.post(`/api/notices/${id}/approve`)));
    setSelectedIds([]);
    fetchNotices();
  } catch (err) {
    alert("Failed to approve some notices.");
  } finally {
    setApproving(false);
  }
};


  const handleSaveNotice = async (e) => {
    e.preventDefault();
    setSavingNotice(true);
    try {
      const payload = {
        ...formData,
        caseDetails: formData.caseDetails.id ? { id: formData.caseDetails.id } : null,
        createdBy: currentUserId ? { id: currentUserId } : null,
      };
      const res = await axiosInstance.post("/api/notices", payload);
      const noticeId = res.data?.id;

      if (noticeId && documentFile) {
        const docForm = new FormData();
        docForm.append("file", documentFile);
        await axiosInstance.post(`/api/notices/${noticeId}/document`, docForm, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }
      if (noticeId && receiptFile) {
        const receiptForm = new FormData();
        receiptForm.append("file", receiptFile);
        await axiosInstance.post(`/api/notices/${noticeId}/receipt`, receiptForm, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      alert("Notice saved successfully!");
      setIsModalOpen(false);
      resetForm();
      fetchNotices();
    } catch (err) {
      alert("Failed to save notice.");
    } finally {
      setSavingNotice(false);
    }
  };

  const resetForm = () => {
    setFormData({
      officeFileNo: "",
      referenceNo: "",
      noticeDate: "",
      dispatchDate: "",
      courierName: "",
      trackingNumber: "",
      deliveryStatus: "PENDING",
      suitStatus: "Not Filed",
      clientSide: "Plaintiff",
      yourClient: "",
      others: "",
      description: "",
      summary: "",
      contactName: "",
      whatsappNumber: "",
      email: "",
      caseDetails: { id: "" }
    });
    setDocumentFile(null);
    setReceiptFile(null);
  };

  const handleCopy = () => {
    const text = filteredNotices.map(n => `${n.officeFileNo}\t${n.referenceNo}\t${n.deliveryStatus}`).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied!");
  };

  const handleExport = (type) => {
    const headers = ["Case Number","Office File No","Reference No","Plaintiff","Defendant","Notice Date","Dispatch Date","Courier","Tracking","Delivery","Suit Status"];
    const rows = filteredNotices.map(n => [
      n.caseDetails?.caseNumber, n.officeFileNo, n.referenceNo, n.caseDetails?.plaintiff, n.caseDetails?.defendant,
      n.noticeDate, n.dispatchDate, n.courierName, n.trackingNumber, n.deliveryStatus, n.suitStatus
    ]);
    const csv = [headers.join(","), ...rows.map(r => r.map(field => `"${field || ''}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Notices_${filterStatus}.csv`;
    link.click();
  };

  const handlePrint = () => {
    const headers = ["Case Number", "Office File No", "Reference No", "Plaintiff", "Defendant", "Notice Date", "Dispatch Date", "Courier", "Tracking", "Delivery", "Suit Status"];
    const rows = filteredNotices.map(n => [
      n.caseDetails?.caseNumber, n.officeFileNo, n.referenceNo, n.caseDetails?.plaintiff, n.caseDetails?.defendant,
      n.noticeDate, n.dispatchDate, n.courierName, n.trackingNumber, n.deliveryStatus, n.suitStatus,
    ]);
    printTable({
      title: "Notices",
      subtitle: `${filterStatus === "ALL" ? "All notices" : filterStatus === "DELIVERED" ? "Delivered" : "Undelivered / In transit"} — ${filteredNotices.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
      headers,
      rows,
    });
  };

  const toolButtonClass = (key) =>
    `px-3 py-1.5 text-xs font-medium rounded-md border ${
      view === key
        ? "bg-purple-700 text-white border-purple-700"
        : "text-gray-700 bg-gray-50 border-gray-200 hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700"
    }`;

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="print:hidden flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">All Followups List</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Pre-suit notices dispatched by the office</p>
        </div>
        {NEW_UI && (
          <div className="flex flex-wrap gap-1.5 print:hidden">
            <button onClick={() => setView("list")} className={toolButtonClass("list")}>Notices list</button>
            <button onClick={() => setView("followups")} className={toolButtonClass("followups")}>Followups register</button>
          </div>
        )}
      </div>

      {view === "followups" ? (
        <AllNotices embedded />
      ) : (
        <>
      <div className="flex flex-wrap gap-3 print:hidden">
        <button onClick={() => { setFilterStatus("ALL"); setPage(0); }} className={`px-5 py-2 text-xs font-bold rounded-lg ${filterStatus === "ALL" ? "bg-purple-700 text-white" : "bg-white border dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"}`}>All</button>
        <button onClick={() => { setFilterStatus("DELIVERED"); setPage(0); }} className={`px-5 py-2 text-xs font-bold rounded-lg ${filterStatus === "DELIVERED" ? "bg-green-600 text-white" : "bg-white border dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"}`}>Delivered</button>
        <button onClick={() => { setFilterStatus("UNDELIVERED"); setPage(0); }} className={`px-5 py-2 text-xs font-bold rounded-lg ${filterStatus === "UNDELIVERED" ? "bg-red-600 text-white" : "bg-white border dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"}`}>Undelivered / In Transit</button>
        <button onClick={() => setIsModalOpen(true)} className="ml-auto px-5 py-2 text-xs font-bold bg-purple-700 text-white rounded-lg">➕ New Notice</button>
      </div>

      {isAdminUser && selectedIds.length > 0 && (
        <div className="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 print:hidden dark:bg-emerald-900/40 dark:border-emerald-800">
          <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">{selectedIds.length} notice(s) selected</span>
          <button
            onClick={handleBulkApprove}
            disabled={approving}
            className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:bg-emerald-300"
          >
            {approving ? "Approving..." : "Approve Selected"}
          </button>
        </div>
      )}

      {error && <div className="text-red-600 bg-red-50 p-3 rounded dark:bg-red-900/40 dark:text-red-300">{error}</div>}

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        <div className="p-4 border-b flex flex-wrap items-center justify-between gap-4 print:hidden dark:border-gray-700">
          <div className="flex gap-2">
            <button onClick={handleCopy} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Copy</button>
            <button onClick={() => handleExport("csv")} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">CSV</button>
            <button onClick={() => handleExport("xls")} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Excel</button>
            <button onClick={handlePrint} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Print / PDF</button>

            <div className="relative">
              <button onClick={() => setShowColVisibility(!showColVisibility)} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 flex items-center gap-1 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Column visibility ▾</button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-3 z-50 w-56 text-sm dark:bg-gray-800 dark:border-gray-700">
                  {Object.keys(visibleColumns).map(key => (
                    <label key={key} className="flex items-center gap-2 py-1 px-2 hover:bg-gray-50 rounded cursor-pointer dark:hover:bg-gray-700">
                      <input type="checkbox" checked={visibleColumns[key]} onChange={() => setVisibleColumns(prev => ({...prev, [key]: !prev[key]}))} className="accent-purple-600" />
                      <span className="capitalize dark:text-gray-300">{key.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <input
            placeholder="Search notices..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
            className="w-80 px-4 py-2.5 border border-gray-300 bg-white text-gray-900 rounded-xl focus:ring-2 focus:ring-purple-500 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b text-xs uppercase font-semibold text-gray-600 dark:bg-gray-700/50 dark:border-gray-700 dark:text-gray-300">
                {isAdminUser && (
                  <th className="p-4 w-8">
                    <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="accent-purple-600" />
                  </th>
                )}
                {visibleColumns.caseNumber && <th className="p-4 text-left">Case Number</th>}
                {visibleColumns.officeFileNo && <th className="p-4 text-left">Office File No</th>}
                {visibleColumns.referenceNo && <th className="p-4 text-left">Reference No</th>}
                {visibleColumns.plaintiff && <th className="p-4 text-left">Plaintiff / Appellant / Petitioner / Applicant / Complainant</th>}
                {visibleColumns.defendant && <th className="p-4 text-left">Defendant / Respondent / Non-Applicant / Accused</th>}
                {visibleColumns.noticeDate && <th className="p-4 text-left">Notice Date</th>}
                {visibleColumns.dispatchDate && <th className="p-4 text-left">Dispatch Date</th>}
                {visibleColumns.courier && <th className="p-4 text-left">Courier</th>}
                {visibleColumns.tracking && <th className="p-4 text-left">Tracking</th>}
                {visibleColumns.delivery && <th className="p-4 text-left">Delivery</th>}
                {visibleColumns.suitStatus && <th className="p-4 text-left">Suit Status</th>}
                {visibleColumns.approved && <th className="p-4 text-left">Approval</th>}
              </tr>
            </thead>
            <tbody className="divide-y text-gray-700 dark:text-gray-300">
              {loading ? (
                <tr><td colSpan={columnCount} className="p-12 text-center">Loading...</td></tr>
              ) : displayRows.length === 0 ? (
                <tr><td colSpan={columnCount} className="p-12 text-center text-gray-400 dark:text-gray-400">No records found for this filter</td></tr>
              ) : (
                displayRows.map((n) => (
                  <tr key={n.id} onClick={() => setSelectedNotice(n)} className="hover:bg-gray-50 cursor-pointer dark:hover:bg-gray-700">
                    {isAdminUser && (
                      <td className="p-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(n.id)}
                          disabled={n.approved}
                          onChange={() => toggleSelect(n.id)}
                          className="accent-purple-600"
                        />
                      </td>
                    )}
                    {visibleColumns.caseNumber && <td className="p-4 font-bold text-purple-900 dark:text-purple-400">{n.caseDetails?.caseNumber || "-"}</td>}
                    {visibleColumns.officeFileNo && <td className="p-4 font-medium">{n.officeFileNo}</td>}
                    {visibleColumns.referenceNo && <td className="p-4">{n.referenceNo}</td>}
                    {visibleColumns.plaintiff && <td className="p-4">{n.caseDetails?.plaintiff || "-"}</td>}
                    {visibleColumns.defendant && <td className="p-4">{n.caseDetails?.defendant || "-"}</td>}
                    {visibleColumns.noticeDate && <td className="p-4">{n.noticeDate}</td>}
                    {visibleColumns.dispatchDate && <td className="p-4">{n.dispatchDate}</td>}
                    {visibleColumns.courier && <td className="p-4">{n.courierName}</td>}
                    {visibleColumns.tracking && <td className="p-4 text-xs">{n.trackingNumber}</td>}
                    {visibleColumns.delivery && (
                      <td className="p-4">
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${n.deliveryStatus === "DELIVERED" ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"}`}>
                          {n.deliveryStatus || "PENDING"}
                        </span>
                      </td>
                    )}
                    {visibleColumns.suitStatus && <td className="p-4">{n.suitStatus || "Not Filed"}</td>}
                    {visibleColumns.approved && (
                      <td className="p-4">
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${n.approved ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"}`}>
                          {n.approved ? "Approved" : "Pending Approval"}
                        </span>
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
      </>
      )}

      {/* Modal with Courier + Tracking */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveNotice} className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5 max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">New Notice</h2>

            <div className="space-y-4">
              <select value={formData.caseDetails.id} onChange={e => setFormData({...formData, caseDetails: {id: e.target.value}})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100">
                <option value="">N/A (no case)</option>
                {cases.map(c => <option key={c.id} value={c.id}>{c.caseNumber} - {c.plaintiff}</option>)}
              </select>

              <input value={formData.officeFileNo} onChange={e => setFormData({...formData, officeFileNo: e.target.value})} placeholder="Office File No *" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" required />
              <input value={formData.referenceNo} onChange={e => setFormData({...formData, referenceNo: e.target.value})} placeholder="Reference No *" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" required />

              <select value={formData.clientSide} onChange={e => setFormData({...formData, clientSide: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100">
                <option value="Plaintiff">Client Side: Plaintiff / Appellant / Petitioner / Applicant / Complainant</option>
                <option value="Defendant">Client Side: Defendant / Respondent / Non-Applicant / Accused</option>
              </select>

              <input value={formData.yourClient} onChange={e => setFormData({...formData, yourClient: e.target.value})} placeholder="Your Client" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
              <input value={formData.others} onChange={e => setFormData({...formData, others: e.target.value})} placeholder="Others" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />

              <div className="grid grid-cols-2 gap-4">
                <input type="date" value={formData.noticeDate} onChange={e => setFormData({...formData, noticeDate: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" required />
                <input type="date" value={formData.dispatchDate} onChange={e => setFormData({...formData, dispatchDate: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
              </div>

              <input value={formData.courierName} onChange={e => setFormData({...formData, courierName: e.target.value})} placeholder="Courier Name" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
              <input value={formData.trackingNumber} onChange={e => setFormData({...formData, trackingNumber: e.target.value})} placeholder="Tracking Number" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />

              <div className="border-t border-gray-100 dark:border-gray-700 pt-4 space-y-4">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Contact</p>
                <input value={formData.contactName} onChange={e => setFormData({...formData, contactName: e.target.value})} placeholder="Name" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
                <input value={formData.whatsappNumber} onChange={e => setFormData({...formData, whatsappNumber: e.target.value})} placeholder="WhatsApp Number" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
                <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="Email ID" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
              </div>

              <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Notice Description" rows={3} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
              <textarea value={formData.summary} onChange={e => setFormData({...formData, summary: e.target.value})} placeholder="Summary" rows={2} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />

              <select value={formData.deliveryStatus} onChange={e => setFormData({...formData, deliveryStatus: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100">
                <option value="PENDING">Pending</option>
                <option value="IN_TRANSIT">In Transit</option>
                <option value="DELIVERED">Delivered</option>
                <option value="FAILED">Failed</option>
                <option value="UNDELIVERED">Undelivered</option>
              </select>

              <select value={formData.suitStatus} onChange={e => setFormData({...formData, suitStatus: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100">
                <option value="Not Filed">Not Filed</option>
                <option value="Filed">Filed</option>
                <option value="In Progress">In Progress</option>
              </select>

              <div className="border-t border-gray-100 pt-4 space-y-3 dark:border-gray-700">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Notice Document</label>
                  <input
                    type="file"
                    onChange={(e) => setDocumentFile(e.target.files[0] || null)}
                    className="w-full text-xs text-gray-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-purple-50 file:text-purple-700 file:text-xs file:font-bold dark:text-gray-300 dark:file:bg-purple-900/40 dark:file:text-purple-300"
                  />
                  {documentFile && <p className="text-xs text-gray-400 mt-1">{documentFile.name}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Postal Tracking / Receipt Scan</label>
                  <input
                    type="file"
                    onChange={(e) => setReceiptFile(e.target.files[0] || null)}
                    className="w-full text-xs text-gray-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-purple-50 file:text-purple-700 file:text-xs file:font-bold dark:text-gray-300 dark:file:bg-purple-900/40 dark:file:text-purple-300"
                  />
                  {receiptFile && <p className="text-xs text-gray-400 mt-1">{receiptFile.name}</p>}
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => { setIsModalOpen(false); resetForm(); }} className="flex-1 py-3 border rounded-xl text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</button>
              <button type="submit" disabled={savingNotice} className="flex-1 py-3 bg-purple-700 text-white rounded-xl disabled:bg-purple-400">
                {savingNotice ? "Saving..." : "Save Notice"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedNotice && (
        <NoticeDetailModal
          notice={selectedNotice}
          onClose={() => setSelectedNotice(null)}
          onUpdated={(updated) => { setSelectedNotice(updated); fetchNotices(); }}
        />
      )}
    </div>
  );
}