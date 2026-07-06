import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";

export default function Dashboard() {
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

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const todayStr = new Date().toISOString().split('T')[0];

        const [summaryRes, hearingsRes] = await Promise.all([
          axiosInstance.get("/api/dashboard/summary"),
          axiosInstance.get(`/api/cases/next-date-range?start=${todayStr}&end=${todayStr}`).catch(() => ({ data: [] }))
        ]);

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

    fetchDashboardData();
  }, []);

  const filteredHearings = hearings.filter(h =>
    h.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    h.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    h.defendant?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openHearingDetails = (hearing) => {
    setSelectedHearing(hearing);
  };

  const closeHearingDetails = () => {
    setSelectedHearing(null);
  };

  const openCardModal = (type) => {
    setModalType(type);
  };

  const closeCardModal = () => {
    setModalType(null);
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
      <div className="p-6 min-h-screen flex items-center justify-center bg-[#FBFBFC]">
        <div className="text-sm font-medium text-gray-500 animate-pulse">Synchronizing dashboard intelligence...</div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-[#FBFBFC] min-h-screen space-y-6">
      {/* Top Header Section */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-xs text-gray-500 mt-0.5">At-a-glance command centre for Sarda & Associates.</p>
        </div>
        <div className="flex space-x-3">
          <button className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg shadow-2xs hover:bg-gray-50">
            📑 Generate Image
          </button>
          <button className="px-4 py-2 text-xs font-semibold text-white bg-purple-700 rounded-lg shadow-2xs hover:bg-purple-800">
            📥 Generate PDF
          </button>
        </div>
      </div>

      {error && <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm">⚠️ {error}</div>}

      {/* Grid Cards Metrics Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: "Disposed of Cases", value: stats.disposedCases, icon: "🔨", color: "text-green-600 bg-green-50", type: "disposed" },
          { label: "Pending Cases", value: stats.pendingCases, icon: "⏳", color: "text-amber-600 bg-amber-50", type: "pending" },
          { label: "Pending Dates", value: stats.pendingDates, icon: "🧳", color: "text-blue-600 bg-blue-50", type: "dates" },
          { label: "Pending Approvals", value: stats.pendingApprovals, icon: "🛡️", color: "text-orange-600 bg-orange-50", type: "approvals" },
          { label: "Notice", value: stats.notices, icon: "📄", color: "text-blue-600 bg-blue-50", type: "notices" },
          { label: "Notice Pending Approvals", value: stats.noticePendingApprovals, icon: "🛡️", color: "text-purple-600 bg-purple-50", type: "noticeApprovals" },
          { label: "Pending Tasks", value: stats.pendingTasks, icon: "🔔", color: "text-orange-600 bg-orange-50", type: "tasks" },
          { label: "Limitation Begins", value: stats.limitationBegins, icon: "⏳", color: "text-red-600 bg-red-50", type: "limitation" },
          { label: "Filed Suit/Complaint", value: stats.filedSuit, icon: "📄", color: "text-blue-600 bg-blue-50", type: "filed" },
        ].map((card, i) => (
          <div key={i} className="bg-white p-4 rounded-xl border border-gray-100 shadow-3xs flex flex-col justify-between relative min-h-[120px] hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{card.label}</span>
              <span className={`p-1.5 rounded-lg text-sm ${card.color}`}>{card.icon}</span>
            </div>
            <div className="mt-2 text-2xl font-black text-gray-900">{card.value}</div>
            <button
              onClick={() => openCardModal(card.type)}
              className="text-[11px] text-purple-600 font-medium hover:underline mt-2 text-left self-start"
            >
              More info ›
            </button>
          </div>
        ))}
      </div>

      {/* Today's Hearings Layout Wrapper */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-3xs overflow-hidden mt-6">
        <div className="p-4 border-b border-gray-100 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h3 className="text-sm font-bold text-gray-900">Today's Hearings</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">{filteredHearings.length} matter(s) listed for today</p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopyText}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 flex items-center gap-1"
            >
              📋 Copy
            </button>
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 flex items-center gap-1"
            >
              📊 Excel
            </button>
            <input
              type="text"
              placeholder="Search by case no or party name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-200 text-gray-400 font-semibold">
                <th className="p-3 w-12">#</th>
                <th className="p-3">Reg. Case No.</th>
                <th className="p-3">File No.</th>
                <th className="p-3">Parties Name</th>
                <th className="p-3">Last Summary</th>
                <th className="p-3">Court</th>
                <th className="p-3 w-24">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {filteredHearings.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-400 font-medium bg-gray-50/30">
                    No hearings scheduled for today.
                  </td>
                </tr>
              ) : (
                filteredHearings.map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-3 text-gray-400 font-medium">{idx + 1}</td>
                    <td className="p-3 font-bold text-gray-900">{row.caseNumber || "N/A"}</td>
                    <td className="p-3 text-gray-500">{row.officeFileNumber || "N/A"}</td>
                    <td className="p-3 font-medium text-gray-900">
                      {row.plaintiff} <span className="text-gray-400 font-normal">vs</span> {row.defendant}
                    </td>
                    <td className="p-3 text-gray-500 max-w-xs truncate">{row.description || "No summary entry."}</td>
                    <td className="p-3 font-semibold text-gray-800">{row.courtId || "District Court"}</td>
                    <td className="p-3 flex items-center space-x-2">
                      <button
                        onClick={() => openHearingDetails(row)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                        title="View Details"
                      >
                        👁️
                      </button>
                      <button className="p-1 text-amber-600 hover:bg-amber-50 rounded" title="Modify Row">✏️</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card Modal */}
      {modalType && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold mb-4">More Information</h2>
            <p className="text-gray-600">
              Detailed breakdown for <strong>{modalType}</strong> will be shown here.
            </p>
            <div className="mt-6 flex justify-end">
              <button
                onClick={closeCardModal}
                className="px-6 py-2 bg-gray-800 text-white rounded-xl hover:bg-gray-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hearing Details Modal */}
      {selectedHearing && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Hearing Details</h2>
                <p className="text-gray-500">{selectedHearing.caseNumber}</p>
              </div>
              <button onClick={closeHearingDetails} className="text-2xl">✕</button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500">Plaintiff</p>
                  <p className="font-medium">{selectedHearing.plaintiff}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500">Defendant</p>
                  <p className="font-medium">{selectedHearing.defendant}</p>
                </div>
              </div>

              <div>
                <p className="text-xs uppercase text-gray-500">Case Summary</p>
                <p className="mt-1 text-gray-700">{selectedHearing.description || "No summary available"}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500">Next Date</p>
                  <p>{selectedHearing.nextDate}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500">Court</p>
                  <p>{selectedHearing.courtId || "District Court"}</p>
                </div>
              </div>
            </div>

            <div className="p-6 border-t flex justify-end">
              <button
                onClick={closeHearingDetails}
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