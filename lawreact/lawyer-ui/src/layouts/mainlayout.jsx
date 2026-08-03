import React from "react";
import { Outlet, useLocation, Navigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import NewSidebar from "../components/NewSidebar";
import ThemeToggle from "../components/ThemeToggle";
import { NEW_UI } from "../config/ui";
import { useIsClient } from "../hooks/useIsClient";

export default function MainLayout() {
  const location = useLocation();
  const { checking: checkingClient, allowed: isClient } = useIsClient();

  // A client login only ever gets the "My Case" page - self-redirect away
  // from anything else, same pattern as Checker.jsx's admin-only self-redirect.
  if (!checkingClient && isClient && location.pathname !== "/my-case") {
    return <Navigate to="/my-case" replace />;
  }

  if (NEW_UI) {
    // New design system: each page renders its own .main > .topbar + .content,
    // so the layout here only supplies the sidebar and the .app/.newui shell.
    return (
      <div className="newui">
        <ThemeToggle />
        <div className="app">
          <NewSidebar />
          <Outlet />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      <ThemeToggle />
      {/* Structural Sidebar Fixed Alignment */}
      <Sidebar />

      {/* Main Content Workspace Layout Viewports */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />

        {/* Content canvas viewport section */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#FBFBFC]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}