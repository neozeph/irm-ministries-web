import { useState } from "react";
import { expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { fireEvent, render, screen } from "../test/render";
import { Modal } from "./Modal";

function Harness({ busy = false }: { busy?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open editor</button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit record"
        description="Required record fields."
        size="lg"
        busy={busy}
      >
        <input aria-label="Name" />
        <button>Save</button>
      </Modal>
    </>
  );
}
it("labels the dialog, locks scroll, focuses content and restores focus/scroll after Escape", async () => {
  document.body.style.overflow = "auto";
  render(<Harness />);
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Open editor" });
  await user.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "Edit record" });
  expect(dialog).toHaveAccessibleDescription("Required record fields.");
  expect(dialog).toHaveClass("modal-lg");
  expect(screen.getByLabelText("Name")).toHaveFocus();
  expect(document.body.style.overflow).toBe("hidden");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  expect(document.body.style.overflow).toBe("auto");
  document.body.style.overflow = "";
});
it("wraps Tab in both directions and ignores content clicks", async () => {
  render(<Harness />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Open editor" }));
  const save = screen.getByRole("button", { name: "Save" });
  save.focus();
  await user.tab();
  expect(screen.getByRole("button", { name: "Close dialog" })).toHaveFocus();
  await user.tab({ shift: true });
  expect(save).toHaveFocus();
  await user.click(screen.getByLabelText("Name"));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
it("closes through the close button and backdrop, but blocks all dismissal while busy", async () => {
  const close = vi.fn();
  const { rerender } = render(
    <Modal open title="Saving record" onClose={close} busy>
      <input aria-label="Value" />
    </Modal>,
  );
  const dialog = screen.getByRole("dialog");
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  fireEvent.click(dialog, { clientX: -10, clientY: -10 });
  await userEvent.click(screen.getByRole("button", { name: "Close dialog" }));
  expect(close).not.toHaveBeenCalled();
  rerender(
    <Modal open title="Saving record" onClose={close}>
      <input aria-label="Value" />
    </Modal>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Close dialog" }));
  expect(close).toHaveBeenCalledTimes(1);
  fireEvent.click(dialog, { clientX: -10, clientY: -10 });
  expect(close).toHaveBeenCalledTimes(2);
});
