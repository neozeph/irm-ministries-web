import { expect, it, vi } from "vitest";
import { render, screen, within, waitFor, fireEvent } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { GivingPage } from "./GivingPage";
import type { GivingRecord, GivingRepository, GivingFilters } from "./types";
// Keep November fixtures inside the initial month filter, regardless of today's date.
vi.mock("../members/memberValidation", async importOriginal => ({
  ...await importOriginal<typeof import("../members/memberValidation")>(),
  manilaToday: () => "2026-11-19",
}));
const row: GivingRecord = {
  id: "receipt-1",
  date: "2026-11-11",
  serviceId: "",
  memberId: "",
  giverName: "Anonymous",
  type: "Tithe",
  method: "Cash",
  amount: "100.00",
  updatedAt: "rev1",
};
function repository(rows = [row]): GivingRepository {
  let records = rows.slice();
  return {
    list: vi.fn(async (f: GivingFilters) => {
      const period = records.filter(
        (r) => (!f.from || r.date >= f.from) && (!f.to || r.date <= f.to),
      );
      const found = period.filter((r) =>
        r.giverName.toLowerCase().includes(f.search.toLowerCase()),
      );
      return {
        rows: found.slice((f.page - 1) * f.size, f.page * f.size),
        page: f.page,
        total: found.length,
        summary: {
          total: period.reduce((n, r) => n + Number(r.amount) * 100, 0),
          tithe: 10000,
          offering: 0,
          loveGift: 0,
        },
      };
    }),
    options: vi.fn(async (kind) =>
      kind === "member"
        ? [{ id: "member-1", label: "Ana Santos" }]
        : [
            {
              id: "service-1",
              label: "2026-11-10 · 08:00",
              date: "2026-11-10",
            },
          ],
    ),
    save: vi.fn(async (draft, id) => {
      const saved = {
        ...draft,
        id,
        updatedAt: "rev2",
        giverName: draft.memberId ? "Ana Santos" : "Anonymous",
      };
      records = [...records.filter((r) => r.id !== id), saved];
    }),
    remove: vi.fn(async (id) => {
      records = records.filter((r) => r.id !== id);
    }),
  };
}
it("creates anonymous receipts with required validation, an editable giving date and refreshed totals", async () => {
  const repo = repository([]),
    user = userEvent.setup();
  render(<GivingPage repository={repo} />);
  await screen.findByRole("heading", { name: "No giving records" });
  await user.click(screen.getByRole("button", { name: "Record giving" }));
  const modal = screen.getByRole("dialog");
  await user.click(
    within(modal).getByRole("button", { name: "Record giving" }),
  );
  expect(
    await screen.findByText(/amount greater than zero/),
  ).toBeInTheDocument();
  expect(repo.save).not.toHaveBeenCalled();
  expect(screen.queryByLabelText("Find service")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Service")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Date"),{target:{value:"2026-11-10"}});
  expect(screen.getByLabelText("Date")).not.toHaveAttribute("readonly");
  await user.selectOptions(screen.getByLabelText("Giving Method"), "Cash");
  await user.type(screen.getByLabelText("Amount (₱)"), "100");
  await user.click(
    within(modal).getByRole("button", { name: "Record giving" }),
  );
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
  expect(repo.save).toHaveBeenCalledWith(
    expect.objectContaining({
      memberId: "",
      serviceId: "",
      date: "2026-11-10",
      amount: "100",
    }),
    expect.any(String),
    undefined,
  );
  expect(
    await screen.findByRole("table", { name: "Giving records" }),
  ).toHaveTextContent("Anonymous");
  expect(screen.getByTestId("giving-total")).toHaveTextContent("100.00");
});
it("prepopulates editing, supports a member and confirms deletion before changing data", async () => {
  const repo = repository(),
    user = userEvent.setup();
  render(<GivingPage repository={repo} />);
  await screen.findByRole("table");
  await user.click(
    screen.getByRole("button", { name: /Edit Anonymous giving/ }),
  );
  expect(screen.getByLabelText("Amount (₱)")).toHaveValue("100.00");
  await screen.findByRole("option", { name: "Ana Santos" });
  await user.selectOptions(screen.getByLabelText("Giver"), "member-1");
  await user.selectOptions(screen.getByLabelText("Type"), "Love Gift");
  await user.click(screen.getByRole("button", { name: "Save giving" }));
  await screen.findByRole("button", { name: /Delete Ana Santos giving/ });
  expect(repo.save).toHaveBeenCalledWith(
    expect.objectContaining({ memberId: "member-1", type: "Love Gift" }),
    row.id,
    "rev1",
  );
  await user.click(
    screen.getByRole("button", { name: /Delete Ana Santos giving/ }),
  );
  expect(repo.remove).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(repo.remove).not.toHaveBeenCalled();
  await user.click(
    screen.getByRole("button", { name: /Delete Ana Santos giving/ }),
  );
  await user.click(screen.getByRole("button", { name: "Delete giving" }));
  await screen.findByRole("heading", { name: "No giving records" });
  expect(repo.remove).toHaveBeenCalledWith(row.id, "rev2");
  expect(screen.getByTestId("giving-total")).toHaveTextContent("0.00");
});
it("queries server pages, resets name/date filters and keeps date summaries independent of search", async () => {
  const repo = repository(
      Array.from({ length: 12 }, (_, i) => ({
        ...row,
        id: "r" + i,
        giverName: i ? "Anonymous" : "Ana Santos",
      })),
    ),
    user = userEvent.setup();
  render(<GivingPage repository={repo} />);
  await screen.findByText("Page 1 of 2");
  await user.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("Page 2 of 2");
  await user.type(screen.getByLabelText("Search giver"), "Ana");
  await screen.findByText("Page 1 of 1");
  expect(screen.getByTestId("giving-total")).toHaveTextContent("1,200.00");
  fireEvent.change(screen.getByLabelText("From date"), {
    target: { value: "2026-12-01" },
  });
  expect(screen.getByRole("alert")).toHaveTextContent("valid date range");
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  await waitFor(() =>
    expect(repo.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, from: "", to: "", search: "" }),
    ),
  );
});
it("keeps failed writes in the modal, hides raw errors and blocks duplicate pending submissions", async () => {
  const repo = repository(),
    user = userEvent.setup();
  let reject!: (reason: Error) => void;
  repo.save = vi.fn(
    () =>
      new Promise<void>((_resolve, r) => {
        reject = r;
      }),
  );
  render(<GivingPage repository={repo} />);
  await screen.findByRole("table");
  await user.click(
    screen.getByRole("button", { name: /Edit Anonymous giving/ }),
  );
  await user.click(screen.getByRole("button", { name: "Save giving" }));
  expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  await user.keyboard("{Escape}");
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  reject(new Error("private database error"));
  expect(
    await screen.findByText(/Save could not be confirmed/),
  ).toBeInTheDocument();
  expect(screen.queryByText(/private database/)).not.toBeInTheDocument();
  expect(repo.save).toHaveBeenCalledTimes(1);
});
it("reports read failures without fixture fallback", async () => {
  const repo = repository();
  repo.list = vi.fn(async () => {
    throw new Error("private");
  });
  render(<GivingPage repository={repo} />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "could not be loaded",
  );
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

it.each([false,true])("preserves historical links unless the giving date changes: %s",async changeDate=>{
 const repo=repository([{...row,serviceId:"historical-service"}]);
 render(<GivingPage repository={repo}/>);
 await userEvent.click(await screen.findByRole("button",{name:/Edit Anonymous giving/}));
 expect(screen.queryByLabelText("Service")).not.toBeInTheDocument();
 expect(screen.getByLabelText("Date")).not.toHaveAttribute("readonly");
 if(changeDate)fireEvent.change(screen.getByLabelText("Date"),{target:{value:"2026-11-12"}});
 await userEvent.click(screen.getByRole("button",{name:"Save giving"}));
 await waitFor(()=>expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({date:changeDate?"2026-11-12":row.date,serviceId:changeDate?"":"historical-service"}),row.id,"rev1"));
 expect(repo.options).not.toHaveBeenCalledWith("service",expect.anything());
});
it("provides compact metric amounts with type-specific styling and no refresh action",async()=>{
 const repo=repository([{...row,amount:"100000.00"}]);
 render(<GivingPage repository={repo}/>);
 const total=await screen.findByTestId("giving-total");
 expect(total.querySelector(".giving-metric-compact")).toHaveTextContent("100K");
 expect(document.querySelector(".giving-metric-tithe")).toBeInTheDocument();
 expect(screen.queryByRole("button",{name:"Refresh giving"})).not.toBeInTheDocument();
 expect(screen.getByRole("button",{name:"Clear filters"})).toBeInTheDocument();
});

it("retains the saved giver when asynchronous options arrive",async()=>{
 const repo=repository([{...row,memberId:"member-1",giverName:"Ana Santos"}]);
 render(<GivingPage repository={repo}/>);
 await userEvent.click(await screen.findByRole("button",{name:/Edit Ana Santos giving/}));
 await screen.findByRole("option",{name:"Ana Santos"});
 expect(screen.getByLabelText("Giver")).toHaveValue("member-1");
});
