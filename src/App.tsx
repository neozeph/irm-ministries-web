import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Home } from "./pages/Home";
import { RouteMetadata } from "./components/RouteMetadata";

const AdminGuard = lazy(() =>
  import("./features/auth/AdminGuard").then((module) => ({
    default: module.AdminGuard,
  })),
);
const AdminSetup = lazy(() =>
  import("./pages/AdminSetup").then((module) => ({
    default: module.AdminSetup,
  })),
);
const Login = lazy(() =>
  import("./pages/Login").then((module) => ({ default: module.Login })),
);
const ForgotPassword = lazy(() =>
  import("./pages/PasswordRecovery").then((module) => ({
    default: module.ForgotPassword,
  })),
);
const ResetPassword = lazy(() =>
  import("./pages/PasswordRecovery").then((module) => ({
    default: module.ResetPassword,
  })),
);
const AdminLayout = lazy(() =>
  import("./layouts/AdminLayout").then((module) => ({
    default: module.AdminLayout,
  })),
);
const Dashboard = lazy(() =>
  import("./pages/Dashboard").then((module) => ({ default: module.Dashboard })),
);
const Members = lazy(() =>
  import("./pages/Members").then((module) => ({ default: module.Members })),
);
const Groups = lazy(() =>
  import("./pages/Groups").then((module) => ({ default: module.Groups })),
);
const AdminAttendance = lazy(() =>
  import("./pages/AdminAttendance").then((module) => ({
    default: module.AdminAttendance,
  })),
);
const AdminServiceAttendance = lazy(() =>
  import("./pages/AdminServiceAttendance").then((module) => ({
    default: module.AdminServiceAttendance,
  })),
);
const Giving = lazy(() =>
  import("./pages/Giving").then((module) => ({ default: module.Giving })),
);
const Reports = lazy(() =>
  import("./pages/Reports").then((module) => ({ default: module.Reports })),
);
const Settings = lazy(() =>
  import("./pages/Settings").then((module) => ({ default: module.Settings })),
);
const Users = lazy(() => import("./pages/Users").then(module => ({ default: module.Users })));

export default function App() {
  return (
    <>
    <RouteMetadata />
    <Suspense
      fallback={
        <main className="form-wrap">
          <p role="status">Loading page...</p>
        </main>
      }
    >
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin/setup" element={<AdminSetup />} />
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin/reset-password" element={<ResetPassword />} />
        <Route element={<AdminGuard />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="members" element={<Members />} />
            <Route path="groups" element={<Groups />} />
            <Route path="members/:memberId" element={<Members />} />
            <Route path="attendance" element={<AdminAttendance />} />
            <Route
              path="attendance/:serviceId"
              element={<AdminServiceAttendance />}
            />
            <Route path="giving" element={<Giving />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </>
  );
}
