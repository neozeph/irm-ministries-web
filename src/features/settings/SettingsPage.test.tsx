import { expect, it, vi } from "vitest";
import { render, screen, waitFor } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { SettingsPage } from "./SettingsPage";
import { parseBackup, type ChurchBackup } from "./backup";
import type { SettingsRepository } from "../../services/apiSettings";
const profile = {
  id: true,
  church_name: "IRM Ministries - Cupang",
  pastor: "Test Pastor",
  address: "Cupang, Pandi, Bulacan",
  updated_at: "revision",
};
const backup: ChurchBackup = {
  format: "irm-church-backup",
  version: 1,
  exportedAt: "2026-11-11T00:00:00Z",
  church: { ...profile, updated_at: "2026-11-11T00:00:00Z" },
  groups: [],
  members: [],
  services: [],
  attendance: [],
  giving: [],
};
const counts = {
  members: { new: 0, existing: 0, conflicts: 0 },
  services: { new: 0, existing: 0, conflicts: 0 },
  attendance: { new: 0, existing: 0, conflicts: 0 },
  giving: { new: 0, existing: 0, conflicts: 0 },
};
function repo(): SettingsRepository {
  return {
    load: vi.fn(async () => profile),
    save: vi.fn(async () => {}),
    backup: vi.fn(async () => backup),
    preview: vi.fn(async () => counts),
    restore: vi.fn(async () => {}),
    erase: vi.fn(async () => {}),
  };
}
it("loads and validates a revision-aware church profile", async () => {
  const r = repo(),
    user = userEvent.setup();
  render(<SettingsPage repository={r} />);
  await screen.findByDisplayValue(profile.address);
  await user.clear(screen.getByLabelText("Resident Pastor"));
  await user.click(screen.getByRole("button", { name: "Save profile" }));
  expect(
    await screen.findByText("Enter the pastor’s name."),
  ).toBeInTheDocument();
  expect(r.save).not.toHaveBeenCalled();
  await user.type(screen.getByLabelText("Resident Pastor"), "New Pastor");
  await user.click(screen.getByRole("button", { name: "Save profile" }));
  await waitFor(() =>
    expect(r.save).toHaveBeenCalledWith(
      { ...profile, pastor: "New Pastor" },
    ),
  );
  expect(r.save).toHaveBeenCalledTimes(1);
  expect(await screen.findByText("Church profile saved.")).toBeInTheDocument();
});
it("recommends backup, requires exact typed erase confirmation and cancellation is safe", async () => {
  const r = repo(),
    user = userEvent.setup();
  render(<SettingsPage repository={r} />);
  await screen.findByRole("button", { name: "Erase All Records" });
  await user.click(screen.getByRole("button", { name: "Erase All Records" }));
  expect(
    screen.getByText(/Download a backup before proceeding/),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Erase records" })).toBeDisabled();
  await user.type(screen.getByLabelText(/Type ERASE CHURCH RECORDS/), "erase");
  expect(screen.getByRole("button", { name: "Erase records" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(r.erase).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Erase All Records" }));
  await user.type(
    screen.getByLabelText(/Type ERASE CHURCH RECORDS/),
    "ERASE CHURCH RECORDS",
  );
  await user.click(screen.getByRole("button", { name: "Erase records" }));
  await waitFor(() =>
    expect(r.erase).toHaveBeenCalledWith("ERASE CHURCH RECORDS"),
  );
});
it("previews merge restore and requires explicit confirmation before backend execution", async () => {
  const r = repo(),
    user = userEvent.setup();
  render(<SettingsPage repository={r} />);
  await screen.findByRole("button", { name: "Restore from Backup" });
  const file = new File([JSON.stringify(backup)], "backup.json", {
    type: "application/json",
  });
  Object.defineProperty(file, "text", {
    value: async () => JSON.stringify(backup),
  });
  await user.upload(screen.getByLabelText("Choose backup file"), file);
  await screen.findByRole("dialog", { name: "Restore backup preview" });
  expect(r.restore).not.toHaveBeenCalled();
  expect(
    screen.getByText(/Existing records are never overwritten/),
  ).toBeInTheDocument();
  await user.type(
    screen.getByLabelText(/Type RESTORE CHURCH BACKUP/),
    "RESTORE CHURCH BACKUP",
  );
  await user.click(screen.getByRole("button", { name: "Restore backup" }));
  await waitFor(() =>
    expect(r.restore).toHaveBeenCalledWith(
      backup,
      "RESTORE CHURCH BACKUP",
      false,
      "revision",
    ),
  );
});
it("rejects unknown versions and credential-bearing backup fields", () => {
  expect(parseBackup(JSON.stringify(backup))).toMatchObject({ version: 1 });
  expect(() =>
    parseBackup(JSON.stringify({ ...backup, version: 2 })),
  ).toThrow();
  expect(() =>
    parseBackup(JSON.stringify({ ...backup, auth: { token: "not-real" } })),
  ).toThrow();
});

it("shows failed erase feedback once in a visible toast after closing confirmation", async () => {
 const r=repo();vi.mocked(r.erase).mockRejectedValueOnce(new Error("private server detail"));
 render(<SettingsPage repository={r}/>);
 await userEvent.click(await screen.findByRole("button",{name:"Erase All Records"}));
 await userEvent.type(screen.getByLabelText(/Type ERASE CHURCH RECORDS/),"ERASE CHURCH RECORDS");
 await userEvent.click(screen.getByRole("button",{name:"Erase records"}));
 const feedback=await screen.findByText("Operation could not be confirmed. Refresh and check saved records before retrying.");
 expect(feedback.closest(".app-toast")).not.toBeNull();
 expect(screen.getAllByText(feedback.textContent!)).toHaveLength(1);
 expect(screen.queryByRole("dialog",{name:"Erase church records?"})).not.toBeInTheDocument();
 expect(screen.queryByText("private server detail")).not.toBeInTheDocument();
});
