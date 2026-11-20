import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const brand = "IRM Ministries Cupang";
const publicDescription = "Welcome to IRM Cupang in Cupang, Pandi, Bulacan. Learn about our faith, worship gatherings, and visiting our church.";
const titles: Record<string, string> = {
  "/admin": "Dashboard", "/admin/login": "Administrator sign in",
  "/admin/setup": "Administrator setup", "/admin/forgot-password": "Password recovery",
  "/admin/reset-password": "Reset password", "/admin/members": "Members",
  "/admin/groups": "Groups", "/admin/attendance": "Attendance",
  "/admin/giving": "Giving", "/admin/reports": "Reports",
  "/admin/settings": "Settings", "/admin/users": "User Management",
};

// This supplements authentication, not replaces it. Hosting must also set private-route noindex headers.
export function RouteMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const publicPage = pathname === "/";
    const page = titles[pathname] ?? (pathname.startsWith("/admin/attendance/") ? "Service attendance" : "Administration");
    document.title = publicPage ? `${brand} | Cupang, Pandi, Bulacan` : `${page} | ${brand}`;
    for (const [name, content] of Object.entries({
      description: publicPage ? publicDescription : "Private administrator workspace for IRM Ministries Cupang.",
      robots: publicPage ? "index, follow" : "noindex, nofollow",
    })) {
      let meta = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (!meta) { meta = document.createElement("meta"); meta.name = name; document.head.append(meta); }
      meta.content = content;
    }
  }, [pathname]);
  return null;
}
