import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";

export default function Notices() {
  const [notices, setNotices] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [visibleColumns, setVisibleColumns] = useState({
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
    caseDetails: { id: "" }
  });

  useEffect(() => {
    fetchNotices();
    fetchCases();
  }, [filterStatus]);

  const fetchNotices = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get("/api/notices");
      setNotices(response.data || []);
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


  const handleSaveNotice = async (e) => {
    e.preventDefault();
    if (!formData.caseDetails.id) return alert("Please select a Case");
    try {
      await axiosInstance.post("/api/notices", formData);
      alert("Notice saved successfully!");
      setIsModalOpen(false);
      resetForm();
      fetchNotices();
    } catch (err) {
      alert("Failed to save notice.");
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
      caseDetails: { id: "" }
    });
  };

  const handleCopy = () => {
    const text = filteredNotices.map(n => `${n.officeFileNo}\t${n.referenceNo}\t${n.deliveryStatus}`).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied!");
  };

  const handleExport = (type) => {
    const headers = ["Office File No","Reference No","Plaintiff","Defendant","Notice Date","Dispatch Date","Courier","Tracking","Delivery","Suit Status"];
    const rows = filteredNotices.map(n => [
      n.officeFileNo, n.referenceNo, n.caseDetails?.plaintiff, n.caseDetails?.defendant,
      n.noticeDate, n.dispatchDate, n.courierName, n.trackingNumber, n.deliveryStatus, n.suitStatus
    ]);
    const csv = [headers.join(","), ...rows.map(r => r.map(field => `"${field || ''}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Notices_${filterStatus}.csv`;
    link.click();
  };

  const handlePrint = () => window.print();

  return (
    <div className="p-6 bg-[#FBFBFC] min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="print:hidden">
        <h1 className="text-2xl font-black text-gray-900">All Followups List</h1>
        <p className="text-sm text-gray-500">Pre-suit notices dispatched by the office</p>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        <button onClick={() => setFilterStatus("ALL")} className={`px-5 py-2 text-xs font-bold rounded-lg ${filterStatus === "ALL" ? "bg-purple-700 text-white" : "bg-white border"}`}>All</button>
        <button onClick={() => setFilterStatus("DELIVERED")} className={`px-5 py-2 text-xs font-bold rounded-lg ${filterStatus === "DELIVERED" ? "bg-green-600 text-white" : "bg-white border"}`}>Delivered</button>
        <button onClick={() => setFilterStatus("UNDELIVERED")} className={`px-5 py-2 text-xs font-bold rounded-lg ${filterStatus === "UNDELIVERED" ? "bg-red-600 text-white" : "bg-white border"}`}>Undelivered / In Transit</button>
        <button onClick={() => setIsModalOpen(true)} className="ml-auto px-5 py-2 text-xs font-bold bg-purple-700 text-white rounded-lg">➕ New Notice</button>
      </div>

      {error && <div className="text-red-600 bg-red-50 p-3 rounded">{error}</div>}

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex gap-2">
            <button onClick={handleCopy} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50">Copy</button>
            <button onClick={() => handleExport("csv")} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50">CSV</button>
            <button onClick={() => handleExport("xls")} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50">Excel</button>
            <button onClick={handlePrint} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50">Print / PDF</button>

            <div className="relative">
              <button onClick={() => setShowColVisibility(!showColVisibility)} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 flex items-center gap-1">Column visibility ▾</button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-3 z-50 w-56 text-sm">
                  {Object.keys(visibleColumns).map(key => (
                    <label key={key} className="flex items-center gap-2 py-1 px-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input type="checkbox" checked={visibleColumns[key]} onChange={() => setVisibleColumns(prev => ({...prev, [key]: !prev[key]}))} className="accent-purple-600" />
                      <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <input
            placeholder="Search notices..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-80 px-4 py-2.5 border border-gray-300 bg-white text-gray-900 rounded-xl focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b text-xs uppercase font-semibold text-gray-600">
                {visibleColumns.officeFileNo && <th className="p-4 text-left">Office File No</th>}
                {visibleColumns.referenceNo && <th className="p-4 text-left">Reference No</th>}
                {visibleColumns.plaintiff && <th className="p-4 text-left">Plaintiff</th>}
                {visibleColumns.defendant && <th className="p-4 text-left">Defendant</th>}
                {visibleColumns.noticeDate && <th className="p-4 text-left">Notice Date</th>}
                {visibleColumns.dispatchDate && <th className="p-4 text-left">Dispatch Date</th>}
                {visibleColumns.courier && <th className="p-4 text-left">Courier</th>}
                {visibleColumns.tracking && <th className="p-4 text-left">Tracking</th>}
                {visibleColumns.delivery && <th className="p-4 text-left">Delivery</th>}
                {visibleColumns.suitStatus && <th className="p-4 text-left">Suit Status</th>}
              </tr>
            </thead>
            <tbody className="divide-y text-gray-700">
              {loading ? (
                <tr><td colSpan={10} className="p-12 text-center">Loading...</td></tr>
              ) : filteredNotices.length === 0 ? (
                <tr><td colSpan={10} className="p-12 text-center text-gray-400">No records found for this filter</td></tr>
              ) : (
                filteredNotices.map((n) => (
                  <tr key={n.id} className="hover:bg-gray-50">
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
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${n.deliveryStatus === "DELIVERED" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                          {n.deliveryStatus || "PENDING"}
                        </span>
                      </td>
                    )}
                    {visibleColumns.suitStatus && <td className="p-4">{n.suitStatus || "Not Filed"}</td>}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal with Courier + Tracking */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveNotice} className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5">
            <h2 className="text-2xl font-bold text-gray-900">New Notice</h2>

            <div className="space-y-4">
              <select value={formData.caseDetails.id} onChange={e => setFormData({...formData, caseDetails: {id: e.target.value}})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" required>
                <option value="">Select Case</option>
                {cases.map(c => <option key={c.id} value={c.id}>{c.caseNumber} - {c.plaintiff}</option>)}
              </select>

              <input value={formData.officeFileNo} onChange={e => setFormData({...formData, officeFileNo: e.target.value})} placeholder="Office File No *" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" required />
              <input value={formData.referenceNo} onChange={e => setFormData({...formData, referenceNo: e.target.value})} placeholder="Reference No *" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" required />

              <div className="grid grid-cols-2 gap-4">
                <input type="date" value={formData.noticeDate} onChange={e => setFormData({...formData, noticeDate: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" required />
                <input type="date" value={formData.dispatchDate} onChange={e => setFormData({...formData, dispatchDate: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" />
              </div>

              <input value={formData.courierName} onChange={e => setFormData({...formData, courierName: e.target.value})} placeholder="Courier Name" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" />
              <input value={formData.trackingNumber} onChange={e => setFormData({...formData, trackingNumber: e.target.value})} placeholder="Tracking Number" className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" />

              <select value={formData.deliveryStatus} onChange={e => setFormData({...formData, deliveryStatus: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl">
                <option value="PENDING">Pending</option>
                <option value="IN_TRANSIT">In Transit</option>
                <option value="DELIVERED">Delivered</option>
                <option value="FAILED">Failed</option>
                <option value="UNDELIVERED">Undelivered</option>
              </select>

              <select value={formData.suitStatus} onChange={e => setFormData({...formData, suitStatus: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl">
                <option value="Not Filed">Not Filed</option>
                <option value="Filed">Filed</option>
                <option value="In Progress">In Progress</option>
              </select>
            </div>

            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 border rounded-xl text-gray-700">Cancel</button>
              <button type="submit" className="flex-1 py-3 bg-purple-700 text-white rounded-xl">Save Notice</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}