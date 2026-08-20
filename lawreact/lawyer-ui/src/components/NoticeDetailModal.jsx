import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import { printSections } from "../utils/printTable";

const formatBytes = (bytes) => {
  if (!bytes) return "";
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(0)} KB` : `${(kb / 1024).toFixed(1)} MB`;
};

// initialMode: "view" (default) | "edit" | "upload" - lets callers (e.g. the
// Follow-up List's View/Edit/Upload action buttons) open straight into the
// relevant mode instead of always landing on the read-only view first.
export default function NoticeDetailModal({ notice, onClose, onUpdated, initialMode = "view" }) {
  const [whatsapp, setWhatsapp] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [downloadingDoc, setDownloadingDoc] = useState(false);
  const [downloadingReceipt, setDownloadingReceipt] = useState(false);
  const [marking, setMarking] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const uploadInputRef = React.useRef(null);

  useEffect(() => {
    if (!notice?.caseDetails?.id) return;
    axiosInstance
      .get(`/api/notifications/case/${notice.caseDetails.id}`)
      .then((res) => {
        const messages = (res.data || []).filter((n) => n.channel === "whatsapp");
        messages.sort((a, b) => new Date(b.sentAt || 0) - new Date(a.sentAt || 0));
        setWhatsapp(messages[0] || null);
      })
      .catch(() => setWhatsapp(null));
  }, [notice?.id, notice?.caseDetails?.id]);

  if (!notice) return null;

  const isApproved = notice.approved;
  const isDelivered = (notice.deliveryStatus || "").toUpperCase() === "DELIVERED";
  const suitFiled = !!notice.suitStatus && notice.suitStatus !== "Not Filed";

  const handleMarkDelivered = async () => {
    setMarking(true);
    try {
      const res = await axiosInstance.post(`/api/notices/${notice.id}/deliver`);
      onUpdated(res.data);
    } catch (err) {
      alert("Failed to mark as delivered.");
    } finally {
      setMarking(false);
    }
  };

  const uploadFile = async (endpoint, file, setUploading) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await axiosInstance.post(`/api/notices/${notice.id}/${endpoint}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onUpdated(res.data);
    } catch (err) {
      alert("Failed to upload file.");
    } finally {
      setUploading(false);
    }
  };

  const handleUploadDocument = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) uploadFile("document", file, setUploadingDoc);
  };

  const handleUploadReceipt = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) uploadFile("receipt", file, setUploadingReceipt);
  };

  // Plain <a href> navigation doesn't carry the Authorization header, so
  // fetch the file through axios (which does) and save the resulting blob.
  const downloadFile = async (endpoint, filename, setDownloading) => {
    setDownloading(true);
    try {
      const res = await axiosInstance.get(`/api/notices/${notice.id}/${endpoint}`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename || "download";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Failed to download file.");
    } finally {
      setDownloading(false);
    }
  };

  const toggleSuitFiled = async () => {
    try {
      const payload = { ...notice, suitStatus: suitFiled ? "Not Filed" : "Filed" };
      const res = await axiosInstance.put(`/api/notices/${notice.id}`, payload);
      onUpdated(res.data);
    } catch (err) {
      alert("Failed to update suit status.");
    }
  };

  const openEdit = () => {
    setEditForm({
      officeFileNo: notice.officeFileNo || "",
      referenceNo: notice.referenceNo || "",
      noticeDate: notice.noticeDate || "",
      dispatchDate: notice.dispatchDate || "",
      courierName: notice.courierName || "",
      trackingNumber: notice.trackingNumber || "",
      deliveryStatus: notice.deliveryStatus || "PENDING",
      suitStatus: notice.suitStatus || "Not Filed",
      clientSide: notice.clientSide || "Plaintiff",
      description: notice.description || "",
      summary: notice.summary || "",
      yourClient: notice.yourClient || "",
      others: notice.others || "",
      contactName: notice.contactName || "",
      whatsappNumber: notice.whatsappNumber || "",
      email: notice.email || "",
    });
    setIsEditMode(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    if (initialMode === "edit") {
      openEdit();
    } else if (initialMode === "upload") {
      uploadInputRef.current?.click();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode]);

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      const payload = { ...notice, ...editForm };
      const res = await axiosInstance.put(`/api/notices/${notice.id}`, payload);
      onUpdated(res.data);
      setIsEditMode(false);
    } catch (err) {
      alert("Failed to update notice.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    printSections({
      title: `Notice ${notice.referenceNo || notice.officeFileNo || ""}`,
      subtitle: `${notice.caseDetails?.plaintiff || ""} vs ${notice.caseDetails?.defendant || ""}`,
      sections: [
        { fields: [
          { label: "From (Plaintiff / Appellant / Petitioner / Applicant / Complainant)", value: notice.caseDetails?.plaintiff },
          { label: "To (Defendant / Respondent / Non-Applicant / Accused)", value: notice.caseDetails?.defendant },
          { label: "Client Side", value: notice.clientSide },
        ] },
        { fields: [
          { label: "Your Client", value: notice.yourClient },
          { label: "Others", value: notice.others },
        ] },
        { fields: [
          { label: "Courier", value: notice.courierName },
          { label: "Tracking No.", value: notice.trackingNumber },
          { label: "Delivery", value: notice.deliveryStatus },
        ] },
        { type: "text", label: "Subject", value: notice.description || "No description available" },
        { fields: [
          { label: "Notice Date", value: notice.noticeDate },
          { label: "Approved On", value: notice.approvedOn },
          { label: "Dispatched On", value: notice.dispatchDate },
          { label: "Delivered On", value: notice.deliveredOn },
        ] },
        { fields: [
          { label: "Limitation Period", value: notice.limitationBegins },
          { label: "Suit Filed", value: suitFiled ? "Yes" : "No" },
        ] },
      ],
    });
  };

  // Oldest-first internally, then reversed so the most recent stage shows on top (matches the mock).
  const timeline = [
    {
      key: "created",
      label: "Notice created",
      date: notice.noticeDate,
      meta: notice.createdBy ? `Created by ${notice.createdBy.name || ""} ${notice.createdBy.surname || ""}`.trim() : null,
      done: true,
    },
    {
      key: "approved",
      label: "Approved for dispatch",
      date: notice.approvedOn,
      meta: notice.approvedBy ? `Approved by ${notice.approvedBy.name || ""} ${notice.approvedBy.surname || ""}`.trim() : null,
      done: isApproved,
    },
    {
      key: "dispatched",
      label: notice.courierName ? `Dispatched via ${notice.courierName}` : "Dispatched",
      date: notice.dispatchDate,
      meta: notice.trackingNumber ? `Tracking: ${notice.trackingNumber}` : null,
      done: !!notice.dispatchDate,
    },
    {
      key: "delivered",
      label: isDelivered ? "Delivered" : "Awaiting delivery confirmation",
      date: notice.deliveredOn,
      meta: null,
      done: isDelivered,
    },
  ].reverse();

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-auto shadow-2xl">
        <div className="p-6 border-b dark:border-gray-700 flex items-center justify-between gap-4 bg-gray-50 dark:bg-gray-700/50 rounded-t-2xl flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              {notice.referenceNo || notice.officeFileNo} — {notice.caseDetails?.plaintiff} v. {notice.caseDetails?.defendant}
            </h2>
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isApproved ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"}`}>
              {isApproved ? "Approved" : "Pending Approval"}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!isEditMode && (
              <button onClick={openEdit} className="px-4 py-2 text-xs font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Edit</button>
            )}
            <label className="px-4 py-2 text-xs font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
              {uploadingDoc ? "Uploading..." : "Upload doc"}
              <input ref={uploadInputRef} type="file" className="hidden" onChange={handleUploadDocument} disabled={uploadingDoc} />
            </label>
            <button onClick={handlePrint} className="px-4 py-2 text-xs font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Print</button>
            {!isDelivered && (
              <button onClick={handleMarkDelivered} disabled={marking} className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg disabled:bg-purple-400">
                {marking ? "Marking..." : "Mark delivered"}
              </button>
            )}
            <button onClick={onClose} className="text-3xl text-gray-400 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 leading-none ml-1">✕</button>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {isEditMode ? (
              <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Edit Notice</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Office File No</label>
                    <input name="officeFileNo" value={editForm.officeFileNo} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Reference No</label>
                    <input name="referenceNo" value={editForm.referenceNo} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Notice Date</label>
                    <input type="date" name="noticeDate" value={editForm.noticeDate} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Dispatch Date</label>
                    <input type="date" name="dispatchDate" value={editForm.dispatchDate} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Courier</label>
                    <input name="courierName" value={editForm.courierName} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Tracking No.</label>
                    <input name="trackingNumber" value={editForm.trackingNumber} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Delivery Status</label>
                    <select name="deliveryStatus" value={editForm.deliveryStatus} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500">
                      <option value="PENDING">Pending</option>
                      <option value="IN_TRANSIT">In Transit</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="UNDELIVERED">Undelivered</option>
                      <option value="FAILED">Failed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Suit Status</label>
                    <select name="suitStatus" value={editForm.suitStatus} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500">
                      <option value="Not Filed">Not Filed</option>
                      <option value="Filed">Filed</option>
                      <option value="In Progress">In Progress</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Client Side</label>
                    <select name="clientSide" value={editForm.clientSide} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500">
                      <option value="Plaintiff">Plaintiff / Appellant / Petitioner / Applicant / Complainant</option>
                      <option value="Defendant">Defendant / Respondent / Non-Applicant / Accused</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Your Client</label>
                    <input name="yourClient" value={editForm.yourClient} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Others</label>
                    <input name="others" value={editForm.others} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Name</label>
                    <input name="contactName" value={editForm.contactName} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">WhatsApp Number</label>
                    <input name="whatsappNumber" value={editForm.whatsappNumber} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Email ID</label>
                    <input type="email" name="email" value={editForm.email} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Subject / Description</label>
                  <textarea name="description" value={editForm.description} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 h-24" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Summary</label>
                  <textarea name="summary" value={editForm.summary} onChange={handleEditChange} className="w-full p-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-purple-500 h-16" />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={() => setIsEditMode(false)} className="px-4 py-2 text-xs font-bold text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                  <button onClick={handleSaveEdit} disabled={saving} className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg disabled:bg-purple-400">
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            ) : (
            <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-5">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-400">{notice.caseDetails?.caseNumber}</p>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-0.5">Legal Notice</h3>
              <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">Ref: {notice.referenceNo} · Issued {notice.noticeDate}</p>

              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">From (Plaintiff / Appellant / Petitioner / Applicant / Complainant)</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{notice.caseDetails?.plaintiff || "-"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">To (Defendant / Respondent / Non-Applicant / Accused)</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{notice.caseDetails?.defendant || "-"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Client Side</p>
                  {notice.clientSide ? (
                    <span className="inline-block mt-0.5 px-2 py-0.5 text-xs font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 rounded">{notice.clientSide}</span>
                  ) : <p className="text-gray-400 dark:text-gray-400">-</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Your Client</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{notice.yourClient || "-"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Others</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{notice.others || "-"}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Name</p>
                  <p className="font-medium text-gray-800 dark:text-gray-100">{notice.contactName || "-"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">WhatsApp Number</p>
                  <p className="font-medium text-gray-800 dark:text-gray-100">{notice.whatsappNumber || "-"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Email ID</p>
                  <p className="font-medium text-gray-800 dark:text-gray-100">{notice.email || "-"}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Courier</p>
                  <p className="font-medium text-gray-800 dark:text-gray-100">{notice.courierName || "-"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Tracking No.</p>
                  <p className="font-medium text-gray-800 dark:text-gray-100 font-mono text-sm">{notice.trackingNumber || "-"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Delivery</p>
                  <span className={`inline-block px-2 py-0.5 text-xs font-bold rounded ${isDelivered ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"}`}>
                    {notice.deliveryStatus || "PENDING"}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Subject</p>
                <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{notice.description || "No description available"}</p>
              </div>

              {notice.summary && (
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                  <p className="text-[10px] uppercase text-gray-400 dark:text-gray-400 font-bold">Summary</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{notice.summary}</p>
                </div>
              )}
            </div>
            )}

            <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-5">
              <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 mb-4">Dispatch timeline</h3>
              <div className="space-y-4">
                {timeline.map((stage) => (
                  <div key={stage.key} className="flex gap-3">
                    <div className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${stage.done ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-600"}`} />
                    <div>
                      <p className={`text-sm font-semibold ${stage.done ? "text-gray-900 dark:text-gray-100" : "text-gray-400 dark:text-gray-400"}`}>{stage.label}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-400">
                        {stage.date || (stage.done ? "" : "Pending")}
                        {stage.meta ? ` · ${stage.meta}` : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Limitation period</p>
              <p className="text-xl font-bold text-purple-700 dark:text-purple-400 mt-1">{notice.limitationBegins || "-"}</p>
              <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">Deadline to initiate suit</p>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Suit filed</span>
                <button
                  onClick={toggleSuitFiled}
                  className={`relative w-10 h-5 rounded-full transition-colors ${suitFiled ? "bg-purple-600" : "bg-gray-200 dark:bg-gray-600"}`}
                  title={suitFiled ? "Yes" : "No"}
                >
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${suitFiled ? "translate-x-5" : "translate-x-0.5"}`} />
                </button>
              </div>
            </div>

            <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Documents</p>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{notice.documentName || "Notice document"}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-400">{notice.documentSizeBytes ? formatBytes(notice.documentSizeBytes) : "Awaiting upload"}</p>
                </div>
                {notice.documentName ? (
                  <button onClick={() => downloadFile("document", notice.documentName, setDownloadingDoc)} disabled={downloadingDoc} className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline shrink-0">
                    {downloadingDoc ? "..." : "Download"}
                  </button>
                ) : (
                  <label className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline cursor-pointer shrink-0">
                    {uploadingDoc ? "..." : "Upload"}
                    <input type="file" className="hidden" onChange={handleUploadDocument} disabled={uploadingDoc} />
                  </label>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-gray-700">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{notice.receiptName || "Postal receipt scan"}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-400">{notice.receiptSizeBytes ? formatBytes(notice.receiptSizeBytes) : "Awaiting upload"}</p>
                </div>
                {notice.receiptName ? (
                  <button onClick={() => downloadFile("receipt", notice.receiptName, setDownloadingReceipt)} disabled={downloadingReceipt} className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline shrink-0">
                    {downloadingReceipt ? "..." : "Download"}
                  </button>
                ) : (
                  <label className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline cursor-pointer shrink-0">
                    {uploadingReceipt ? "..." : "Upload"}
                    <input type="file" className="hidden" onChange={handleUploadReceipt} disabled={uploadingReceipt} />
                  </label>
                )}
              </div>
            </div>

            <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2">WhatsApp notification</p>
              {whatsapp ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{whatsapp.recipient}</p>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase shrink-0 ${whatsapp.status === "sent" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" : whatsapp.status === "failed" ? "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300" : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"}`}>
                      {whatsapp.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-400 mt-1">{whatsapp.sentAt ? `Sent: ${new Date(whatsapp.sentAt).toLocaleString()}` : "Not sent yet"}</p>
                </>
              ) : (
                <p className="text-xs text-gray-400 dark:text-gray-400">No WhatsApp notification recorded for this case yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
