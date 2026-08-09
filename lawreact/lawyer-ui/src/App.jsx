import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

// Core Page Imports
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Courts from "./pages/Courts";
import MobileContacts from "./pages/MobileContacts";
import MasterData from "./pages/MasterData";
import ChangePassword from "./pages/ChangePassword";
import Checker from "./pages/Checker";
import AuditLog from "./pages/AuditLog";
import BrandingSettings from "./pages/BrandingSettings";
import NotificationSettings from "./pages/NotificationSettings";

// --- CASES SUB-PAGES DIRECTORY ---
import AddNewCase from "./pages/AddNewCase";
import CaseForAParticularDate from "./pages/CaseForAParticularDate";
import CaseBetweenDates from "./pages/CaseBetweenDates";
import CaseBeforeDates from "./pages/CaseBeforeDates";
import DailyBoard from "./pages/DailyBoard";
import AllCases from "./pages/AllCases";
import DisposeOfCase from "./pages/DisposeOfcase"; // Matching your lowercase 'c' in filename
import PendingCases from "./pages/PendingCases";

// --- OTHER SUB-PAGES DIRECTORY ---
import AddNewAssociate from "./pages/AddNewAssociate";
import Associates from "./pages/Associates";
import Tasks from "./pages/Tasks";
import Notifications from "./pages/Notifications";
import SuccessfulNotifications from "./pages/SuccesfulNotifications";
import UnsuccessfulNotifications from "./pages/UnsuccessfulNotifications";
import Approved from "./pages/Approved";
import Notices from "./pages/Notices";
import AllNotices from "./pages/AllNotices";
import DeliveredNotices from "./pages/DeliveredNotices";
import UndeliveredNotices from "./pages/UndeliveredNotices";
import Bills from "./pages/Bills";
import AllBills from "./pages/AllBills";
import MyCase from "./pages/MyCase";
import LandingPage from "./pages/LandingPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public marketing site + authorization endpoint */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />

        {/* Secured Ecosystem Application Interfaces */}
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/my-case" element={<MyCase />} />
          <Route path="/courts" element={<Courts />} />

          {/* 1. Nested Cases Module */}
          <Route path="/cases">
            <Route index element={<Navigate to="new" replace />} />
            <Route path="new" element={<AddNewCase />} />
            <Route path="particular-date" element={<CaseForAParticularDate />} />
            <Route path="between-dates" element={<CaseBetweenDates />} />
            <Route path="before-dates" element={<CaseBeforeDates />} />
            <Route path="daily-board" element={<DailyBoard />} />
            <Route path="all" element={<AllCases />} />
            <Route path="dispose" element={<DisposeOfCase />} />
            <Route path="pending" element={<PendingCases />} />
          </Route>

          {/* 2. Nested Associates Module */}
          <Route path="/associates">
            <Route index element={<Navigate to="list" replace />} />
            <Route path="new" element={<AddNewAssociate />} />
            <Route path="list" element={<Associates />} />
          </Route>

          {/* 3. Nested Tasks Module */}
          <Route path="/tasks">
            <Route index element={<Navigate to="all" replace />} />
            <Route path="all" element={<Tasks />} />
          </Route>

          {/* 4. Nested Notifications Module */}
          <Route path="/notifications">
            <Route index element={<Navigate to="global" replace />} />
            <Route path="global" element={<Notifications />} />
            <Route path="successful" element={<SuccessfulNotifications />} />
            <Route path="unsuccessful" element={<UnsuccessfulNotifications />} />
            <Route path="approved" element={<Approved />} />
          </Route>

          {/* 5. Nested Notice Module */}
          <Route path="/notices">
            <Route index element={<Navigate to="hub" replace />} />
            <Route path="hub" element={<Notices />} />
            <Route path="followups" element={<AllNotices />} />
          </Route>

          {/* 6. Nested Bill Module */}
          <Route path="/bills">
            <Route index element={<Navigate to="list" replace />} />
            <Route path="new" element={<Bills />} />
          </Route>

          {/* Root Level Operations Links */}
          <Route path="/checker" element={<Checker />} />
          <Route path="/audit" element={<AuditLog />} />
          <Route path="/mobile-contacts" element={<MobileContacts />} />
          <Route path="/master-data" element={<MasterData />} />
          <Route path="/branding" element={<BrandingSettings />} />
          <Route path="/notification-settings" element={<NotificationSettings />} />
          <Route path="/change-password" element={<ChangePassword />} />
        </Route>

        {/* Standard Fallback Route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}