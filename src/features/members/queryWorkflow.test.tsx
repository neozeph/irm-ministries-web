import { expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "../../test/render";
import userEvent from "@testing-library/user-event";
import { useQueryClient, useQuery } from "@tanstack/react-query";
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

it.each(['save','status','remove'])('008 refreshes cached groups after confirmed member %s',async operation=>{
 let count=0;
 const repository:MemberRepository={list:async()=>[],save:async()=>{count++;return member;},setStatus:async()=>{count++;return member;},remove:async()=>{count++;}};
 function Harness(){
  const summary=useQuery({queryKey:['member-groups','invalidation-test'],queryFn:async()=>count,staleTime:Infinity});
  const changes=useMemberMutations(repository);
  return <><p>Group total: {summary.data}</p><button onClick={()=>{
   if(operation==='save')changes.save.mutate({draft:{name:member.name,category:member.category,addedOn:member.addedOn}});
   else if(operation==='status')changes.updateStatus.mutate({id:member.id,status:'archived'});
   else changes.remove.mutate({id:member.id});
  }}>Change member</button></>;
 }
 render(<Harness/>);expect(await screen.findByText('Group total: 0')).toBeInTheDocument();
 await userEvent.click(screen.getByRole('button',{name:'Change member'}));
 expect(await screen.findByText('Group total: 1')).toBeInTheDocument();
});

it.each(['save','status','remove'])('012 refreshes dashboard/report and Giving selector caches after confirmed %s',async operation=>{
 let version=0;const repository:MemberRepository={list:async()=>[],save:async()=>{version++;return member;},setStatus:async()=>{version++;return member;},remove:async()=>{version++;}};
 function Harness(){
  const dashboard=useQuery({queryKey:['church-analytics','dashboard','test'],queryFn:async()=>version,staleTime:Infinity});
  const report=useQuery({queryKey:['church-analytics','report','test','2020-11-01',1],queryFn:async()=>version,staleTime:Infinity});
  const selector=useQuery({queryKey:['giving-options','test','member',''],queryFn:async()=>version,staleTime:Infinity});
  const changes=useMemberMutations(repository);
  return <><p>Dashboard version: {dashboard.data}</p><p>Report version: {report.data}</p><p>Selector version: {selector.data}</p><button onClick={()=>{
   if(operation==='save')changes.save.mutate({draft:{name:member.name,category:member.category,addedOn:member.addedOn}});
   else if(operation==='status')changes.updateStatus.mutate({id:member.id,status:'archived'});
   else changes.remove.mutate({id:member.id});
  }}>Change member</button></>;
 }
 render(<Harness/>);expect(await screen.findByText('Dashboard version: 0')).toBeInTheDocument();expect(await screen.findByText('Report version: 0')).toBeInTheDocument();expect(await screen.findByText('Selector version: 0')).toBeInTheDocument();
 await userEvent.click(screen.getByRole('button',{name:'Change member'}));
 expect(await screen.findByText('Dashboard version: 1')).toBeInTheDocument();expect(await screen.findByText('Report version: 1')).toBeInTheDocument();expect(await screen.findByText('Selector version: 1')).toBeInTheDocument();
});

it.each(['status','remove'])('012 ignores late %s success after the private cache is cleared',async operation=>{
 let finish!:(value:Member)=>void;const pending=new Promise<Member>(resolve=>{finish=resolve;});
 const repository:MemberRepository={list:async()=>[],save:async()=>member,setStatus:()=>pending,remove:async()=>{await pending;}};
 let cache!:ReturnType<typeof useQueryClient>;
 function Harness(){cache=useQueryClient();const changes=useMemberMutations(repository);
  return <><button disabled={changes.busy} onClick={()=>{
   cache.setQueryData(['church-analytics','dashboard','late'],{members:1});cache.setQueryData(['giving-options','late','member',''],[{id:member.id}]);
   if(operation==='status')changes.updateStatus.mutate({id:member.id,status:'archived'});else changes.remove.mutate({id:member.id});
  }}>Start member change</button><button onClick={()=>clearPrivateCache(cache)}>Clear private cache</button></>;
 }
 render(<Harness/>);await userEvent.click(screen.getByRole('button',{name:'Start member change'}));await userEvent.click(screen.getByRole('button',{name:'Clear private cache'}));
 await act(async()=>{finish(member);await pending;});await waitFor(()=>expect(screen.getByRole('button',{name:'Start member change'})).toBeEnabled());
 expect(cache.getQueryCache().findAll({queryKey:['church-analytics']})).toEqual([]);expect(cache.getQueryCache().findAll({queryKey:['giving-options']})).toEqual([]);
 expect(screen.queryByText('Member restored.')).not.toBeInTheDocument();expect(screen.queryByText('Member deleted.')).not.toBeInTheDocument();
});
