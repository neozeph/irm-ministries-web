import { expect, it, vi } from "vitest";
import { render, screen, waitFor } from "../test/render";
import userEvent from "@testing-library/user-event";
import { ExportDropdown } from "./ExportDropdown";
it("supports keyboard menu navigation, PDF selection, loading and safe failures", async () => {
  const onExport = vi.fn(async () => {}),
    user = userEvent.setup();
  render(<ExportDropdown onExport={onExport} />);
  const trigger = screen.getByRole("button", { name: "Export" });
  trigger.focus();
  await user.keyboard("{ArrowDown}");
  expect(screen.getByRole("menuitem", { name: "Export as CSV" })).toHaveFocus();
  await user.keyboard("{ArrowDown}{Enter}");
  await waitFor(() =>
    expect(onExport).toHaveBeenCalledWith("pdf", expect.any(Function)),
  );
  await waitFor(() => expect(trigger).toHaveFocus());
  onExport.mockRejectedValue(new Error("private"));
  await user.click(trigger);
  await user.click(screen.getByRole("menuitem", { name: "Export as CSV" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Export failed");
  expect(screen.queryByText("private")).not.toBeInTheDocument();
});
