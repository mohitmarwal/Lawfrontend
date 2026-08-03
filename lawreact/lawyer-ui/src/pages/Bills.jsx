import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import { printTable } from "../utils/printTable";
import { useAdminAccess } from "../hooks/useAdminAccess";
import { useTenantBranding } from "../hooks/useTenantBranding";

// Large enough to pull the entire dataset in one request (backend's Pageable
// max page size) so search and print/PDF work across every page.
const FETCH_ALL_SIZE = 2000;

export default function Bills() {
  const { checking, allowed } = useAdminAccess();
  const { firmName, logoUrl } = useTenantBranding();
  if (checking) {
    return <div className="p-6 text-sm text-gray-400 animate-pulse dark:text-gray-400">Checking access…</div>;
  }
  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  const [lineItems, setLineItems] = useState([]);
  const [lineDraft, setLineDraft] = useState({ purpose: "", billType: "LUMPSUM", hours: "", rate: "", amount: "" });
  const [bills, setBills] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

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
      // Fetch every bill (not just one page) so search and print/PDF operate
      // across the full result set; pagination below is client-side.
      const response = await axiosInstance.get("/api/bills/paged", { params: { page: 0, size: FETCH_ALL_SIZE } });
      setBills(response.data?.content || []);
      setPage(0);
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
  const totalElements = filteredBills.length;
  const totalPages = Math.max(1, Math.ceil(filteredBills.length / pageSize));
  const displayBills = filteredBills.slice(page * pageSize, page * pageSize + pageSize);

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
            ${logoUrl ? `<img src="${logoUrl}" alt="${firmName}" style="max-height:60px;margin-bottom:10px;" />` : ''}
            <h1>${firmName.toUpperCase()}</h1>
            <p>Legal Services • Advocates & Solicitors</p>
            <h2>TAX INVOICE</h2>
          </div>

          <p><strong>Bill No:</strong> ${bill.billNo}</p>
          <p><strong>Date:</strong> ${bill.billDate}</p>
          <p><strong>Case:</strong> ${bill.caseDetails?.caseNumber || bill.caseDetails?.plaintiff || 'Consulting'}</p>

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
    try {
      // Empty selection means "Consulting" (general advisory work, not tied
      // to a litigation case) - send null rather than a stub with a blank
      // id, which would fail as an invalid foreign key reference.
      const payload = {
        ...formData,
        caseDetails: formData.caseDetails.id ? { id: formData.caseDetails.id } : null,
      };
      const response = await axiosInstance.post("/api/bills", payload);
      const billId = response.data?.id;

      for (const item of lineItems) {
        await axiosInstance.post(`/api/bills/${billId}/line-items`, {
          purpose: item.purpose,
          billType: item.billType,
          hours: item.billType === "HOURLY" ? Number(item.hours) : null,
          rate: item.billType === "HOURLY" ? Number(item.rate) : null,
          amount: item.billType === "LUMPSUM" ? Number(item.amount) : null,
        });
      }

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
      billDate: "",
      total: "",
      received: "0",
      caseDetails: { id: "" },
      status: "PENDING"
    });
    setLineItems([]);
    setLineDraft({ purpose: "", billType: "LUMPSUM", hours: "", rate: "", amount: "" });
  };

  // Once line items exist, the Total is derived from their sum (matching
  // BillService.calculateTotal(), which does the same server-side) rather
  // than being independently editable - otherwise adding/removing a line
  // item has no visible effect on the bill, which is the whole point of
  // using line items in the first place.
  const syncTotalFromLineItems = (items) => {
    if (items.length === 0) return;
    const sum = items.reduce((total, item) => total + item.computedAmount, 0);
    setFormData((prev) => ({ ...prev, total: String(sum) }));
  };

  const addLineItem = () => {
    if (!lineDraft.purpose) return;
    const computedAmount = lineDraft.billType === "HOURLY"
      ? (Number(lineDraft.hours) || 0) * (Number(lineDraft.rate) || 0)
      : Number(lineDraft.amount) || 0;
    const updated = [...lineItems, { ...lineDraft, computedAmount }];
    setLineItems(updated);
    syncTotalFromLineItems(updated);
    setLineDraft({ purpose: "", billType: "LUMPSUM", hours: "", rate: "", amount: "" });
  };

  const removeLineItem = (idx) => {
    const updated = lineItems.filter((_, i) => i !== idx);
    setLineItems(updated);
    if (updated.length > 0) syncTotalFromLineItems(updated);
  };

  const lineItemsTotal = lineItems.reduce((sum, item) => sum + item.computedAmount, 0);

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
      b.billNo, b.billDate, b.caseDetails?.caseNumber || "Consulting",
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

  const handlePrintAll = () => {
    const headers = ["Bill No", "Date", "Case", "Total", "Received", "Balance", "Status"];
    const rows = filteredBills.map(b => [
      b.billNo, b.billDate, b.caseDetails?.caseNumber || "Consulting",
      `₹${Number(b.total || 0).toLocaleString()}`, `₹${Number(b.received || 0).toLocaleString()}`,
      `₹${((b.total || 0) - (b.received || 0)).toLocaleString()}`, b.status,
    ]);
    printTable({
      title: "Billing & Retainers",
      subtitle: `${filteredBills.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
      headers,
      rows,
    });
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="print:hidden">
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Billing & Retainers</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Track client invoicing schedules and pending ledger balances.</p>
      </div>

      <div className="flex justify-end print:hidden">
        <button onClick={() => setIsModalOpen(true)} className="px-5 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg">➕ New Bill</button>
      </div>

      {error && <div className="text-red-600 bg-red-50 p-3 rounded dark:bg-red-900/40 dark:text-red-300">{error}</div>}

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 print:hidden dark:border-gray-700">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleCopy} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Copy</button>
            <button onClick={() => handleExport("xls")} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Excel</button>
            <button onClick={() => handleExport("csv")} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">CSV</button>
            <button onClick={handlePrintAll} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Print All</button>

            <div className="relative">
              <button onClick={() => setShowColVisibility(!showColVisibility)} className="px-4 py-1.5 text-xs border rounded hover:bg-gray-50 flex items-center gap-1 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Column visibility ▾</button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-50 w-56 text-sm space-y-1 dark:bg-gray-800 dark:border-gray-700">
                  {Object.keys(visibleColumns).map(key => (
                    <label key={key} className="flex items-center gap-2 p-1 hover:bg-gray-50 rounded cursor-pointer dark:hover:bg-gray-700 dark:text-gray-300">
                      <input type="checkbox" checked={visibleColumns[key]} onChange={() => setVisibleColumns(p => ({...p, [key]: !p[key]}))} className="accent-purple-600" />
                      <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <input placeholder="Search bills..." value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }} className="px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded-xl focus:ring-2 focus:ring-purple-500 w-72 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b text-xs uppercase font-semibold text-gray-600 dark:bg-gray-700/50 dark:border-gray-700 dark:text-gray-300">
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
            <tbody className="divide-y text-gray-700 dark:text-gray-300">
              {loading ? (
                <tr><td colSpan="8" className="p-12 text-center text-gray-400">Loading...</td></tr>
              ) : displayBills.length === 0 ? (
                <tr><td colSpan="8" className="p-12 text-center text-gray-400">No bills found</td></tr>
              ) : (
                displayBills.map((bill) => {
                  const balance = (bill.total || 0) - (bill.received || 0);
                  return (
                    <tr key={bill.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      {visibleColumns.billNo && <td className="p-4 font-semibold">{bill.billNo}</td>}
                      {visibleColumns.billDate && <td className="p-4">{bill.billDate}</td>}
                      {visibleColumns.caseNumber && <td className="p-4">{bill.caseDetails?.caseNumber || "Consulting"}</td>}
                      {visibleColumns.total && <td className="p-4 font-medium">₹{Number(bill.total || 0).toLocaleString()}</td>}
                      {visibleColumns.received && <td className="p-4">₹{Number(bill.received || 0).toLocaleString()}</td>}
                      {visibleColumns.balance && <td className="p-4 font-medium text-red-600 dark:text-red-400">₹{balance.toLocaleString()}</td>}
                      {visibleColumns.status && (
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded text-xs font-bold ${bill.status === "PAID" ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300"}`}>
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

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(0); }}
        />
      </div>

      {/* New Bill Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveBill} className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Create New Bill</h2>
            <div className="space-y-4">
              <select value={formData.caseDetails.id} onChange={(e) => setFormData({ ...formData, caseDetails: { id: e.target.value } })} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100">
                <option value="">Consulting (no specific case)</option>
                {cases.map(c => <option key={c.id} value={c.id}>{c.caseNumber || c.officeFileNumber} - {c.plaintiff}</option>)}
              </select>
              <input type="date" value={formData.billDate} onChange={e => setFormData({...formData, billDate: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" required />
            </div>

            {/* Line items (optional) */}
            <div className="border-t border-gray-100 pt-4 space-y-3 dark:border-gray-700">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider dark:text-gray-400">Line items <span className="font-normal normal-case text-gray-400">(optional — adds to the total below)</span></h3>

              {lineItems.length > 0 && (
                <div className="space-y-1.5">
                  {lineItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 dark:bg-gray-700/50 dark:border-gray-700">
                      <span className="flex-1 truncate">{item.purpose}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.billType === "HOURLY" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" : "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"}`}>
                        {item.billType === "HOURLY" ? "Hourly" : "Lumpsum"}
                      </span>
                      <span className="font-semibold w-20 text-right">₹{item.computedAmount.toLocaleString()}</span>
                      <button type="button" onClick={() => removeLineItem(idx)} className="text-gray-400 hover:text-red-600">🗑️</button>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-1 text-sm font-bold text-purple-700 dark:text-purple-400">
                    <span>Line items total</span><span>₹{lineItemsTotal.toLocaleString()}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Purpose (e.g. Appearance fees)" value={lineDraft.purpose} onChange={(e) => setLineDraft({ ...lineDraft, purpose: e.target.value })} className="col-span-2 p-2 text-sm border border-gray-300 bg-white text-gray-900 rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
                <select value={lineDraft.billType} onChange={(e) => setLineDraft({ ...lineDraft, billType: e.target.value })} className="p-2 text-sm border border-gray-300 bg-white text-gray-900 rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100">
                  <option value="LUMPSUM">Lumpsum</option>
                  <option value="HOURLY">Hourly</option>
                </select>
                {lineDraft.billType === "HOURLY" ? (
                  <div className="flex gap-2">
                    <input type="number" placeholder="Hours" value={lineDraft.hours} onChange={(e) => setLineDraft({ ...lineDraft, hours: e.target.value })} className="w-1/2 p-2 text-sm border border-gray-300 bg-white text-gray-900 rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
                    <input type="number" placeholder="Rate/hr" value={lineDraft.rate} onChange={(e) => setLineDraft({ ...lineDraft, rate: e.target.value })} className="w-1/2 p-2 text-sm border border-gray-300 bg-white text-gray-900 rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
                  </div>
                ) : (
                  <input type="number" placeholder="Amount" value={lineDraft.amount} onChange={(e) => setLineDraft({ ...lineDraft, amount: e.target.value })} className="p-2 text-sm border border-gray-300 bg-white text-gray-900 rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
                )}
              </div>
              <button type="button" onClick={addLineItem} className="px-3 py-1.5 text-xs font-semibold text-purple-700 border border-purple-200 bg-purple-50 rounded-lg hover:bg-purple-100 dark:text-purple-300 dark:border-purple-800 dark:bg-purple-900/40 dark:hover:bg-purple-900/60">+ Add line item</button>
            </div>

            <div className="border-t border-gray-100 pt-4 space-y-4 dark:border-gray-700">
              <div>
                <input
                  type="number"
                  placeholder="Total Amount"
                  value={formData.total}
                  disabled={lineItems.length > 0}
                  onChange={e => setFormData({...formData, total: e.target.value})}
                  className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
                  required
                />
                {lineItems.length > 0 && (
                  <p className="text-xs text-gray-400 mt-1">Derived from line items total — remove all line items to enter a flat amount instead.</p>
                )}
              </div>
              <input type="number" placeholder="Received Amount" value={formData.received} onChange={e => setFormData({...formData, received: e.target.value})} className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => { setIsModalOpen(false); resetForm(); }} className="flex-1 py-3 border border-gray-300 rounded-xl text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</button>
              <button type="submit" className="flex-1 py-3 bg-purple-700 text-white rounded-xl">Save Bill</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}