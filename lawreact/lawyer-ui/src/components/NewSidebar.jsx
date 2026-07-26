import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import { useAdminAccess } from "../hooks/useAdminAccess";

function initials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] || "") + (parts[1]?.[0] || "");
}

export default function NewSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: "", role: "" });
  const { allowed: admin } = useAdminAccess();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const jsonPayload = decodeURIComponent(
          window.atob(base64).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")
        );
        const decoded = JSON.parse(jsonPayload);
        const userEmail = decoded.sub || decoded.email;
        if (userEmail) {
          const res = await axiosInstance.get(`/api/users/email/${userEmail}`);
          setProfile({
            name: `${res.data.name || "Adv."} ${res.data.surname || ""}`.trim(),
            role: res.data.role || "Admin",
          });
        }
      } catch (err) {
        console.error("Could not load user profile:", err);
      }
    };
    fetchProfile();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const linkClass = ({ isActive }) => `sb-item${isActive ? " active" : ""}`;

  return (
    <div className="sidebar">
      <div className="sb-logo">
        <div className="sb-logo-mark">M</div>
        <div><div className="sb-logo-name">Matterly</div><div className="sb-logo-plan">Law CRM</div></div>
      </div>

      <div className="sb-section">Main</div>
      <NavLink to="/dashboard" className={linkClass}><i className="ti ti-layout-dashboard" aria-hidden="true"></i>Dashboard</NavLink>
      <NavLink to="/courts" className={linkClass}><i className="ti ti-building-bank" aria-hidden="true"></i>Courts</NavLink>
      <NavLink to="/cases/all" className={({ isActive }) => `sb-item${isActive || location.pathname.startsWith("/cases") ? " active" : ""}`}><i className="ti ti-briefcase" aria-hidden="true"></i>Cases</NavLink>
      <NavLink to="/associates/list" className={({ isActive }) => `sb-item${isActive || location.pathname.startsWith("/associates") ? " active" : ""}`}><i className="ti ti-users" aria-hidden="true"></i>Associates</NavLink>

      <div className="sb-section">Work</div>
      <NavLink to="/tasks/all" className={linkClass}><i className="ti ti-checklist" aria-hidden="true"></i>Tasks</NavLink>
      <NavLink to="/notices/hub" className={({ isActive }) => `sb-item${isActive || location.pathname.startsWith("/notices") ? " active" : ""}`}><i className="ti ti-send" aria-hidden="true"></i>Notices</NavLink>
      <NavLink to="/notifications/global" className={({ isActive }) => `sb-item${isActive || location.pathname.startsWith("/notifications") ? " active" : ""}`}><i className="ti ti-bell" aria-hidden="true"></i>Notifications</NavLink>

      {admin && (
        <>
          <div className="sb-section">Finance</div>
          <NavLink to="/bills/new" className={linkClass}><i className="ti ti-receipt" aria-hidden="true"></i>Billing</NavLink>
        </>
      )}

      <div className="sb-section">Admin</div>
      {admin && (
        <>
          <NavLink to="/checker" className={linkClass}><i className="ti ti-shield-check" aria-hidden="true"></i>Checker</NavLink>
          <NavLink to="/mobile-contacts" className={linkClass}><i className="ti ti-phone" aria-hidden="true"></i>Mobile contacts</NavLink>
          <NavLink to="/master-data" className={linkClass}><i className="ti ti-folder" aria-hidden="true"></i>Master data</NavLink>
          <NavLink to="/audit" className={linkClass}><i className="ti ti-history" aria-hidden="true"></i>Audit log</NavLink>
        </>
      )}
      <NavLink to="/change-password" className={linkClass}><i className="ti ti-key" aria-hidden="true"></i>Change password</NavLink>

      <div className="sb-bottom">
        <div className="sb-avatar">
          <div className="sb-av-circle">{initials(profile.name)}</div>
          <div><div className="sb-av-name">{profile.name}</div><div className="sb-av-role">{profile.role}</div></div>
        </div>
        <div className="sb-logout" onClick={handleLogout}><i className="ti ti-logout" aria-hidden="true"></i>Sign out</div>
      </div>
    </div>
  );
}
