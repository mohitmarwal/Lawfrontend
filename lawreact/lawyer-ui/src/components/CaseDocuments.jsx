import React, { useEffect, useState } from "react";
import axiosInstance from "../api/axios";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useAdminAccess } from "../hooks/useAdminAccess";

const formatBytes = (bytes) => {
  if (!bytes) return "";
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(0)} KB` : `${(kb / 1024).toFixed(1)} MB`;
};

// Lists, uploads, downloads and deletes documents for a single case. Used
// both on the client's own "My Case" page and inside AllCases.jsx's case
// detail modal, so staff and the client see and manage the same list.
export default function CaseDocuments({ caseId }) {
  const { user: currentUser } = useCurrentUser();
  const { allowed: isAdminUser } = useAdminAccess();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/api/cases/${caseId}/documents`);
      setDocuments(res.data || []);
    } catch (err) {
      console.error("Error loading case documents:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (caseId) fetchDocuments();
  }, [caseId]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await axiosInstance.post(`/api/cases/${caseId}/documents`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      fetchDocuments();
    } catch (err) {
      alert("Failed to upload document.");
    } finally {
      setUploading(false);
    }
  };

  // Plain <a href> navigation doesn't carry the Authorization header, so
  // fetch the file through axios (which does) and save the resulting blob.
  const handleDownload = async (doc) => {
    setDownloadingId(doc.id);
    try {
      const res = await axiosInstance.get(`/api/cases/${caseId}/documents/${doc.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = doc.fileName || "download";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Failed to download document.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.fileName}"?`)) return;
    try {
      await axiosInstance.delete(`/api/cases/${caseId}/documents/${doc.id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err) {
      alert("Failed to delete document.");
    }
  };

  const canDelete = (doc) => isAdminUser || doc.uploadedBy?.id === currentUser?.id;

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Documents</p>
        <label className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline cursor-pointer">
          {uploading ? "Uploading..." : "+ Upload"}
          <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
        </label>
      </div>

      {loading ? (
        <p className="text-xs text-gray-400 dark:text-gray-400">Loading documents...</p>
      ) : documents.length === 0 ? (
        <p className="text-xs text-gray-400 dark:text-gray-400">No documents uploaded yet.</p>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <div key={doc.id} className="flex items-center justify-between gap-2 py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{doc.fileName}</p>
                <p className="text-xs text-gray-400 dark:text-gray-400">
                  {formatBytes(doc.sizeBytes)}
                  {doc.uploadedBy ? ` · ${doc.uploadedBy.name || ""} ${doc.uploadedBy.surname || ""}`.trim() : ""}
                  {doc.uploadedAt ? ` · ${new Date(doc.uploadedAt).toLocaleDateString()}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button onClick={() => handleDownload(doc)} disabled={downloadingId === doc.id} className="text-xs font-bold text-purple-700 dark:text-purple-400 hover:underline">
                  {downloadingId === doc.id ? "..." : "Download"}
                </button>
                {canDelete(doc) && (
                  <button onClick={() => handleDelete(doc)} className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline">
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
