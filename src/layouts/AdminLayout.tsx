import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AdminSidebar } from "./admin/AdminSidebar";
import { MobileExportTarget } from "../ui/MobileExportAction";
import { MobilePageHeaderTarget } from "../ui/MobilePageHeader";
import { Menu, Download } from "lucide-react";
import { AdminDrawer } from "./admin/AdminDrawer";
import { WorkspaceContext } from "./admin/WorkspaceContext";

const compactQuery = "(max-width: 1023px), (max-height: 639px)";
export function AdminLayout() {
  const [compact, setCompact] = useState(
    () => window.matchMedia(compactQuery).matches,
  );
  const [exportTarget,setExportTarget] = useState<HTMLDivElement|null>(null);
  const [headerTarget, setHeaderTarget] = useState<HTMLDivElement | null>(null);
  const [exportCount,setExportCount] = useState(0);
  const [exportOpen,setExportOpen] = useState(false);
  const [mobile,setMobile] = useState(()=>window.matchMedia("(max-width: 640px)").matches);
  const exportDock=useRef<HTMLDivElement>(null);
  const exportToggle=useRef<HTMLButtonElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const media = window.matchMedia(compactQuery);
    const update = () => {
      setCompact(media.matches);
      setOpen(false);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(()=>{
    const media=window.matchMedia("(max-width: 640px)");const update=()=>{setMobile(media.matches);setExportOpen(false);};
    media.addEventListener("change",update);return ()=>media.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    if(!exportTarget)return;
    const update=()=>setExportCount(exportTarget.children.length);
    const observer=new MutationObserver(update);observer.observe(exportTarget,{childList:true});update();return ()=>observer.disconnect();
  },[exportTarget]);
  useEffect(()=>{setExportOpen(false);},[pathname]);
  useEffect(()=>{
    if(!exportOpen)return;
    const close=(event:PointerEvent)=>{if(!exportDock.current?.contains(event.target as Node))setExportOpen(false);};
    document.addEventListener("pointerdown",close);return ()=>document.removeEventListener("pointerdown",close);
  },[exportOpen]);
  const date = new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "long",
  }).format(new Date());
  return (
    <div
      className="admin-shell"
      data-testid="admin-shell"
      data-collapsed={collapsed && !compact}
      data-compact={compact}
    >
      <div {...(open ? { inert: "" } : {})}>
        <a className="skip-link" href="#admin-content">
          Skip to workspace content
        </a>
        {!compact && (
          <aside className="shell-sidebar">
            <AdminSidebar
              collapsed={collapsed}
              onToggle={() => setCollapsed((value) => !value)}
            />
          </aside>
        )}
        <div className="shell-main">
          <main className="admin-content" id="admin-content" tabIndex={-1}>
            {compact && (
              <div className="mobile-admin-toolbar">
              <button
                ref={toggle}
                className="shell-icon-button mobile-nav-toggle"
                type="button"
                aria-label="Open navigation"
                aria-expanded={open}
                aria-controls="admin-drawer"
                onClick={() => setOpen(true)}
              >
                <Menu size={21} aria-hidden="true" />
              </button>
              <div className="mobile-page-header" ref={setHeaderTarget} />
              <div ref={exportDock} className="mobile-export-dock" hidden={!mobile||!exportCount}
                onKeyDown={event=>{if(event.key==="Escape"&&exportOpen){event.preventDefault();setExportOpen(false);exportToggle.current?.focus();}}}>
                {exportCount>1&&<button ref={exportToggle} className="btn secondary mobile-export-trigger" aria-label="Export" title="Export" aria-expanded={exportOpen} aria-controls="mobile-export-options" onClick={()=>setExportOpen(value=>!value)}><Download size={18} aria-hidden="true"/><span className="sr-only">Export</span></button>}
                <div id="mobile-export-options" ref={setExportTarget} className={exportCount>1?"mobile-export-options":"mobile-export-single"} hidden={exportCount>1&&!exportOpen}/>
              </div>
              </div>
            )}
            <MobileExportTarget.Provider value={mobile&&compact?exportTarget:null}>
            <MobilePageHeaderTarget.Provider value={compact ? headerTarget : null}>
            <WorkspaceContext.Provider value={true}>
              <Outlet />
            </WorkspaceContext.Provider>
            </MobilePageHeaderTarget.Provider>
            </MobileExportTarget.Provider>
          </main>
          <footer className="admin-foot">
            <span>IRM Cupang</span>
            <span>{date}</span>
          </footer>
        </div>
      </div>
      {compact && open && (
        <AdminDrawer onClose={() => setOpen(false)} returnFocus={toggle} />
      )}
    </div>
  );
}
