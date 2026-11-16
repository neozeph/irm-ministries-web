import { Button } from "./Button";
export function Pagination({
  page,
  total,
  pageSize,
  onPage,
  label = "Records",
  busy = false,
  controls,
}: {
  page: number;
  total: number;
  pageSize: number;
  onPage: (page: number) => void;
  label?: string;
  busy?: boolean;
  controls?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav className="table-pagination" aria-label={`${label} pagination`}>
      <p role="status">
        {total ? (page - 1) * pageSize + 1 : 0}–
        {Math.min(page * pageSize, total)} of {total}
      </p>
      <div>
        <Button
          variant="quiet"
          aria-label="Previous page"
          aria-controls={controls}
          disabled={busy || page <= 1}
          onClick={() => onPage(Math.max(1, page - 1))}
        >
          Previous
        </Button>
        <span>
          Page {page} of {pages}
        </span>
        <Button
          variant="quiet"
          aria-label="Next page"
          aria-controls={controls}
          disabled={busy || page >= pages}
          onClick={() => onPage(Math.min(pages, page + 1))}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
