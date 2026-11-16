import { expect, it, vi } from "vitest";
import { render, screen } from "../test/render";
import userEvent from "@testing-library/user-event";
import { Users } from "lucide-react";
import { Button } from "./Button";
import { TextField } from "./TextField";
import { EmptyState } from "./EmptyState";
it("disables loading actions and exposes busy state", async () => {
  const action = vi.fn();
  render(
    <Button loading variant="destructive" onClick={action}>
      Delete
    </Button>,
  );
  const button = screen.getByRole("button");
  expect(button).toHaveClass("destructive");
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute("aria-busy", "true");
  await userEvent.click(button);
  expect(action).not.toHaveBeenCalled();
});
it("associates field labels, helper text, and validation errors", () => {
  render(
    <TextField
      label="Name"
      hint="Use a fictional name"
      error="Name is required"
    />,
  );
  const field = screen.getByRole("textbox", { name: "Name" });
  expect(field).toHaveAttribute("aria-invalid", "true");
  expect(field).toHaveAccessibleDescription(
    "Use a fictional name Name is required",
  );
});
it("shows an honest empty state", () => {
  render(
    <EmptyState icon={Users} title="No matches">
      Try another search.
    </EmptyState>,
  );
  expect(
    screen.getByRole("heading", { name: "No matches" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Try another search.")).toBeInTheDocument();
});
