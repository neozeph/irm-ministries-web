import {
  ChartNoAxesCombined,
  ClipboardCheck,
  HandCoins,
  LayoutDashboard,
  Settings,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";
export const navigationGroups = [
  {
    title: "Overview",
    items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Church management",
    items: [
      { to: "/admin/members", label: "Members", icon: Users },
      { to: "/admin/groups", label: "Groups", icon: UsersRound },
      { to: "/admin/attendance", label: "Attendance", icon: ClipboardCheck },
    ],
  },
  {
    title: "Administration",
    items: [
      { to: "/admin/giving", label: "Giving", icon: HandCoins },
      { to: "/admin/reports", label: "Reports", icon: ChartNoAxesCombined },
    ],
  },
  {
    title: "System",
    items: [
      { to: "/admin/users", label: "User management", icon: UserRound },
      { to: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];
