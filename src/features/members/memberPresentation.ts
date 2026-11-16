import type { Member } from "./types";
export function memberInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (
    [words[0], ...(words.length > 1 ? [words[words.length - 1]] : [])]
      .map((word) => Array.from(word ?? "")[0] ?? "")
      .join("")
      .toLocaleUpperCase() || "?"
  );
}
const cell = (value: string) => {
  const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
};
export function membersCsv(members: Member[]) {
  return (
    "\uFEFF" +
    [
      ["Name", "Group", "Contact Number", "Address", "Status", "Date Added"],
      ...members.map((m) => [
        m.name,
        m.category,
        m.contactNumber ?? "",
        m.address ?? "",
        m.status,
        m.addedOn,
      ]),
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n") +
    "\r\n"
  );
}
export function downloadMembersCsv(members: Member[], date: string) {
  const url = URL.createObjectURL(
    new Blob([membersCsv(members)], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `irm-members-${date}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
