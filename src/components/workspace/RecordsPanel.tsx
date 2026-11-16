import { useId } from "react";
import { Download, Search, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { EmptyState } from "../../ui/EmptyState";
import { Button } from "../../ui/Button";

export function RecordsPanel({ title, icon, emptyTitle, exportable = false }: {
  title: string; icon: LucideIcon; emptyTitle: string; exportable?: boolean;
}) {
  const descriptionId = useId();
  return <section className="panel table" aria-label={title}>
    <div className="table-top">
      <div><h2>{title}</h2><p id={descriptionId}>Search, filters, and exports will be available when records are connected.</p></div>
      <div className="table-tools">
        <div className="search"><Search size={15} aria-hidden="true" /><input
          aria-label={"Search " + title.toLowerCase()} placeholder="Search unavailable"
          disabled aria-describedby={descriptionId} /></div>
        <Button variant="quiet" disabled aria-describedby={descriptionId}><SlidersHorizontal size={14} aria-hidden="true" />Filter</Button>
        {exportable && <Button variant="quiet" disabled aria-describedby={descriptionId}><Download size={14} aria-hidden="true" />Export</Button>}
      </div>
    </div>
    <EmptyState icon={icon} title={emptyTitle}>Records are unavailable in this preview. No church information is stored here.</EmptyState>
  </section>;
}
