import { expect, it } from "vitest";
import { memberInitials, membersCsv } from "./memberPresentation";
it("uses first and surname initials with safe single-name and Unicode handling", () => {
  expect(memberInitials("  Ana Maria Santos ")).toBe("AS");
  expect(memberInitials("Voltaire")).toBe("V");
  expect(memberInitials("Éva Ångström")).toBe("ÉÅ");
});
it("exports actual fields with CSV escaping, CRLF and formula protection", () => {
  const csv = membersCsv([
    {
      id: "private-id",
      name: 'Ana "A", Santos',
      category: "YWAP",
      status: "inactive",
      addedOn: "2026-11-11",
      contactNumber: "+639123456789",
      address: "=HYPERLINK(test)\nStreet",
    },
  ]);
  expect(csv).toContain('"Ana ""A"", Santos"');
  expect(csv).toContain('"\'+639123456789"');
  expect(csv).toContain('"\'=HYPERLINK(test)\nStreet"');
  expect(csv).toContain("\r\n");
  expect(csv).not.toContain("private-id");
});
