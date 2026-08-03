import axiosInstance from "../api/axios";
import { printCaseReport } from "./printTable";

const formatBytes = (bytes) => {
  if (!bytes) return "-";
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(0)} KB` : `${(kb / 1024).toFixed(1)} MB`;
};

const personName = (u) => (u ? `${u.name || ""} ${u.surname || ""}`.trim() || "-" : "-");

// Gathers everything recorded against a case - hearings, tasks, notices,
// documents - and renders it as one printable/PDF-able report via
// printCaseReport. Used by both the staff case-detail view (AllCases.jsx)
// and the client's own case page (MyCase.jsx), since the underlying
// endpoints are already scoped correctly for whoever is calling them.
export async function generateCaseReport(caseItem) {
  const [hearingsRes, tasksRes, noticesRes, documentsRes] = await Promise.all([
    axiosInstance.get(`/api/hearing-dates/case/${caseItem.id}`).catch(() => ({ data: [] })),
    axiosInstance.get(`/api/tasks/case/${caseItem.id}`).catch(() => ({ data: [] })),
    axiosInstance.get(`/api/notices/case/${caseItem.id}`).catch(() => ({ data: [] })),
    axiosInstance.get(`/api/cases/${caseItem.id}/documents`).catch(() => ({ data: [] })),
  ]);

  const byDateAsc = (a, b) => new Date(a || 0) - new Date(b || 0);

  const hearings = [...(hearingsRes.data || [])].sort((a, b) => byDateAsc(a.hearingDate, b.hearingDate));
  const tasks = [...(tasksRes.data || [])].sort((a, b) => byDateAsc(a.dueDate, b.dueDate));
  const notices = [...(noticesRes.data || [])].sort((a, b) => byDateAsc(a.noticeDate, b.noticeDate));
  const documents = [...(documentsRes.data || [])].sort((a, b) => byDateAsc(a.uploadedAt, b.uploadedAt));

  const isDisposed = (caseItem.status || "").toLowerCase().startsWith("disp");

  printCaseReport({
    title: `Case Report — ${caseItem.caseNumber || caseItem.id}`,
    subtitle: `${caseItem.plaintiff || ""} vs ${caseItem.defendant || ""}${caseItem.officeFileNumber ? ` · File ${caseItem.officeFileNumber}` : ""}`,
    infoSections: [
      { fields: [
        { label: "Filing Date", value: caseItem.filingDate },
        { label: "Court", value: caseItem.court?.name || caseItem.courtName || "-" },
      ] },
      { fields: [
        { label: "Case Type", value: caseItem.caseType },
        { label: "Matter Type", value: caseItem.matterType },
      ] },
      { fields: [
        { label: "Status", value: isDisposed ? "Disposed of" : "Pending" },
        { label: "Current Next Date", value: caseItem.nextDate },
      ] },
      { type: "text", label: "Description / Summary", value: caseItem.description || "No description available" },
    ],
    tables: [
      {
        heading: "Hearing History",
        headers: ["Hearing Date", "Next Date", "Summary", "Approved"],
        rows: hearings.map((h) => [h.hearingDate, h.nextDate || "-", h.summary || "-", h.approved ? "Yes" : "No"]),
      },
      {
        heading: "Tasks",
        headers: ["Task", "Type", "Priority", "Status", "Due Date", "Assigned To"],
        rows: tasks.map((t) => [t.task, t.type || "-", t.priority || "-", t.status || "-", t.dueDate || "-", personName(t.assignedTo)]),
      },
      {
        heading: "Notices Dispatched",
        headers: ["Reference No.", "Notice Date", "Dispatch Date", "Delivery Status", "Suit Status"],
        rows: notices.map((n) => [n.referenceNo || "-", n.noticeDate || "-", n.dispatchDate || "-", n.deliveryStatus || "-", n.suitStatus || "-"]),
      },
      {
        heading: "Documents",
        headers: ["File Name", "Size", "Uploaded By", "Uploaded On"],
        rows: documents.map((d) => [d.fileName, formatBytes(d.sizeBytes), personName(d.uploadedBy), d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString() : "-"]),
      },
    ],
  });
}
