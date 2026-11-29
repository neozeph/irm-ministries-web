import { MobileExportAction } from "./MobileExportAction";
import { useEffect, useId, useRef, useState } from "react";
import { Download, FileSpreadsheet, FileText, ChevronDown } from "lucide-react";
import { Button } from "./Button";
import { useQueryClient } from "@tanstack/react-query";
import { privateCacheEpoch } from "../services/queryClient";
export function ExportDropdown({
  onExport,
  disabled = false,
  label = "Export",
}: {
  onExport: (format: "csv" | "pdf", allowed: () => boolean) => Promise<void>;
  disabled?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const id = useId(),
    client = useQueryClient();
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const run = async (format: "csv" | "pdf") => {
    if (busy) return;
    setBusy(true);
    setOpen(false);
    setError("");
    const epoch = privateCacheEpoch(client);
    try {
      await onExport(format, () => epoch === privateCacheEpoch(client));
    } catch {
      if (epoch === privateCacheEpoch(client))
        setError("Export failed. Check your connection and retry.");
    } finally {
      setBusy(false);
      setTimeout(() => trigger.current?.focus(), 0);
    }
  };
  return (
    <MobileExportAction>
    <div className="export-control" ref={root}>
      <Button
        className="export-trigger"
        aria-label={busy ? `Exporting ${label}` : label}
        title={label}
        ref={trigger}
        variant="secondary"
        disabled={disabled}
        loading={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Download size={16} aria-hidden="true" />
        <span className="export-label">{label}</span>
        <ChevronDown className="export-chevron" size={14} aria-hidden="true" />
      </Button>
      {open && (
        <div
          id={id}
          role="menu"
          aria-label={label}
          className="export-menu"
          onKeyDown={(e) => {
            const items = Array.from(
              root.current!.querySelectorAll<HTMLButtonElement>(
                "[role=menuitem]",
              ),
            );
            const index = items.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            if (e.key === "Escape") {
              setOpen(false);
              trigger.current?.focus();
            }
            if (e.key === "Tab") setOpen(false);
            if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
              e.preventDefault();
              items[
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? items.length - 1
                    : (index +
                        (e.key === "ArrowDown" ? 1 : -1) +
                        items.length) %
                      items.length
              ].focus();
            }
          }}
        >
          <button
            type="button"
            role="menuitem"
            autoFocus
            onClick={() => void run("csv")}
          >
            <FileSpreadsheet size={16} />
            Export as CSV
          </button>
          <button type="button" role="menuitem" onClick={() => void run("pdf")}>
            <FileText size={16} />
            Export as PDF
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
    </MobileExportAction>
  );
}
