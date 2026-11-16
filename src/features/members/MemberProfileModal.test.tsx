import {expect,it,vi} from "vitest";
import {render,screen} from "../../test/render";
import {MemoryRouter,Routes,Route,useLocation} from "react-router-dom";
import userEvent from "@testing-library/user-event";
import {MemberProfileLink} from "./components/MemberProfileLink";
import {MembersPage} from "./MembersPage";
import {MemberDetailsModal} from "./MemberDetailsModal";
const member={id:"one",name:"Test Ana Santos",category:"YWAP" as const,status:"active" as const,addedOn:"2026-11-12",address:"Fictional address"};
function repository(){return {list:vi.fn(async()=>[member]),get:vi.fn(async()=>member),save:vi.fn(async()=>member),setStatus:vi.fn(async()=>member)};}
function Location(){return <output aria-label="Current path">{useLocation().pathname}</output>;}
it("opens over the existing page and restores focus after viewing and editing",async()=>{
 const repo=repository();
 render(<MemoryRouter initialEntries={["/admin"]}><Location/><h1>Dashboard</h1><MemberProfileLink memberId="one" repository={repo}>View Ana</MemberProfileLink></MemoryRouter>);
 const trigger=screen.getByRole("link",{name:"View Ana"});
 await userEvent.click(trigger);
 expect(await screen.findByRole("heading",{name:member.name})).toBeInTheDocument();
 expect(screen.getByLabelText("Current path")).toHaveTextContent("/admin");
 expect(screen.getByRole("heading",{name:"Dashboard"})).toBeInTheDocument();
 expect(screen.getAllByRole("dialog")).toHaveLength(1);
 await userEvent.click(screen.getByRole("button",{name:"Edit member"}));
 expect(screen.getAllByRole("dialog")).toHaveLength(1);
 expect(screen.getByRole("dialog",{name:"Edit member"})).toBeInTheDocument();
 await userEvent.keyboard("{Escape}");
 expect(screen.getByRole("dialog",{name:"Member details"})).toBeInTheDocument();
 expect(screen.getByRole("button",{name:"Edit member"})).toHaveFocus();
 await userEvent.keyboard("{Escape}");
 expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
 expect(trigger).toHaveFocus();
});
it("keeps direct profile URLs working as a modal over Members",async()=>{
 const repo=repository();
 render(<MemoryRouter initialEntries={["/admin/members/one"]}><Location/><Routes><Route path="/admin/members/:memberId" element={<MembersPage source="supabase" repository={repo}/>}/><Route path="/admin/members" element={<MembersPage source="supabase" repository={repo}/>}/></Routes></MemoryRouter>);
 expect(await screen.findByRole("dialog",{name:"Member details"})).toBeInTheDocument();
 expect(await screen.findByRole("table",{name:"Members"})).toBeInTheDocument();
 await userEvent.click(screen.getByRole("button",{name:"Close dialog"}));
 expect(screen.getByLabelText("Current path")).toHaveTextContent(/^\/admin\/members$/);
 expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("allows retrying failed profile reads inside the dialog",async()=>{
 const repo=repository();repo.get.mockRejectedValueOnce(new Error("Offline"));
 render(<MemberDetailsModal id="one" repository={repo} onClose={vi.fn()}/>);
 await userEvent.click(await screen.findByRole("button",{name:"Retry"}));
 expect(await screen.findByRole("heading",{name:member.name})).toBeInTheDocument();
});

it("opens from a double-clicked row or keyboard without using the action menu",async()=>{
 const repo=repository();
 render(<MemoryRouter><MembersPage source="supabase" repository={repo}/></MemoryRouter>);
 const name=await screen.findByText(member.name);
 const row=name.closest("tr")!;
 await userEvent.dblClick(name);
 expect(await screen.findByRole("dialog",{name:"Member details"})).toBeInTheDocument();
 await userEvent.keyboard("{Escape}");
 expect(row).toHaveFocus();
 await userEvent.keyboard("{Enter}");
 expect(await screen.findByRole("dialog",{name:"Member details"})).toBeInTheDocument();
});
