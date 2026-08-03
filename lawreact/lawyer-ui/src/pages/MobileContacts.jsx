import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import { printTable } from "../utils/printTable";
import { useAdminAccess } from "../hooks/useAdminAccess";

// Large enough to pull the entire dataset in one request (backend's Pageable
// max page size) so search and print/PDF work across every page.
const FETCH_ALL_SIZE = 2000;

export default function MobileContacts() {
  const { checking, allowed } = useAdminAccess();
  if (checking) {
    return <div className="p-6 text-sm text-gray-400 dark:text-gray-400 animate-pulse">Checking access…</div>;
  }
  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  const [contacts, setContacts] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const [visibleColumns, setVisibleColumns] = useState({
    name: true,
    role: true,
    mobile: true,
    caseNumber: true,
    action: true,
  });

  const [formData, setFormData] = useState({
    name: "",
    role: "",
    mobile: "",
    caseDetails: { id: "" }
  });

  useEffect(() => {
    fetchContacts();
    fetchCases();
  }, []);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      // Fetch every contact (not just one page) so search and print/PDF
      // operate across the full result set; pagination below is client-side.
      const response = await axiosInstance.get("/api/mobile-contacts/paged", { params: { page: 0, size: FETCH_ALL_SIZE } });
      setContacts(response.data?.content || []);
      setPage(0);
    } catch (err) {
      console.error(err);
      setError("Unable to load contacts.");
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

  const filteredContacts = contacts.filter(c =>
    c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.role?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.mobile?.includes(searchTerm)
  );
  const totalElements = filteredContacts.length;
  const totalPages = Math.max(1, Math.ceil(filteredContacts.length / pageSize));
  const displayContacts = filteredContacts.slice(page * pageSize, page * pageSize + pageSize);

  const handleSaveContact = async (e) => {
    e.preventDefault();
    if (!formData.caseDetails.id) {
      return alert("Please select a Case");
    }
    try {
      await axiosInstance.post("/api/mobile-contacts", formData);
      alert("Contact saved successfully!");
      setIsModalOpen(false);
      resetForm();
      fetchContacts();
    } catch (err) {
      console.error(err);
      alert("Failed to save contact.");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      role: "",
      mobile: "",
      caseDetails: { id: "" }
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this contact?")) return;
    try {
      await axiosInstance.delete(`/api/mobile-contacts/${id}`);
      setContacts(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      alert("Failed to delete contact.");
    }
  };

  const handleCopy = () => {
    const text = filteredContacts.map(c => `${c.name}\t${c.role}\t${c.mobile}`).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const handleExport = (type) => {
    const headers = ["Name", "Role", "Mobile", "Case"];
    const rows = filteredContacts.map(c => [c.name, c.role, c.mobile, c.caseDetails?.caseNumber || "-"]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Mobile_Contacts.${type === "csv" ? "csv" : "xls"}`;
    link.click();
  };

  const handlePrint = () => {
    const headers = ["Name", "Role", "Mobile", "Case"];
    const rows = filteredContacts.map(c => [c.name, c.role, c.mobile, c.caseDetails?.caseNumber || "-"]);
    printTable({
      title: "Ecosystem Phonebook",
      subtitle: `${filteredContacts.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
      headers,
      rows,
    });
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="print:hidden">
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Ecosystem Phonebook</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Unified contact registry for quick communications mapping.</p>
      </div>

      <div className="flex justify-end print:hidden">
        <button onClick={() => setIsModalOpen(true)} className="px-5 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg">➕ New Contact</button>
      </div>

      {error && <div className="text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/40 p-3 rounded">{error}</div>}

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
            placeholder="Search contacts..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700 text-xs uppercase font-semibold text-gray-600 dark:text-gray-300">
                {visibleColumns.name && <th className="p-4 text-left">Name</th>}
                {visibleColumns.role && <th className="p-4 text-left">Ecosystem Role</th>}
                {visibleColumns.mobile && <th className="p-4 text-left">Mobile</th>}
                {visibleColumns.caseNumber && <th className="p-4 text-left">Case</th>}
                {visibleColumns.action && <th className="p-4 text-center print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700 text-gray-700 dark:text-gray-300">
              {loading ? (
                <tr><td colSpan="5" className="p-12 text-center text-gray-400 dark:text-gray-400">Loading contacts...</td></tr>
              ) : displayContacts.length === 0 ? (
                <tr><td colSpan="5" className="p-12 text-center text-gray-400 dark:text-gray-400">No contacts found</td></tr>
              ) : (
                displayContacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    {visibleColumns.name && <td className="p-4 font-medium">{contact.name}</td>}
                    {visibleColumns.role && <td className="p-4">{contact.role}</td>}
                    {visibleColumns.mobile && <td className="p-4 font-mono">{contact.mobile}</td>}
                    {visibleColumns.caseNumber && <td className="p-4">{contact.caseDetails?.caseNumber || "-"}</td>}
                    {visibleColumns.action && (
                      <td className="p-4 text-center print:hidden">
                        <button onClick={() => handleDelete(contact.id)} className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300">🗑️</button>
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

      {/* New Contact Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveContact} className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">New Contact</h2>

            <div className="space-y-4">
              <select
                value={formData.caseDetails.id}
                onChange={(e) => setFormData({ ...formData, caseDetails: { id: e.target.value } })}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500"
                required
              >
                <option value="">Select Case *</option>
                {cases.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.caseNumber || c.officeFileNumber} - {c.plaintiff}
                  </option>
                ))}
              </select>

              <input placeholder="Full Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500" required />
              <input placeholder="Role (e.g. Client Liaison)" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500" required />
              <input placeholder="Mobile Number" value={formData.mobile} onChange={e => setFormData({...formData, mobile: e.target.value})} className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500" required />
            </div>

            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300">Cancel</button>
              <button type="submit" className="flex-1 py-3 bg-purple-700 text-white rounded-xl hover:bg-purple-800">Save Contact</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}