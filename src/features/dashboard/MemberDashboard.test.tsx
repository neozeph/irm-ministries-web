import { expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "../../test/render";
import { MemberDashboard } from "./MemberDashboard";
import type { MemberRepository } from "../members/data/repository.types";
import type { Member } from "../members/types";
import { MembershipReportsPage } from "../reports/MembershipReportsPage";
import { useMemberMutations } from "../members/useMemberMutations";

const members: Member[] = [
  {
    id: "one",
    name: "Fictional Ana",
    category: "Kababaihan",
    status: "active",
    addedOn: "2026-11-01",
  },
  {
    id: "two",
    name: "Fictional Ben",
    category: "Kalalakihan",
    status: "archived",
    addedOn: "2026-10-31",
  },
  {
    id: "three",
    name: "Fictional Cam",
    category: "YWAP",
    status: "active",
    addedOn: "2026-11-02",
  },
];
function repository(list = vi.fn(async () => members)): MemberRepository {
  return { list, save: vi.fn(), setStatus: vi.fn() };
}
function mount(repo: MemberRepository) {
  return render(
    <MemoryRouter
    >
      <MemberDashboard
        repository={repo}
        now={new Date("2026-10-31T16:30:00Z")}
      />
    </MemoryRouter>,
  );
}
it("derives connected membership totals and Manila-month additions without fictional attendance/giving metrics", async () => {
  mount(repository());
  expect(await screen.findByTestId("overview-total")).toHaveTextContent("3");
  expect(screen.getByTestId("overview-active")).toHaveTextContent("2");
  expect(screen.getByTestId("overview-archived")).toHaveTextContent("1");
  expect(screen.getByTestId("overview-added")).toHaveTextContent("2");
  const recent = screen.getByRole("table", { name: "Recently added members" });
  expect(within(recent).getAllByRole("row")[1]).toHaveTextContent(
    "Fictional Cam",
  );
  expect(screen.getByRole("link", { name: "Fictional Ana" })).toHaveAttribute(
    "href",
    "/admin/members/one",
  );
  expect(
    screen.getByRole("table", { name: "Membership by category" }),
  ).toHaveTextContent("Kidz");
  expect(screen.queryByTestId("dashboard-giving")).not.toBeInTheDocument();
  expect(
    screen.getByText(/Attendance is managed separately/),
  ).toBeInTheDocument();
});
it("shows loading and denial without fabricated totals, then retries the authorized repository", async () => {
  let fail!: (reason: Error) => void;
  const list = vi
    .fn<() => Promise<Member[]>>()
    .mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          fail = reject;
        }),
    )
    .mockResolvedValue(members);
  mount(repository(list));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading membership overview",
  );
  expect(screen.queryByTestId("overview-total")).not.toBeInTheDocument();
  fail(new Error("private access detail"));
  expect(
    await screen.findByText(/Members could not be loaded/),
  ).toBeInTheDocument();
  expect(screen.queryByTestId("overview-total")).not.toBeInTheDocument();
  expect(screen.queryByText(/private access detail/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(await screen.findByTestId("overview-total")).toHaveTextContent("3");
});
it("offers the directory instead of fixture activity for an empty database", async () => {
  mount(repository(vi.fn(async () => [])));
  expect(
    await screen.findByRole("heading", { name: "No members yet" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Manage members" })).toHaveAttribute(
    "href",
    "/admin/members",
  );
  expect(screen.getByTestId("overview-total")).toHaveTextContent("0");
});

it("updates dashboard and active report counts together after a confirmed member status change", async () => {
  const repo = repository();
  repo.setStatus = vi.fn(async () => ({
    ...members[0],
    status: "archived" as const,
  }));
  function Action() {
    const mutation = useMemberMutations(repo);
    return (
      <button
        onClick={() =>
          mutation.updateStatus.mutate({
            id: "one",
            status: "archived",
            revision: "test-revision",
          })
        }
      >
        Archive test member
      </button>
    );
  }
  render(
    <MemoryRouter
    >
      <MemberDashboard repository={repo} />
      <MembershipReportsPage repository={repo} />
      <Action />
    </MemoryRouter>,
  );
  expect(await screen.findByTestId("overview-active")).toHaveTextContent("2");
  await userEvent.selectOptions(
    screen.getByLabelText("Member status"),
    "active",
  );
  expect(screen.getByTestId("membership-matches")).toHaveTextContent("2");
  await userEvent.click(
    screen.getByRole("button", { name: "Archive test member" }),
  );
  await screen.findByText("Member archived. You can restore this member.");
  expect(screen.getByTestId("overview-active")).toHaveTextContent("1");
  expect(screen.getByTestId("overview-archived")).toHaveTextContent("2");
  expect(screen.getByTestId("membership-matches")).toHaveTextContent("1");
});
