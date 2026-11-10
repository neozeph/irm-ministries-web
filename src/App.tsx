import { Navigate, Route, Routes } from "react-router-dom";
import { Home } from "./pages/Home";
import { Attendance } from "./pages/Attendance";
import { Login } from "./pages/Login";
import { AdminLayout } from "./layouts/AdminLayout";
import { Dashboard } from "./pages/admin/Dashboard";
import { Members } from "./pages/admin/Members";
import { AttendanceManagement } from "./pages/admin/AttendanceManagement";
import { Giving } from "./pages/admin/Giving";
import { Reports } from "./pages/admin/Reports";
import { Settings } from "./pages/admin/Settings";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/attendance" element={<Attendance />} />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="members" element={<Members />} />
        <Route path="attendance" element={<AttendanceManagement />} />
        <Route path="giving" element={<Giving />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
