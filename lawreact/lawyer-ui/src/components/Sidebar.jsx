import React, { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import axiosInstance from "../api/axios";

export default function Sidebar() {
  const location = useLocation();
  const [userProfile, setUserProfile] = useState({
    name: "Adv. Saurabh Sarda",
    role: "Admin"
  });

  const [openMenus, setOpenMenus] = useState({
    cases: location.pathname.startsWith("/cases"),
    associates: location.pathname.startsWith("/associates"),
    tasks: location.pathname.startsWith("/tasks"),
    notifications: location.pathname.startsWith("/notifications"),
    notice: location.pathname.startsWith("/notices"),
    bill: location.pathname.startsWith("/bills"),
  });

  // Fetch dynamic user profile
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const jsonPayload = decodeURIComponent(
          window.atob(base64)
            .split("")
            .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
            .join("")
        );

        const decoded = JSON.parse(jsonPayload);
        const userEmail = decoded.sub || decoded.email;

        if (userEmail) {
          const response = await axiosInstance.get(`/api/users/email/${userEmail}`);
          const user = response.data;

          setUserProfile({
            name: `${user.name || user.firstName || "Adv."} ${user.surname || user.lastName || ""}`.trim(),
            role: user.role || "Admin"
          });
        }
      } catch (err) {
        console.error("Could not load user profile:", err);
      }
    };

    fetchUserProfile();
  }, []);

  useEffect(() => {
    setOpenMenus((prev) => ({
      ...prev,
      cases: location.pathname.startsWith("/cases") ? true : prev.cases,
      associates: location.pathname.startsWith("/associates") ? true : prev.associates,
      tasks: location.pathname.startsWith("/tasks") ? true : prev.tasks,
      notifications: location.pathname.startsWith("/notifications") ? true : prev.notifications,
      notice: location.pathname.startsWith("/notices") ? true : prev.notice,
      bill: location.pathname.startsWith("/bills") ? true : prev.bill,
    }));
  }, [location.pathname]);

  const toggleMenu = (menuKey) => {
    setOpenMenus((prev) => ({ ...prev, [menuKey]: !prev[menuKey] }));
  };

  const parentClass = "w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors select-none";

  const subLinkClass = ({ isActive }) =>
    `block py-1.5 px-3 text-xs font-medium rounded transition-colors ${
      isActive
        ? "bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400 font-bold border-l-2 border-purple-700 dark:border-purple-400"
        : "text-gray-600 dark:text-gray-300 hover:text-purple-700 dark:hover:text-purple-400 hover:bg-gray-50/50 dark:hover:bg-gray-700/50"
    }`;

  const rootLinkClass = ({ isActive }) =>
    `flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
      isActive ? "bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400 font-bold" : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
    }`;

  return (
    <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full overflow-hidden shadow-xs">
      <div className="p-4 border-b border-gray-100 flex items-center space-x-3 bg-purple-900 text-white flex-shrink-0">
        <div className="p-2 bg-white/10 rounded-lg text-lg">⚖️</div>
        <div>
          <h2 className="text-xs font-bold tracking-wider opacity-70">WELCOME</h2>
          <p className="text-sm font-semibold truncate text-purple-50">{userProfile.name}</p>
          <p className="text-[10px] opacity-70">{userProfile.role}</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin">
        <NavLink to="/dashboard" className={rootLinkClass}>
          <span className="text-base">📊</span> <span>Dashboard</span>
        </NavLink>

        <NavLink to="/courts" className={rootLinkClass}>
          <span className="text-base">🏛️</span> <span>Court Master</span>
        </NavLink>

        {/* 1. Cases Section */}
        <div>
          <button onClick={() => toggleMenu("cases")} className={parentClass}>
            <div className="flex items-center space-x-3"><span>🧳</span> <span>Cases</span></div>
            <span className="text-xs text-gray-400 dark:text-gray-400">{openMenus.cases ? "▲" : "▼"}</span>
          </button>
          {openMenus.cases && (
            <div className="pl-6 pr-2 mt-1 space-y-1 border-l border-gray-100 dark:border-gray-700 ml-6">
              <NavLink to="/cases/new" className={subLinkClass}>Add New Case</NavLink>
              <NavLink to="/cases/particular-date" className={subLinkClass}>Case for Particular Date</NavLink>
              <NavLink to="/cases/between-dates" className={subLinkClass}>Case Between Dates</NavLink>
              <NavLink to="/cases/before-dates" className={subLinkClass}>Case Before Dates</NavLink>
              <NavLink to="/cases/daily-board" className={subLinkClass}>Daily Board</NavLink>
              <NavLink to="/cases/all" className={subLinkClass}>All Cases</NavLink>
              <NavLink to="/cases/dispose" className={subLinkClass}>Dispose of Cases</NavLink>
              <NavLink to="/cases/pending" className={subLinkClass}>Pending Cases</NavLink>
            </div>
          )}
        </div>

        {/* 2. Associates Section */}
        <div>
          <button onClick={() => toggleMenu("associates")} className={parentClass}>
            <div className="flex items-center space-x-3"><span>👤</span> <span>Associates</span></div>
            <span className="text-xs text-gray-400 dark:text-gray-400">{openMenus.associates ? "▲" : "▼"}</span>
          </button>
          {openMenus.associates && (
            <div className="pl-6 pr-2 mt-1 space-y-1 border-l border-gray-100 dark:border-gray-700 ml-6">
              <NavLink to="/associates/new" className={subLinkClass}>Add New Associate</NavLink>
              <NavLink to="/associates/list" className={subLinkClass}>Associates List</NavLink>
            </div>
          )}
        </div>

        {/* 3. Tasks Section */}
        <div>
          <button onClick={() => toggleMenu("tasks")} className={parentClass}>
            <div className="flex items-center space-x-3"><span>☑️</span> <span>Tasks</span></div>
            <span className="text-xs text-gray-400 dark:text-gray-400">{openMenus.tasks ? "▲" : "▼"}</span>
          </button>
          {openMenus.tasks && (
            <div className="pl-6 pr-2 mt-1 space-y-1 border-l border-gray-100 dark:border-gray-700 ml-6">
              <NavLink to="/tasks/all" className={subLinkClass}>All Tasks</NavLink>
            </div>
          )}
        </div>

        {/* 4. Notifications Section */}
        <div>
          <button onClick={() => toggleMenu("notifications")} className={parentClass}>
            <div className="flex items-center space-x-3"><span>🔔</span> <span>Notifications</span></div>
            <span className="text-xs text-gray-400 dark:text-gray-400">{openMenus.notifications ? "▲" : "▼"}</span>
          </button>
          {openMenus.notifications && (
            <div className="pl-6 pr-2 mt-1 space-y-1 border-l border-gray-100 dark:border-gray-700 ml-6">
              <NavLink to="/notifications/global" className={subLinkClass}>Global List</NavLink>
              <NavLink to="/notifications/successful" className={subLinkClass}>Successful List</NavLink>
              <NavLink to="/notifications/unsuccessful" className={subLinkClass}>Unsuccessful List</NavLink>
              <NavLink to="/notifications/approved" className={subLinkClass}>Approved List</NavLink>
            </div>
          )}
        </div>

        {/* 5. Notice Section */}
        <div>
          <button onClick={() => toggleMenu("notice")} className={parentClass}>
            <div className="flex items-center space-x-3"><span>📄</span> <span>Notice</span></div>
            <span className="text-xs text-gray-400 dark:text-gray-400">{openMenus.notice ? "▲" : "▼"}</span>
          </button>
          {openMenus.notice && (
            <div className="pl-6 pr-2 mt-1 space-y-1 border-l border-gray-100 dark:border-gray-700 ml-6">
              <NavLink to="/notices/hub" className={subLinkClass}>Notice Hub</NavLink>
              <NavLink to="/notices/followups" className={subLinkClass}>All Followups List</NavLink>
            </div>
          )}
        </div>

        {/* 6. Bill Section */}
        <div>
          <button onClick={() => toggleMenu("bill")} className={parentClass}>
            <div className="flex items-center space-x-3"><span>💵</span> <span>Bill</span></div>
            <span className="text-xs text-gray-400 dark:text-gray-400">{openMenus.bill ? "▲" : "▼"}</span>
          </button>
          {openMenus.bill && (
            <div className="pl-6 pr-2 mt-1 space-y-1 border-l border-gray-100 dark:border-gray-700 ml-6">
              <NavLink to="/bills/new" className={subLinkClass}>Add New</NavLink>
            </div>
          )}
        </div>

        {/* Utility / Compliance Links */}
        <NavLink to="/checker" className={rootLinkClass}>
          <span className="text-base">🛡️</span> <span>Checker</span>
        </NavLink>

        <NavLink to="/mobile-contacts" className={rootLinkClass}>
          <span className="text-base">📞</span> <span>Mobile No. List</span>
        </NavLink>

        <NavLink to="/master-data" className={rootLinkClass}>
          <span className="text-base">📁</span> <span>Master Data</span>
        </NavLink>

        <NavLink to="/change-password" className={rootLinkClass}>
          <span className="text-base">🔑</span> <span>Change Password</span>
        </NavLink>
      </nav>
    </aside>
  );
}