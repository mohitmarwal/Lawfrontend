import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import { useAdminAccess } from "../hooks/useAdminAccess";
import { useCurrentUser } from "../hooks/useCurrentUser";

export default function AddNewCase() {
  const { allowed: isAdminUser } = useAdminAccess();
  const { user: currentUser } = useCurrentUser();
  const [formData, setFormData] = useState({
    filingDate: new Date().toISOString().split("T")[0],
    caseNumber: "",
    officeFileNumber: "",
    nextDate: "",
    plaintiff: "",
    defendant: "",
    description: "",
    courtId: "",
    assignedUserId: "",
    caseType: "",
    matterType: "",
    limitationDate: "",
    status: "Pending",
    yourClient: "",
    otherParty: "",

    // Contact Information Fields
    contactName: "",
    contactEmail: "", // Restored
    whatsappNumbers: [""]
  });

  const [courtsList, setCourtsList] = useState([]);
  const [associatesList, setAssociatesList] = useState([]);
  const [loadingCourts, setLoadingCourts] = useState(true);
  const [loadingAssociates, setLoadingAssociates] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // Non-admins can only ever be assigned to themselves (backend enforces
  // this too); lock the field to their own id as soon as it's known.
  useEffect(() => {
    if (!isAdminUser && currentUser?.id) {
      setFormData((prev) => ({ ...prev, assignedUserId: currentUser.id }));
    }
  }, [isAdminUser, currentUser]);

  useEffect(() => {
    async function loadMasterData() {
      try {
        const courtRes = await axiosInstance.get("/api/courts");
        setCourtsList(courtRes.data || []);
      } catch (err) {
        console.error("Error loading courts:", err);
      } finally {
        setLoadingCourts(false);
      }

      try {
        const usersRes = await axiosInstance.get("/api/users");
        setAssociatesList(usersRes.data || []);
      } catch (err) {
        console.error("Error loading associates:", err);
      } finally {
        setLoadingAssociates(false);
      }
    }
    loadMasterData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleWhatsappChange = (index, value) => {
    const updated = [...formData.whatsappNumbers];
    updated[index] = value;
    setFormData((prev) => ({ ...prev, whatsappNumbers: updated }));
  };

  const addWhatsappField = () => {
    setFormData((prev) => ({ ...prev, whatsappNumbers: [...prev.whatsappNumbers, ""] }));
  };

  const removeWhatsappField = (index) => {
    if (formData.whatsappNumbers.length === 1) return;
    const updated = formData.whatsappNumbers.filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, whatsappNumbers: updated }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage({ type: "", text: "" });

    try {
      // JSON structure tailored exactly to your Spring boot model configurations
      const payload = {
        caseNumber: formData.caseNumber,
        officeFileNumber: formData.officeFileNumber,
        plaintiff: formData.plaintiff,
        defendant: formData.defendant,
        description: formData.description,
        filingDate: formData.filingDate,
        nextDate: formData.nextDate || null,
        status: formData.status,
        caseType: formData.caseType || null,
        matterType: formData.matterType || null,
        limitationDate: formData.limitationDate || null,
        yourClient: formData.yourClient || null,
        otherParty: formData.otherParty || null,

        // Object Relationship links
        court: formData.courtId ? { id: formData.courtId } : null,
        assignedUser: formData.assignedUserId ? { id: formData.assignedUserId } : null,

        // Custom details parsed safely by the service layer hooks
        contactName: formData.contactName || null,
        contactEmail: formData.contactEmail || null,
        whatsappNumbers: formData.whatsappNumbers.filter(num => num.trim() !== "")
      };

      await axiosInstance.post("/api/cases", payload);

      setMessage({ type: "success", text: "Case and contact configurations registered successfully!" });

      setFormData({
        filingDate: new Date().toISOString().split("T")[0],
        caseNumber: "",
        officeFileNumber: "",
        nextDate: "",
        plaintiff: "",
        defendant: "",
        description: "",
        courtId: "",
        assignedUserId: "",
        caseType: "",
        matterType: "",
        limitationDate: "",
        status: "Pending",
        yourClient: "",
        otherParty: "",
        contactName: "",
        contactEmail: "",
        whatsappNumbers: [""]
      });
    } catch (err) {
      console.error("Submission failed:", err.response?.data || err.message);
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Failed to store case configuration (400 Bad Request). Check server log."
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 ">Cases</h1>
        <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mt-2">Add New Case</h2>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg text-sm ${message.type === "success" ? "bg-green-50 dark:bg-green-900/40 text-green-700 dark:text-green-300" : "bg-red-50 dark:bg-red-900/40 text-red-700 dark:text-red-300"}`}>
          {message.type === "success" ? "✅" : "⚠️"} {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-6 shadow-2xs">

        {/* Core Case Input Data Rows */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Filing Date*</label>
            <input type="date" required name="filingDate" value={formData.filingDate} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Court Case Number*</label>
            <input type="text" required name="caseNumber" value={formData.caseNumber} onChange={handleChange} placeholder="e.g. RCS/214/2024" className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Office File Number*</label>
            <input type="text" required name="officeFileNumber" value={formData.officeFileNumber} onChange={handleChange} placeholder="e.g. 1024" className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Next Date</label>
            <input type="date" name="nextDate" value={formData.nextDate} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
          </div>
        </div>

        {/* Classification & Deadlines (Case Type / Matter Type / Limitation
            Date) - hidden from the UI per QA request; the fields and their
            state/payload wiring stay intact so this can be re-enabled by
            just uncommenting the block below, and existing values on edited
            cases are still preserved (see CaseDetailsService.update). */}
        {false && (
        <div className="bg-purple-50/20 dark:bg-purple-900/10 p-4 rounded-xl border border-purple-100/50 dark:border-purple-900/40">
          <h3 className="text-xs font-bold text-purple-800 dark:text-purple-400 uppercase tracking-wider mb-3">Classification & Deadlines</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Case Type</label>
              <input type="text" name="caseType" value={formData.caseType} onChange={handleChange} placeholder="e.g. Civil Suit" className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-100" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Matter Type</label>
              <input type="text" name="matterType" value={formData.matterType} onChange={handleChange} placeholder="e.g. Property Dispute" className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-100" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Limitation Date</label>
              <input type="date" name="limitationDate" value={formData.limitationDate} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 dark:text-gray-100" />
            </div>
          </div>
        </div>
        )}

        {/* User Mapping Component Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Assigned Associate / Lawyer*</label>
            {isAdminUser ? (
              <select name="assignedUserId" value={formData.assignedUserId} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100">
                <option value="">{loadingAssociates ? "Loading associates..." : "Choose assigned associate..."}</option>
                {associatesList.map((associate) => (
                  <option key={associate.id} value={associate.id}>{associate.name} {associate.surname} ({associate.email})</option>
                ))}
              </select>
            ) : (
              <select disabled value={formData.assignedUserId} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                <option value={formData.assignedUserId}>
                  {currentUser ? `${currentUser.name} ${currentUser.surname} (${currentUser.email})` : "Loading..."}
                </option>
              </select>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Court Name*</label>
            <select required name="courtId" value={formData.courtId} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100">
              <option value="">{loadingCourts ? "Polling locations..." : "Choose destination court..."}</option>
              {courtsList.map((court) => (
                <option key={court.id} value={court.id}>{court.name} — {court.location}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Parties Data Group */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Plaintiff / Appellant / Petitioner / Applicant / Complainant*</label>
            <input type="text" required name="plaintiff" value={formData.plaintiff} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Defendant / Respondent / Non-Applicant / Accused*</label>
            <input type="text" required name="defendant" value={formData.defendant} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Your Client</label>
            <input type="text" name="yourClient" value={formData.yourClient} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Other</label>
            <input type="text" name="otherParty" value={formData.otherParty} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
          </div>
        </div>

        {/* Text Description Box */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Case Summary</label>
          <textarea rows="2" name="description" value={formData.description} onChange={handleChange} placeholder="Summary notes..." className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100 resize-none" />
        </div>

        {/* Status dropdown */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Case Status</label>
          <select name="status" value={formData.status} onChange={handleChange} className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100">
            <option value="Pending">Active</option>
            <option value="Disposed">Disposed</option>
          </select>
        </div>

        {/* Contact info/Mobile Contact Processing Block */}
        <div className="border-t border-gray-100 dark:border-gray-700 pt-4 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-wider">Contact Communication Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Contact Person</label>
              <input type="text" name="contactName" value={formData.contactName} onChange={handleChange} placeholder="Contact Name..." className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Email ID*</label>
              <input type="email" required name="contactEmail" value={formData.contactEmail} onChange={handleChange} placeholder="address@firm.com" className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100" />
            </div>
          </div>

          {/* Dynamic Phone Layout Array */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300">WhatsApp Contact Numbers*</label>
            {formData.whatsappNumbers.map((phone, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="tel"
                  required={index === 0}
                  value={phone}
                  onChange={(e) => handleWhatsappChange(index, e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                  className="w-full md:w-1/2 px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-100"
                />
                {formData.whatsappNumbers.length > 1 && (
                  <button type="button" onClick={() => removeWhatsappField(index)} className="text-xs font-semibold text-red-500 dark:text-red-400 hover:underline p-1">
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={addWhatsappField} className="text-xs font-semibold text-purple-700 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 flex items-center gap-1 mt-1 transition-colors">
              ➕ Add More WhatsApp Number
            </button>
          </div>
        </div>

        <div className="border-t border-gray-100 dark:border-gray-700 pt-4 flex justify-end">
          <button type="submit" disabled={submitting} className="px-6 py-2.5 text-xs font-bold text-white bg-purple-700 rounded-lg hover:bg-purple-800 transition-all disabled:bg-purple-400">
            {submitting ? "Processing..." : "Submit Case"}
          </button>
        </div>

      </form>
    </div>
  );
}