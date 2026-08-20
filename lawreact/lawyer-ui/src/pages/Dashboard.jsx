import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import { printTable } from "../utils/printTable";

// Cards that map to an existing page in the app: clicking "More info" just
// navigates there (Cases page also gets which tab to preselect).
const CARD_DESTINATIONS = {
  disposed: { path: "/cases/all", state: { activeTab: "disposed" } },
  pending: { path: "/cases/all", state: { activeTab: "pending" } },
  notices: { path: "/notices/hub" },
  tasks: { path: "/tasks/all" },
};

// Cards with no dedicated page: fetch the underlying records and render them
// in an ad-hoc table inside the modal instead.
// Each fetch() resolves { id, cells } per row - id is only meaningful (and
// only rendered as a checkbox) for cards that also define approveEndpoint.
const CARD_TABLES = {
  dates: {
    title: "Cases With a Scheduled Hearing Date",
    columns: ["Reg. Case No.", "Office File No.", "Parties", "Previous Date", "Next Date", "Court"],
    rowType: "case",
    fetch: async () => {
      const res = await axiosInstance.get("/api/cases/paged", { params: { page: 0, size: 2000 } });
      return (res.data?.content || [])
        .filter((c) => c.nextDate)
        .map((c) => ({
          id: c.id,
          raw: c,
          cells: [c.caseNumber || "-", c.officeFileNumber || "-", `${c.plaintiff || ""} vs ${c.defendant || ""}`, c.previousDate || "-", c.nextDate, c.court?.name || "-"],
        }));
    },
  },
  approvals: {
    title: "Hearing Entries Awaiting Approval",
    columns: ["Reg. Case No.", "Associate", "Parties Name", "Hearing Date", "Next Date", "Hearing Summary"],
    approveEndpoint: (id) => `/api/hearing-dates/${id}/approve`,
    fetch: async () => {
      const res = await axiosInstance.get("/api/hearing-dates");
      return (res.data || [])
        .filter((h) => !h.approved)
        .map((h) => ({
          id: h.id,
          cells: [
            h.caseDetails?.caseNumber || "-",
            h.caseDetails?.assignedUser ? `${h.caseDetails.assignedUser.name || ""} ${h.caseDetails.assignedUser.surname || ""}`.trim() : "-",
            h.caseDetails ? `${h.caseDetails.plaintiff || ""} vs ${h.caseDetails.defendant || ""}` : "-",
            h.hearingDate || "-",
            h.nextDate || "-",
            h.summary || "-",
          ],
        }));
    },
  },
  noticeApprovals: {
    title: "Notices Awaiting Approval",
    columns: ["Reference No.", "Office File No.", "Case", "Notice Date"],
    approveEndpoint: (id) => `/api/notices/${id}/approve`,
    fetch: async () => {
      const res = await axiosInstance.get("/api/notices");
      return (res.data || [])
        .filter((n) => !n.approved)
        .map((n) => ({ id: n.id, cells: [n.referenceNo || "-", n.officeFileNo || "-", n.caseDetails?.caseNumber || "-", n.noticeDate || "-"] }));
    },
  },
  limitation: {
    title: "Cases With Limitation Beginning Within 30 Days",
    columns: ["Reg. Case No.", "Office File No.", "Parties", "Limitation Date", "Delivery Start Date", "Delivery End Date"],
    rowType: "case",
    fetch: async () => {
      const res = await axiosInstance.get("/api/cases/paged", { params: { page: 0, size: 2000 } });
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const in30Days = new Date(today); in30Days.setDate(in30Days.getDate() + 30);
      return (res.data?.content || [])
        .filter((c) => {
          if (!c.limitationDate) return false;
          const d = new Date(c.limitationDate);
          return d >= today && d <= in30Days;
        })
        .map((c) => ({
          id: c.id,
          raw: c,
          cells: [c.caseNumber || "-", c.officeFileNumber || "-", `${c.plaintiff || ""} vs ${c.defendant || ""}`, c.limitationDate, c.deliveryStartDate || "-", c.deliveryEndDate || "-"],
        }));
    },
  },
  filed: {
    title: "Filed Suit / Complaint Cases",
    columns: ["Case No.", "Parties", "Case Type"],
    fetch: async () => {
      const res = await axiosInstance.get("/api/cases/paged", { params: { page: 0, size: 2000 } });
      return (res.data?.content || [])
        .filter((c) => c.caseType && ["SUIT", "COMPLAINT"].includes(c.caseType.toUpperCase()))
        .map((c) => ({ id: c.id, cells: [c.caseNumber || "-", `${c.plaintiff || ""} vs ${c.defendant || ""}`, c.caseType] }));
    },
  },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    disposedCases: 0,
    pendingCases: 0,
    pendingDates: 0,
    pendingApprovals: 0,
    notices: 0,
    noticePendingApprovals: 0,
    pendingTasks: 0,
    limitationBegins: 0,
    filedSuit: 0
  });
  const [hearings, setHearings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedHearing, setSelectedHearing] = useState(null);
  const [modalType, setModalType] = useState(null); // For card modals
  const [modalRows, setModalRows] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalSelectedIds, setModalSelectedIds] = useState([]);
  const [modalApproving, setModalApproving] = useState(false);
  const [modalSearchTerm, setModalSearchTerm] = useState("");
  const [upcomingHearings, setUpcomingHearings] = useState([]);
  const [noticeApprovalRows, setNoticeApprovalRows] = useState([]);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const todayStr = new Date().toISOString().split('T')[0];
      const in7Days = new Date(); in7Days.setDate(in7Days.getDate() + 7);
      const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];
      const in7DaysStr = in7Days.toISOString().split('T')[0];

      const [summaryRes, hearingsRes, upcomingRes, noticeApprovalsRes] = await Promise.all([
        axiosInstance.get("/api/dashboard/summary"),
        axiosInstance.get(`/api/cases/next-date-range?start=${todayStr}&end=${todayStr}`).catch(() => ({ data: [] })),
        axiosInstance.get(`/api/cases/next-date-range?start=${tomorrowStr}&end=${in7DaysStr}`).catch(() => ({ data: [] })),
        CARD_TABLES.noticeApprovals.fetch().catch(() => []),
      ]);

      setUpcomingHearings(upcomingRes.data || []);
      setNoticeApprovalRows(noticeApprovalsRes || []);

      if (summaryRes.data) {
        const data = summaryRes.data;
        setStats({
          disposedCases: data.disposedCases || 0,
          pendingCases: data.pendingCases || 0,
          pendingDates: data.pendingDates || 0,
          pendingApprovals: data.pendingApprovals || 0,
          notices: data.notices || 0,
          noticePendingApprovals: data.noticePendingApprovals || 0,
          pendingTasks: data.pendingTasks || 0,
          limitationBegins: data.limitationBegins || 0,
          filedSuit: data.filedSuitComplaint || 0
        });
      }

      setHearings(hearingsRes.data || []);
    } catch (err) {
      console.error("Dashboard Fetch Error:", err);
      setError("Failed to synchronize metric indices from the backend server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const filteredHearings = hearings.filter(h =>
    h.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    h.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    h.defendant?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openHearingDetails = (hearing) => {
    setSelectedHearing(hearing);
    setIsEditMode(false);
  };

  const openHearingEdit = (hearing) => {
    setSelectedHearing(hearing);
    setEditForm({
      nextDate: hearing.nextDate || "",
      status: hearing.status || "Pending",
      description: hearing.description || "",
    });
    setIsEditMode(true);
  };

  const closeHearingDetails = () => {
    setSelectedHearing(null);
    setIsEditMode(false);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const saveHearingEdit = async () => {
    setSaving(true);
    try {
      const payload = { ...selectedHearing, ...editForm };
      await axiosInstance.put(`/api/cases/${selectedHearing.id}`, payload);
      closeHearingDetails();
      fetchDashboardData();
    } catch (err) {
      alert("Failed to update hearing.");
    } finally {
      setSaving(false);
    }
  };

  const openCardModal = async (type) => {
    const destination = CARD_DESTINATIONS[type];
    if (destination) {
      navigate(destination.path, destination.state ? { state: destination.state } : undefined);
      return;
    }

    setModalType(type);
    setModalRows([]);
    setModalSelectedIds([]);
    setModalSearchTerm("");
    setModalLoading(true);
    try {
      const table = CARD_TABLES[type];
      const rows = table ? await table.fetch() : [];
      setModalRows(rows);
    } catch (err) {
      console.error("Failed to load card detail data:", err);
    } finally {
      setModalLoading(false);
    }
  };

  const closeCardModal = () => {
    setModalType(null);
    setModalRows([]);
    setModalSelectedIds([]);
  };

  const toggleModalSelect = (id) => {
    setModalSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleModalSelectAll = () => {
    const allIds = modalRows.map((r) => r.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => modalSelectedIds.includes(id));
    setModalSelectedIds(allSelected ? [] : allIds);
  };

  const handleModalBulkApprove = async () => {
    const table = CARD_TABLES[modalType];
    if (!table?.approveEndpoint || modalSelectedIds.length === 0) return;
    if (!window.confirm(`Approve ${modalSelectedIds.length} selected entr${modalSelectedIds.length === 1 ? "y" : "ies"}?`)) return;
    setModalApproving(true);
    try {
      await Promise.all(modalSelectedIds.map((id) => axiosInstance.post(table.approveEndpoint(id))));
      setModalSelectedIds([]);
      setModalRows(await table.fetch());
      fetchDashboardData();
    } catch (err) {
      alert("Failed to approve some entries.");
    } finally {
      setModalApproving(false);
    }
  };

  const filteredModalRows = modalRows.filter((row) =>
    modalSearchTerm === "" ||
    row.cells.some((cell) => String(cell ?? "").toLowerCase().includes(modalSearchTerm.toLowerCase()))
  );

  const handleModalCopy = () => {
    const table = CARD_TABLES[modalType];
    const text = [table.columns.join("\t"), ...filteredModalRows.map((r) => r.cells.join("\t"))].join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied!");
  };

  const handleModalExport = (type) => {
    const table = CARD_TABLES[modalType];
    const delimiter = type === "csv" ? "," : "\t";
    const content = [
      table.columns.join(delimiter),
      ...filteredModalRows.map((r) => r.cells.map((c) => `"${c ?? ""}"`).join(delimiter)),
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${table.title}.${type === "csv" ? "csv" : "xls"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleModalPrint = () => {
    const table = CARD_TABLES[modalType];
    printTable({
      title: table.title,
      subtitle: `${filteredModalRows.length} record(s)`,
      headers: table.columns,
      rows: filteredModalRows.map((r) => r.cells),
    });
  };

  const handleReminder = async (row) => {
    const recipient = window.prompt("Send a WhatsApp reminder to (phone number):");
    if (!recipient) return;
    try {
      await axiosInstance.post("/api/notifications/send", {
        caseDetails: { id: row.id },
        channel: "whatsapp",
        recipient,
        message: `Reminder: case ${row.raw?.caseNumber || ""} has an upcoming date/limitation deadline.`,
      });
      alert("Reminder sent.");
    } catch (err) {
      alert("Failed to send reminder.");
    }
  };

  const handleDeleteCase = async (row) => {
    if (!window.confirm(`Delete case ${row.raw?.caseNumber || row.id}? This cannot be undone.`)) return;
    try {
      await axiosInstance.delete(`/api/cases/${row.id}`);
      setModalRows((prev) => prev.filter((r) => r.id !== row.id));
      fetchDashboardData();
    } catch (err) {
      alert("Failed to delete case.");
    }
  };

  const handleCopyText = () => {
    if (filteredHearings.length === 0) {
      alert("No listed matters available to copy.");
      return;
    }

    let textContent = "Reg. Case No.\tFile No.\tParties Name\tLast Summary\tCourt\n";
    filteredHearings.forEach((h) => {
      const partyStr = `${h.plaintiff || "N/A"} vs ${h.defendant || "N/A"}`;
      textContent += `${h.caseNumber || "N/A"}\t${h.officeFileNumber || "N/A"}\t${partyStr}\t${h.description || "N/A"}\t${h.courtId || "N/A"}\n`;
    });

    navigator.clipboard.writeText(textContent)
      .then(() => alert("Today's hearings copied to clipboard successfully!"))
      .catch((err) => console.error("Failed to execute data clipboard write: ", err));
  };

  const handleExportCSV = () => {
    if (filteredHearings.length === 0) {
      alert("No data available to export.");
      return;
    }

    const headers = ["Reg. Case No.", "File No.", "Parties Name", "Last Summary", "Court"];
    const rows = filteredHearings.map(h => [
      h.caseNumber || "N/A",
      h.officeFileNumber || "N/A",
      `${h.plaintiff || "N/A"} vs ${h.defendant || "N/A"}`,
      h.description || "No summary entry.",
      h.courtId || "District Court"
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(val => `"${val.toString().replace(/"/g, '""')}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.setAttribute("href", url);
    link.setAttribute("download", `Hearings_Report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="p-6 min-h-screen flex items-center justify-center bg-[#FBFBFC] dark:bg-gray-900">
        <div className="text-sm font-medium text-gray-500 dark:text-gray-400 animate-pulse">Synchronizing dashboard intelligence...</div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6">
      {/* Top Header Section */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">At-a-glance command centre for Sarda & Associates.</p>
      </div>

      {error && <div className="p-4 bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300 rounded-lg text-sm">⚠️ {error}</div>}

      {/* Grid Cards Metrics Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: "Disposed of Cases", value: stats.disposedCases, icon: "🔨", color: "text-green-600 bg-green-50 dark:text-green-300 dark:bg-green-900/40", type: "disposed" },
          { label: "Pending Cases", value: stats.pendingCases, icon: "⏳", color: "text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-900/40", type: "pending" },
          { label: "Pending Dates", value: stats.pendingDates, icon: "🧳", color: "text-blue-600 bg-blue-50 dark:text-blue-300 dark:bg-blue-900/40", type: "dates" },
          { label: "Pending Approvals", value: stats.pendingApprovals, icon: "🛡️", color: "text-orange-600 bg-orange-50 dark:text-orange-300 dark:bg-orange-900/40", type: "approvals" },
          { label: "Notice", value: stats.notices, icon: "📄", color: "text-blue-600 bg-blue-50 dark:text-blue-300 dark:bg-blue-900/40", type: "notices" },
          { label: "Notice Pending Approvals", value: stats.noticePendingApprovals, icon: "🛡️", color: "text-purple-600 bg-purple-50 dark:text-purple-300 dark:bg-purple-900/40", type: "noticeApprovals" },
          { label: "Pending Tasks", value: stats.pendingTasks, icon: "🔔", color: "text-orange-600 bg-orange-50 dark:text-orange-300 dark:bg-orange-900/40", type: "tasks" },
          { label: "Limitation Begins", value: stats.limitationBegins, icon: "⏳", color: "text-red-600 bg-red-50 dark:text-red-300 dark:bg-red-900/40", type: "limitation" },
          { label: "Filed Suit/Complaint", value: stats.filedSuit, icon: "📄", color: "text-blue-600 bg-blue-50 dark:text-blue-300 dark:bg-blue-900/40", type: "filed" },
        ].map((card, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-3xs flex flex-col justify-between relative min-h-[120px] hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-gray-400 dark:text-gray-400 uppercase tracking-wider">{card.label}</span>
              <span className={`p-1.5 rounded-lg text-sm ${card.color}`}>{card.icon}</span>
            </div>
            <div className="mt-2 text-2xl font-black text-gray-900 dark:text-gray-100">{card.value}</div>
            <button
              onClick={() => openCardModal(card.type)}
              className="text-[11px] text-purple-600 dark:text-purple-400 font-medium hover:underline mt-2 text-left self-start"
            >
              More info ›
            </button>
          </div>
        ))}
      </div>

      {/* Today's Hearings Layout Wrapper */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-3xs overflow-hidden mt-6">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Recent Hearing</h3>
            <p className="text-[11px] text-gray-400 dark:text-gray-400 mt-0.5">{filteredHearings.length} matter(s) listed for today</p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopyText}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1"
            >
              📋 Copy
            </button>
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1"
            >
              📊 Excel
            </button>
            <input
              type="text"
              placeholder="Search by case no or party name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/70 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-400 font-semibold">
                <th className="p-3 w-12">#</th>
                <th className="p-3">Reg. Case No.</th>
                <th className="p-3">File No.</th>
                <th className="p-3">Parties Name</th>
                <th className="p-3">Last Summary</th>
                <th className="p-3">Court</th>
                <th className="p-3 w-24">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
              {filteredHearings.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-400 dark:text-gray-400 font-medium bg-gray-50/30 dark:bg-gray-700/20">
                    No hearings scheduled for today.
                  </td>
                </tr>
              ) : (
                filteredHearings.map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="p-3 text-gray-400 dark:text-gray-400 font-medium">{idx + 1}</td>
                    <td className="p-3 font-bold text-gray-900 dark:text-gray-100">{row.caseNumber || "N/A"}</td>
                    <td className="p-3 text-gray-500 dark:text-gray-400">{row.officeFileNumber || "N/A"}</td>
                    <td className="p-3 font-medium text-gray-900 dark:text-gray-100">
                      {row.plaintiff} <span className="text-gray-400 dark:text-gray-400 font-normal">vs</span> {row.defendant}
                    </td>
                    <td className="p-3 text-gray-500 dark:text-gray-400 max-w-xs truncate">{row.description || "No summary entry."}</td>
                    <td className="p-3 font-semibold text-gray-800 dark:text-gray-100">{row.courtId || "District Court"}</td>
                    <td className="p-3 flex items-center space-x-2">
                      <button
                        onClick={() => openHearingDetails(row)}
                        className="p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/40 rounded"
                        title="View Details"
                      >
                        👁️
                      </button>
                      <button
                        onClick={() => openHearingEdit(row)}
                        className="p-1 text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/40 rounded"
                        title="Modify Row"
                      >
                        ✏️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upcoming Schedule - hearings in the next 7 days, distinct from
          today's (see Recent Hearing above). */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-3xs overflow-hidden mt-6">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Upcoming Schedule</h3>
          <p className="text-[11px] text-gray-400 dark:text-gray-400 mt-0.5">{upcomingHearings.length} matter(s) scheduled in the next 7 days</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/70 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-400 font-semibold">
                <th className="p-3 w-12">#</th>
                <th className="p-3">Reg. Case No.</th>
                <th className="p-3">Parties Name</th>
                <th className="p-3">Next Date</th>
                <th className="p-3">Court</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
              {upcomingHearings.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-gray-400 dark:text-gray-400 font-medium bg-gray-50/30 dark:bg-gray-700/20">
                    No hearings scheduled in the next 7 days.
                  </td>
                </tr>
              ) : (
                upcomingHearings.map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="p-3 text-gray-400 dark:text-gray-400 font-medium">{idx + 1}</td>
                    <td className="p-3 font-bold text-gray-900 dark:text-gray-100">{row.caseNumber || "N/A"}</td>
                    <td className="p-3 font-medium text-gray-900 dark:text-gray-100">{row.plaintiff} <span className="text-gray-400 dark:text-gray-400 font-normal">vs</span> {row.defendant}</td>
                    <td className="p-3 font-semibold text-gray-800 dark:text-gray-100">{row.nextDate}</td>
                    <td className="p-3 text-gray-500 dark:text-gray-400">{row.courtId || row.court?.name || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Notice Approval - always-visible, unlike the "Notice Pending
          Approvals" metric card above which only shows a count/modal. */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-3xs overflow-hidden mt-6">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Notice Approval</h3>
          <p className="text-[11px] text-gray-400 dark:text-gray-400 mt-0.5">{noticeApprovalRows.length} notice(s) awaiting approval</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/70 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-400 font-semibold">
                <th className="p-3">Reference No.</th>
                <th className="p-3">Office File No.</th>
                <th className="p-3">Case</th>
                <th className="p-3">Notice Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
              {noticeApprovalRows.length === 0 ? (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-gray-400 dark:text-gray-400 font-medium bg-gray-50/30 dark:bg-gray-700/20">
                    No notices awaiting approval.
                  </td>
                </tr>
              ) : (
                noticeApprovalRows.map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
                    {row.cells.map((cell, cellIdx) => (
                      <td key={cellIdx} className="p-3">{cell}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card Modal */}
      {modalType && (() => {
        const table = CARD_TABLES[modalType];
        const canApprove = !!table?.approveEndpoint;
        const hasActions = table?.rowType === "case";
        const columnCount = (table?.columns || []).length + (canApprove ? 1 : 0) + (hasActions ? 1 : 0) || 1;
        const allModalSelected = canApprove && filteredModalRows.length > 0 && filteredModalRows.every((r) => modalSelectedIds.includes(r.id));
        return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-5xl max-h-[85vh] overflow-auto">
            <div className="p-6 border-b dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">{table?.title || "More Information"}</h2>
              <button onClick={closeCardModal} className="text-2xl text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200">✕</button>
            </div>

            <div className="mx-6 mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                <button onClick={handleModalCopy} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">Copy</button>
                <button onClick={() => handleModalExport("csv")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">CSV</button>
                <button onClick={() => handleModalExport("xls")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">Excel</button>
                <button onClick={handleModalPrint} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">Print / PDF</button>
              </div>
              <input
                type="text"
                placeholder="Search..."
                value={modalSearchTerm}
                onChange={(e) => setModalSearchTerm(e.target.value)}
                className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56"
              />
            </div>

            {canApprove && modalSelectedIds.length > 0 && (
              <div className="mx-6 mt-4 flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 dark:bg-emerald-900/40 dark:border-emerald-800 rounded-lg px-4 py-2.5">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">{modalSelectedIds.length} selected</span>
                <button
                  onClick={handleModalBulkApprove}
                  disabled={modalApproving}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:bg-emerald-300"
                >
                  {modalApproving ? "Approving..." : "Approve Selected"}
                </button>
              </div>
            )}

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                    {canApprove && (
                      <th className="p-3 w-8">
                        <input type="checkbox" checked={allModalSelected} onChange={toggleModalSelectAll} className="accent-purple-600" />
                      </th>
                    )}
                    {(table?.columns || []).map((col) => (
                      <th key={col} className="p-3">{col}</th>
                    ))}
                    {hasActions && <th className="p-3 w-32">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
                  {modalLoading ? (
                    <tr>
                      <td colSpan={columnCount} className="p-8 text-center text-gray-400 dark:text-gray-400 animate-pulse">
                        Loading records...
                      </td>
                    </tr>
                  ) : filteredModalRows.length === 0 ? (
                    <tr>
                      <td colSpan={columnCount} className="p-8 text-center text-gray-400 dark:text-gray-400">
                        No records found.
                      </td>
                    </tr>
                  ) : (
                    filteredModalRows.map((row, idx) => (
                      <tr key={row.id || idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50">
                        {canApprove && (
                          <td className="p-3">
                            <input
                              type="checkbox"
                              checked={modalSelectedIds.includes(row.id)}
                              onChange={() => toggleModalSelect(row.id)}
                              className="accent-purple-600"
                            />
                          </td>
                        )}
                        {row.cells.map((cell, cellIdx) => (
                          <td key={cellIdx} className="p-3">{cell}</td>
                        ))}
                        {hasActions && (
                          <td className="p-3">
                            <div className="flex items-center gap-1.5">
                              <button onClick={() => { closeCardModal(); openHearingDetails({ ...row.raw, courtId: row.raw.court?.name }); }} className="p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/40 rounded" title="View">👁️</button>
                              <button onClick={() => { closeCardModal(); openHearingEdit({ ...row.raw, courtId: row.raw.court?.name }); }} className="p-1 text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/40 rounded" title="Edit">✏️</button>
                              {modalType === "limitation" && (
                                <>
                                  <button onClick={() => handleReminder(row)} className="p-1 text-purple-600 hover:bg-purple-50 dark:text-purple-400 dark:hover:bg-purple-900/40 rounded" title="Reminder">🔔</button>
                                  <button onClick={() => navigate("/notices/hub")} className="p-1 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 rounded" title="Notice View">📄</button>
                                  <button onClick={() => handleDeleteCase(row)} className="p-1 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/40 rounded" title="Delete">🗑️</button>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t dark:border-gray-700 flex justify-end">
              <button
                onClick={closeCardModal}
                className="px-6 py-2 bg-gray-800 text-white rounded-xl hover:bg-gray-900"
              >
                ← Back
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Hearing Details Modal */}
      {selectedHearing && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold dark:text-gray-100">{isEditMode ? "Edit Hearing" : "Hearing Details"}</h2>
                <p className="text-gray-500 dark:text-gray-400">{selectedHearing.caseNumber}</p>
              </div>
              <button onClick={closeHearingDetails} className="text-2xl">✕</button>
            </div>

            {isEditMode ? (
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Next Date</label>
                  <input
                    type="date" name="nextDate" value={editForm.nextDate || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Status</label>
                  <select
                    name="status" value={editForm.status || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Disposed">Disposed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Case Summary</label>
                  <textarea
                    name="description" value={editForm.description || ""} onChange={handleEditChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 h-28"
                  />
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Plaintiff</p>
                    <p className="font-medium dark:text-gray-100">{selectedHearing.plaintiff}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Defendant</p>
                    <p className="font-medium dark:text-gray-100">{selectedHearing.defendant}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Case Summary</p>
                  <p className="mt-1 text-gray-700 dark:text-gray-300">{selectedHearing.description || "No summary available"}</p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Next Date</p>
                    <p className="dark:text-gray-100">{selectedHearing.nextDate}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Court</p>
                    <p className="dark:text-gray-100">{selectedHearing.courtId || "District Court"}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="p-6 border-t dark:border-gray-700 flex justify-end gap-3">
              {isEditMode ? (
                <>
                  <button onClick={closeHearingDetails} className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                  <button onClick={saveHearingEdit} disabled={saving} className="px-6 py-3 bg-purple-700 text-white rounded-xl hover:bg-purple-800 disabled:bg-purple-400">
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </>
              ) : (
                <button
                  onClick={closeHearingDetails}
                  className="px-8 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-900"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}