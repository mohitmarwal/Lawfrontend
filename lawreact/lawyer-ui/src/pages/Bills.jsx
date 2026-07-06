import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";

export default function Bills() {
  const [bills, setBills] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [visibleColumns, setVisibleColumns] = useState({
    billNo: true,
    billDate: true,
    caseNumber: true,
    total: true,
    received: true,
    balance: true,
    status: true,
    action: true,
  });

  const [formData, setFormData] = useState({
    billNo: "",
    billDate: "",
    total: "",
    received: "0",
    caseDetails: { id: "" },
    status: "PENDING"
  });

  useEffect(() => {
    fetchBills();
    fetchCases();
  }, []);

  const fetchBills = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get("/api/bills");
      setBills(response.data || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load bills.");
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

  const filteredBills = bills.filter(b =>
    b.billNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.caseDetails?.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this bill?")) return;

    try {
      await axiosInstance.delete(`/api/bills/${id}`);
      setBills(prev => prev.filter(b => b.id !== id));
      alert("Bill deleted successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to delete bill.");
    }
  };

  const printBill = (bill) => {
    const balance = (bill.total || 0) - (bill.received || 0);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Bill - ${bill.billNo}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .invoice { max-width: 800px; margin: auto; border: 2px solid #333; padding: 30px; }
          .header { text-align: center; border-bottom: 3px solid #000; padding-bottom: 20px; margin-bottom: 30px; }
          .amount { font-size: 1.2em; font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
          th { background: #f4f4f4; }
          .total { font-size: 1.3em; text-align: right; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="invoice">
          <div class="header">
            <h1>ABHIPSA DIGITAL LAW</h1>
            <p>Legal Services • Advocates & Solicitors</p>
            <h2>TAX INVOICE</h2>
          </div>

          <p><strong>Bill No:</strong> ${bill.billNo}</p>
          <p><strong>Date:</strong> ${bill.billDate}</p>
          <p><strong>Case:</strong> ${bill.caseDetails?.caseNumber || bill.caseDetails?.plaintiff || 'N/A'}</p>

          <table>
            <tr><th>Description</th><th>Amount (₹)</th></tr>
            <tr><td>Professional Fees & Legal Services</td><td class="amount">${Number(bill.total || 0).toLocaleString()}</td></tr>
          </table>

          <div class="total">
            Total Amount: ₹${Number(bill.total || 0).toLocaleString()}<br>
            Received: ₹${Number(bill.received || 0).toLocaleString()}<br>
            <strong>Balance Due: ₹${balance.toLocaleString()}</strong>
          </div>

          <p style="margin-top:40px; text-align:center; font-size:0.9em;">
            Thank you for your trust. Payment due within 15 days.
          </p>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  };

  const handleSaveBill = async (e) => {
    e.preventDefault();
    if (!formData.caseDetails.id) return alert("Please select a Case");
    try {
      await axiosInstance.post("/api/bills", formData);
      alert("Bill created successfully!");
      setIsModalOpen(false);
      resetForm();
      fetchBills();
    } catch (err) {
      alert("Failed to save bill.");
    }
  };

  const resetForm = () => {
    setFormData({
      billNo: "",
      billDate: "",
      total: "",
      received: "0",
      caseDetails: { id: "" },
      status: "PENDING"
    });
  };

  const handleCopy = () => {
    const text = filteredBills.map(b =>
      `${b.billNo}\t${b.billDate}\t₹${b.total}\t₹${b.received || 0}\t₹${(b.total || 0) - (b.received || 0)}`
    ).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const handleExport = (type) => {
    const headers = ["Bill No", "Date", "Case", "Total", "Received", "Balance", "Status"];
    const rows = filteredBills.map(b => [
      b.billNo, b.billDate, b.caseDetails?.caseNumber || "-",
      b.total, b.received || 0, (b.total || 0) - (b.received || 0), b.status
    ]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Bills_Report.${type === "csv" ? "csv" : "xls"}`;
    link.click();
  };

  const handlePrintAll = () => window.print();

  return (
    <div className="p-6 bg-[#FBFBFC] min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="print:hidden">
        <h1 className="text-2xl font-black text-gray-900">Billing & Retainers</h1>
        <p className="text-sm text-gray-500">Track client invoicing schedules and pending ledger balances.</p>
      </div>

      <div className="flex justify-end print:hidden">
        <button onClick={() => setIsModalOpen(true)} className="px-5 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg">➕ New Bill</button>
      </div>

      {error && <div className="text-red-600 bg-red-50 p-3 rounded">{error}</div>}

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleCopy} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50">Copy</button>
            <button onClick={() => handleExport("xls")} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50">Excel</button>
            <button onClick={() => handleExport("csv")} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50">CSV</button>
            <button onClick={handlePrintAll} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50">Print All</button>

            <div className="relative">
              <button onClick={() => setShowColVisibility(!showColVisibility)} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 flex items-center gap-1">Column visibility ▾</button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-50 w-56 text-sm space-y-1">
                  {Object.keys(visibleColumns).map(key => (
                    <label key={key} className="flex items-center gap-2 p-1 hover:bg-gray-50 rounded cursor-pointer">
                      <input type="checkbox" checked={visibleColumns[key]} onChange={() => setVisibleColumns(p => ({...p, [key]: !p[key]}))} className="accent-purple-600" />
                      <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <input placeholder="Search bills..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded-xl focus:ring-2 focus:ring-purple-500 w-72" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b text-xs uppercase font-semibold text-gray-600">
                {visibleColumns.billNo && <th className="p-4 text-left">Bill Number</th>}
                {visibleColumns.billDate && <th className="p-4 text-left">Invoice Date</th>}
                {visibleColumns.caseNumber && <th className="p-4 text-left">Case</th>}
                {visibleColumns.total && <th className="p-4 text-left">Total</th>}
                {visibleColumns.received && <th className="p-4 text-left">Received</th>}
                {visibleColumns.balance && <th className="p-4 text-left">Balance</th>}
                {visibleColumns.status && <th className="p-4 text-left">Status</th>}
                {visibleColumns.action && <th className="p-4 text-center print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y text-gray-700">
              {loading ? (
                <tr><td colSpan="8" className="p-12 text-center text-gray-400">Loading...</td></tr>
              ) : filteredBills.length === 0 ? (
                <tr><td colSpan="8" className="p-12 text-center text-gray-400">No bills found</td></tr>
              ) : (
                filteredBills.map((bill) => {
                  const balance = (bill.total || 0) - (bill.received || 0);
                  return (
                    <tr key={bill.id} className="hover:bg-gray-50">
                      {visibleColumns.billNo && <td className="p-4 font-semibold">{bill.billNo}</td>}
                      {visibleColumns.billDate && <td className="p-4">{bill.billDate}</td>}
                      {visibleColumns.caseNumber && <td className="p-4">{bill.caseDetails?.caseNumber || "-"}</td>}
                      {visibleColumns.total && <td className="p-4 font-medium">₹{Number(bill.total || 0).toLocaleString()}</td>}
                      {visibleColumns.received && <td className="p-4">₹{Number(bill.received || 0).toLocaleString()}</td>}
                      {visibleColumns.balance && <td className="p-4 font-medium text-red-600">₹{balance.toLocaleString()}</td>}
                      {visibleColumns.status && (
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded text-xs font-bold ${bill.status === "PAID" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                            {bill.status || "PENDING"}
                          </span>
                        </td>
                      )}
                      {visibleColumns.action && (
                        <td className="p-4 text-center print:hidden space-x-2">
                          <button
                            onClick={() => printBill(bill)}
                            className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            🖨️ Print
                          </button>
                          <button
                            onClick={() => handleDelete(bill.id)}
                            className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
                          >
                            🗑️ Delete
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
      </div>

      {/* New Bill Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveBill} className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <h2 className="text-2xl font-bold text-gray-900">Create New Bill</h2>
            <div className="space-y-4">
              <select value={formData.caseDetails.id} onChange={(e) => setFormData({ ...formData, caseDetails: { id: e.target.value } })} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" required>
                <option value="">Select Case *</option>
                {cases.map(c => <option key={c.id} value={c.id}>{c.caseNumber || c.officeFileNumber} - {c.plaintiff}</option>)}
              </select>
              <input placeholder="Bill Number" value={formData.billNo} onChange={e => setFormData({...formData, billNo: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" required />
              <input type="date" value={formData.billDate} onChange={e => setFormData({...formData, billDate: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" required />
              <input type="number" placeholder="Total Amount" value={formData.total} onChange={e => setFormData({...formData, total: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" required />
              <input type="number" placeholder="Received Amount" value={formData.received} onChange={e => setFormData({...formData, received: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl" />
            </div>
            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 border border-gray-300 rounded-xl text-gray-700">Cancel</button>
              <button type="submit" className="flex-1 py-3 bg-purple-700 text-white rounded-xl">Save Bill</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}