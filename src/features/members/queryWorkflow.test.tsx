import { expect, it, vi } from "vitest";
import { render, screen } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { useQueryClient } from "@tanstack/react-query";
import { useMembers, memberKeys } from "./useMembers";
import { useMemberMutations } from "./useMemberMutations";
import { clearPrivateCache } from "../../services/queryClient";
import type { MemberRepository } from "./data/repository.types";
import type { Member } from "./types";
const member: Member = {
  id: "test",
  name: "Test Member",
  category: "YWAP",
  status: "active",
  addedOn: "2026-01-01",
};
it("updates list/detail caches after a confirmed mutation and emits feedback", async () => {
  const repository: MemberRepository = {
    list: vi.fn(async () => []),
    save: vi.fn(async () => member),
    setStatus: vi.fn(),
  };
  function Harness() {
    const query = useMembers(repository, true);
    const { save } = useMemberMutations(repository);
    return (
      <>
        <p>
          {query.loading ? "loading" : query.data?.map((m) => m.name).join(",")}
        </p>
        <button
          onClick={() =>
            save.mutate({
              draft: {
                name: member.name,
                category: member.category,
                addedOn: member.addedOn,
              },
            })
          }
        >
          Save
        </button>
      </>
    );
  }
  render(<Harness />);
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Test Member")).toBeInTheDocument();
  expect(
    await screen.findByText("Member saved to Supabase."),
  ).toBeInTheDocument();
});
it("does not restore private cache or toast success when a pre-logout save completes", async () => {
  let finish: (m: Member) => void = () => {};
  const repository: MemberRepository = {
    list: vi.fn(async () => []),
    save: vi.fn(
      () =>
        new Promise<Member>((resolve) => {
          finish = resolve;
        }),
    ),
    setStatus: vi.fn(),
  };
  let cache: ReturnType<typeof useQueryClient>;
  function Harness() {
    cache = useQueryClient();
    const { save } = useMemberMutations(repository);
    return (
      <>
        <button
          onClick={() =>
            save.mutate({
              draft: {
                name: member.name,
                category: member.category,
                addedOn: member.addedOn,
              },
            })
          }
        >
          Save
        </button>
        <button onClick={() => clearPrivateCache(cache)}>Clear account</button>
      </>
    );
  }
  render(<Harness />);
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await userEvent.click(screen.getByRole("button", { name: "Clear account" }));
  finish(member);
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(
    cache!.getQueryData(memberKeys.detail(repository, member.id)),
  ).toBeUndefined();
  expect(
    screen.queryByText("Member saved to Supabase."),
  ).not.toBeInTheDocument();
});
