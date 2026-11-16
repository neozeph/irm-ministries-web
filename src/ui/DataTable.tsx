import { Children, useId, useState, type ReactNode } from "react";
import { Pagination } from "./Pagination";
export function DataTable({
  label,
  headers,
  children,
  pageSize,
  resetKey = "",
}: {
  label: string;
  headers: readonly string[];
  children: ReactNode;
  pageSize?: number;
  resetKey?: string;
}) {
  const id = useId();
  const rows = Children.toArray(children);
  const [position, setPosition] = useState({ key: resetKey, page: 1 });
  const size = pageSize && pageSize > 0 ? pageSize : Math.max(rows.length, 1);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(position.key === resetKey ? position.page : 1, pages);
  const offset = (page - 1) * size;
  const go = (next: number) =>
    setPosition({ key: resetKey, page: Math.max(1, Math.min(next, pages)) });
  return (
    <>
      <div
        className="demo-table-scroll"
        role="region"
        aria-label={label + " scroll area"}
        tabIndex={0}
      >
        <table id={id} className="demo-table" aria-label={label}>
          <thead>
            <tr>
              {headers.map((header) => (
                <th key={header} scope="col">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{rows.slice(offset, offset + size)}</tbody>
        </table>
      </div>
      {pageSize && rows.length > pageSize && (
        <Pagination
          page={page}
          total={rows.length}
          pageSize={size}
          onPage={go}
          label={label}
          controls={id}
        />
      )}
    </>
  );
}
