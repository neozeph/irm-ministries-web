import { expect, it, vi } from "vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { act, fireEvent, render, screen, within, waitFor } from "../../test/render";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { clearPrivateCache } from "../../services/queryClient";
import { attendanceKeys, useCreateService, useDeleteService } from "./useServices";
import { useAttendanceUpdates } from "./useServiceAttendance";
import { AttendancePage } from "./AttendancePage";
import { ServiceAttendancePage } from "./ServiceAttendancePage";
import type {
  AttendanceRepository,
  ChurchService,
  ServiceAttendance,
} from "./serviceTypes";
import type { Member } from "../members/types";
const members: Member[] = [
  {
    id: "m1",
    name: "Test Ana",
    category: "YWAP",
    status: "active",
    addedOn: "2026-01-01",
  },
  {
    id: "m2",
    name: "Test Ben",
    category: "Kidz",
    status: "inactive",
    addedOn: "2026-01-01",
  },
  {
    id: "m3",
    name: "Test Cam",
    category: "YMO",
    status: "archived",
    addedOn: "2026-01-01",
  },
  {
    id: "m4",
    name: "Test Dan",
    category: "Kalalakihan",
    status: "visitor",
    addedOn: "2026-01-01",
  },
];
function setup(initial = "/admin/attendance", empty = false) {
  let services: ChurchService[] = empty
    ? []
    : [
        {
          id: "s1",
          date: "2026-11-11",
          time: "08:00",
          createdAt: "now",
          presentCount: 0,
        },
        {
          id: "s2",
          date: "2026-11-12",
          time: "09:00",
          createdAt: "now",
          presentCount: 0,
        },
      ];
  let records: ServiceAttendance[] = [];
  const repo: AttendanceRepository = {
    rosterPage: vi.fn(async (serviceId, filters) => {
      const matches = members.filter(m => m.name.toLowerCase().includes(filters.search.trim().toLowerCase()) && (!filters.group || m.category === filters.group));
      const page = Math.min(filters.page, Math.max(1, Math.ceil(matches.length / filters.size)));
      const current = matches.slice((page - 1) * filters.size, page * filters.size);
      return { members: current, records: records.filter(r => r.serviceId === serviceId && current.some(m => m.id === r.memberId)),
        total: matches.length, page, memberTotal: members.length, presentTotal: records.filter(r => r.serviceId === serviceId && r.isPresent).length };
    }),
    page: vi.fn(async (requested,size,range) => {
      const matches=services.filter(service=>!range || (service.date>=range.from && service.date<=range.to))
        .sort((a,b)=>b.date.localeCompare(a.date)||b.time.localeCompare(a.time)||a.id.localeCompare(b.id));
      const page=Math.min(requested,Math.max(1,Math.ceil(matches.length/size)));
      return {rows:matches.slice((page-1)*size,page*size).map(service=>({...service,presentCount:records.filter(record=>record.serviceId===service.id&&record.isPresent).length})),total:matches.length,page,memberTotal:members.length};
    }),
    getService: vi.fn(async (id) => services.find((s) => s.id === id) ?? null),
    deleteService: vi.fn(async (id: string) => { services = services.filter(s => s.id !== id); records = records.filter(r => r.serviceId !== id); }),
    createService: vi.fn(async (draft) => {
      const service = {
        ...draft,
        id: "created",
        createdAt: "now",
        presentCount: 0,
      };
      services = [...services, service];
      return service;
    }),
    setPresent: vi.fn(async (serviceId, memberId, isPresent) => {
      const saved = {
        id:
          records.find(
            (r) => r.serviceId === serviceId && r.memberId === memberId,
          )?.id ?? "r" + records.length,
        serviceId,
        memberId,
        isPresent,
        updatedAt: "now",
      };
      records = [
        ...records.filter(
          (r) => r.serviceId !== serviceId || r.memberId !== memberId,
        ),
        saved,
      ];
      return saved;
    }),
  };
  render(
    <MemoryRouter
      initialEntries={[initial]}
    >
      <Routes>
        <Route
          path="/admin/attendance"
          element={
            <AttendancePage
              repository={repo}
            />
          }
        />
        <Route
          path="/admin/attendance/:serviceId"
          element={
            <ServiceAttendancePage
              repository={repo}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  return { repo, snapshot: () => records };
}
it("lists services most recent first, opens details and shows every member initially absent", async () => {
  setup();
  const table = await screen.findByRole("table", { name: "Services" });
  expect(within(table).getAllByRole("row")[1]).toHaveTextContent(
    "Nov 12, 2026",
  );
  expect(within(table).getAllByRole("row")[1]).toHaveTextContent("0 / 4");
  await userEvent.click(
    screen.getByRole("link", { name: "Open service 2026-11-12 09:00" }),
  );
  await screen.findByRole("list", { name: "Service attendance" });
  expect(screen.getAllByRole("checkbox")).toHaveLength(4);
  for (const checkbox of screen.getAllByRole("checkbox"))
    expect(checkbox).not.toBeChecked();
  expect(screen.queryByText("m1")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /Correct/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Back to Services" }),
  ).toHaveAttribute("href", "/admin/attendance");
});
it("creates a Date/Time-only service after required validation and refreshes its list", async () => {
  const { repo } = setup("/admin/attendance", true);
  await screen.findByRole("heading", { name: "No services yet" });
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Create Service" }));
  const dialog = screen.getByRole("dialog", { name: "Create Service" });
  fireEvent.change(within(dialog).getByLabelText("Date"), {
    target: { value: "" },
  });
  await user.click(
    within(dialog).getByRole("button", { name: "Create Service" }),
  );
  expect(
    await within(dialog).findByText("Service date is required."),
  ).toBeInTheDocument();
  expect(
    within(dialog).getByText("Service time is required."),
  ).toBeInTheDocument();
  expect(repo.createService).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText("Date"), {
    target: { value: "2026-11-13" },
  });
  fireEvent.change(within(dialog).getByLabelText("Time"), {
    target: { value: "10:30" },
  });
  expect(within(dialog).queryAllByRole("textbox")).toHaveLength(0);
  await user.click(
    within(dialog).getByRole("button", { name: "Create Service" }),
  );
  expect(
    await screen.findByRole("link", { name: "Open service 2026-11-13 10:30" }),
  ).toBeInTheDocument();
  expect(repo.createService).toHaveBeenCalledWith({
    date: "2026-11-13",
    time: "10:30",
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("checks/unchecks persisted attendance and keeps services independent", async () => {
  const { repo, snapshot } = setup("/admin/attendance/s1");
  const checkbox = await screen.findByRole("checkbox", {
    name: "Present: Test Ana",
  });
  await userEvent.click(checkbox);
  await waitFor(() => expect(checkbox).toBeChecked());
  expect(snapshot()).toHaveLength(1);
  expect(repo.setPresent).toHaveBeenLastCalledWith("s1", "m1", true);
  await userEvent.click(checkbox);
  await waitFor(() => expect(checkbox).not.toBeChecked());
  expect(snapshot()).toHaveLength(1);
  await userEvent.click(checkbox);
  await waitFor(() => expect(checkbox).toBeChecked());
  await userEvent.click(screen.getByRole("link", { name: "Back to Services" }));
  await userEvent.click(
    await screen.findByRole("link", { name: "Open service 2026-11-12 09:00" }),
  );
  expect(
    await screen.findByRole("checkbox", { name: "Present: Test Ana" }),
  ).not.toBeChecked();
  expect(
    snapshot().filter((r) => r.serviceId === "s1" && r.isPresent),
  ).toHaveLength(1);
});
it("keeps the last confirmed value during a save, disables duplicate row submissions and shows safe failures", async () => {
  const { repo } = setup("/admin/attendance/s1");
  const checkbox = await screen.findByRole("checkbox", {
    name: "Present: Test Ana",
  });
  let reject!: (error: Error) => void;
  vi.mocked(repo.setPresent).mockImplementationOnce(
    () =>
      new Promise((_, fail) => {
        reject = fail;
      }),
  );
  await userEvent.click(checkbox);
  expect(checkbox).toBeDisabled();
  expect(checkbox).not.toBeChecked();
  expect(checkbox.closest("li")).toHaveClass("is-saving");
  expect(screen.getByText("Saving attendance for Test Ana")).toHaveClass("sr-only");
  await userEvent.click(checkbox);
  expect(repo.setPresent).toHaveBeenCalledTimes(1);
  reject(new Error("private backend diagnostic"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /Save could not be confirmed/,
  );
  expect(
    screen.queryByText("private backend diagnostic"),
  ).not.toBeInTheDocument();
  expect(checkbox).not.toBeChecked();
  expect(checkbox).toBeEnabled();
  await userEvent.click(checkbox);
  await waitFor(() => expect(checkbox).toBeChecked());
});
it("filters members by name and group without changing service totals", async () => {
  setup("/admin/attendance/s1");
  await screen.findByRole("list", { name: "Service attendance" });
  await userEvent.selectOptions(screen.getByLabelText("Group"), "Kidz");
  expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  expect(
    screen.getByRole("checkbox", { name: "Present: Test Ben" }),
  ).toBeInTheDocument();
  expect(screen.getByText("0 present / 4 members")).toBeInTheDocument();
  await userEvent.type(screen.getByRole("searchbox"), "not found");
  expect(
    await screen.findByRole("heading", { name: "No matching members" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Reset filters" }));
  await waitFor(() => expect(screen.getAllByRole("checkbox")).toHaveLength(4));
});
it("does not show unchecked members as authoritative when attendance loading fails", async () => {
  const { repo } = setup("/admin/attendance/s1");
  vi.mocked(repo.rosterPage).mockRejectedValueOnce(new Error("denied"));
  expect(
    await screen.findByText(/Attendance could not be loaded/),
  ).toBeInTheDocument();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(
    await screen.findByRole("checkbox", { name: "Present: Test Ana" }),
  ).not.toBeChecked();
});
it("shows a safe not-found service without inventing attendance", async () => {
  setup("/admin/attendance/missing");
  expect(
    await screen.findByRole("heading", { name: "Service not found" }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
});
it("blocks repeated service submission/dismissal while saving and retains fields on a safe failure", async () => {
  const { repo } = setup();
  await screen.findByRole("table", { name: "Services" });
  let reject!: (error: Error) => void;
  vi.mocked(repo.createService).mockImplementationOnce(
    () =>
      new Promise((_, fail) => {
        reject = fail;
      }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Create Service" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Time"), {
    target: { value: "08:00" },
  });
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Create Service" }),
  );
  expect(
    within(dialog).getByRole("button", { name: "Please wait..." }),
  ).toBeDisabled();
  await userEvent.keyboard("{Escape}");
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(repo.createService).toHaveBeenCalledTimes(1);
  reject(new Error("private diagnostic"));
  expect(
    await within(dialog).findByText(/Service creation could not be confirmed/),
  ).toBeInTheDocument();
  expect(within(dialog).getByLabelText("Time")).toHaveValue("08:00");
  expect(screen.queryByText("private diagnostic")).not.toBeInTheDocument();
});
it("does not restore attendance cache or success feedback after an account-cache clear", async () => {
  let finish!: (record: ServiceAttendance) => void;
  const repo: AttendanceRepository = {
    rosterPage: vi.fn(),
    page: vi.fn(),
    getService: vi.fn(),
    deleteService: vi.fn(),
    createService: vi.fn(),
    setPresent: vi.fn(
      () =>
        new Promise<ServiceAttendance>((resolve) => {
          finish = resolve;
        }),
    ),
  };
  let cache!: ReturnType<typeof useQueryClient>;
  function Harness() {
    cache = useQueryClient();
    const updates = useAttendanceUpdates(repo, "s1");
    return (
      <>
        <button
          disabled={updates.saving.has("m1")}
          onClick={() => {
            cache.setQueryData(attendanceKeys.records(repo, "s1"), []);
            void updates.save("m1", true);
          }}
        >
          Save test attendance
        </button>
        <button onClick={() => clearPrivateCache(cache)}>
          Clear private cache
        </button>
      </>
    );
  }
  render(<Harness />);
  await userEvent.click(
    screen.getByRole("button", { name: "Save test attendance" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Clear private cache" }),
  );
  finish({
    id: "r1",
    serviceId: "s1",
    memberId: "m1",
    isPresent: true,
    updatedAt: "now",
  });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Save test attendance" }),
    ).toBeEnabled(),
  );
  expect(
    cache.getQueryData(attendanceKeys.records(repo, "s1")),
  ).toBeUndefined();
  expect(screen.queryByText("Attendance saved.")).not.toBeInTheDocument();
});

it("filters service dates and navigates on row double click",async()=>{
 setup();
 await screen.findByRole("table",{name:"Services"});
 expect(screen.queryByRole("button",{name:"Refresh services"})).not.toBeInTheDocument();
 expect(screen.queryByRole("note")).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText("Year"),{target:{value:"2025"}});
 expect(await screen.findByRole("heading",{name:"No services in this period"})).toBeInTheDocument();
 fireEvent.change(screen.getByLabelText("Year"),{target:{value:"2026"}});
 await userEvent.selectOptions(screen.getByLabelText("Month"),"10");
 expect(screen.getByRole("heading",{name:"No services in this period"})).toBeInTheDocument();
 await userEvent.selectOptions(screen.getByLabelText("Month"),"11");
 const table=screen.getByRole("table",{name:"Services"});
 expect(within(table).getAllByRole("columnheader")).toHaveLength(3);
 await userEvent.dblClick(within(table).getAllByRole("row")[1].querySelector("th")!);
 expect(await screen.findByRole("heading",{name:"Sunday Service"})).toBeInTheDocument();
 expect(screen.getByText(/9:00 AM/)).toBeInTheDocument();
 expect(screen.queryByRole("button",{name:"Refresh attendance"})).not.toBeInTheDocument();
 expect(document.querySelector(".attendance-person .group-tag")).toBeNull();
 expect(screen.getByRole("navigation",{name:"Service navigation"})).toContainElement(screen.getByRole("button",{name:"Export"}));
});

const cacheService:ChurchService={id:'cache-service',date:'2020-11-08',time:'08:00',createdAt:'now',presentCount:0};
function cacheRepository(createService:AttendanceRepository['createService']):AttendanceRepository {
 return {deleteService:vi.fn(),page:vi.fn(),rosterPage:vi.fn(),getService:vi.fn(),createService,setPresent:vi.fn()};
}
it('013 refreshes cached dashboard/report queries after confirmed service creation',async()=>{
 let version=0;const repo=cacheRepository(async()=>{version++;return cacheService;});
 function Harness(){
  const dashboard=useQuery({queryKey:['church-analytics','dashboard','service-test'],queryFn:async()=>version,staleTime:Infinity});
  const report=useQuery({queryKey:['church-analytics','report','service-test','2020-11-01',1],queryFn:async()=>version,staleTime:Infinity});
  const create=useCreateService(repo);return <><p>Dashboard version: {dashboard.data}</p><p>Report version: {report.data}</p><button onClick={()=>create.mutate({date:cacheService.date,time:cacheService.time})}>Create test service</button></>;
 }
 render(<Harness/>);await screen.findByText('Dashboard version: 0');await screen.findByText('Report version: 0');await userEvent.click(screen.getByRole('button',{name:'Create test service'}));
 expect(await screen.findByText('Dashboard version: 1')).toBeInTheDocument();expect(await screen.findByText('Report version: 1')).toBeInTheDocument();
});
it('013 does not refetch analytics after failed service creation',async()=>{
 const load=vi.fn(async()=>0),repo=cacheRepository(async()=>{throw Error('Fictional service failure');});
 function Harness(){const summary=useQuery({queryKey:['church-analytics','dashboard','failure'],queryFn:load,staleTime:Infinity});const create=useCreateService(repo);
  return <><p>Summary version: {summary.data}</p><button onClick={()=>create.mutate({date:cacheService.date,time:cacheService.time})}>Create failing service</button>{create.isError&&<p>Creation failed</p>}</>;
 }
 render(<Harness/>);await screen.findByText('Summary version: 0');await userEvent.click(screen.getByRole('button',{name:'Create failing service'}));await screen.findByText('Creation failed');expect(load).toHaveBeenCalledTimes(1);
});
it('013 ignores late service creation after clearing the private cache',async()=>{
 let finish!:(service:ChurchService)=>void;const pending=new Promise<ChurchService>(resolve=>{finish=resolve;}),repo=cacheRepository(()=>pending);let cache!:ReturnType<typeof useQueryClient>;
 function Harness(){cache=useQueryClient();const create=useCreateService(repo);return <><button disabled={create.isPending} onClick={()=>{cache.setQueryData(['church-analytics','dashboard','late-service'],{members:0});create.mutate({date:cacheService.date,time:cacheService.time});}}>Start service creation</button><button onClick={()=>clearPrivateCache(cache)}>Clear service session</button></>;}
 render(<Harness/>);await userEvent.click(screen.getByRole('button',{name:'Start service creation'}));await userEvent.click(screen.getByRole('button',{name:'Clear service session'}));
 await act(async()=>{finish(cacheService);await pending;});await waitFor(()=>expect(screen.getByRole('button',{name:'Start service creation'})).toBeEnabled());
 expect(cache.getQueryData(attendanceKeys.service(repo,cacheService.id))).toBeUndefined();expect(cache.getQueryCache().findAll({queryKey:['church-analytics']})).toEqual([]);expect(screen.queryByText('Service created.')).not.toBeInTheDocument();
});

it("requires confirmation, allows cancellation, and returns to services after deletion", async () => {
 const {repo} = setup("/admin/attendance/s1");
 await screen.findByRole("button", {name:"Delete service"});
 await userEvent.click(screen.getByRole("button", {name:"Delete service"}));
 const dialog = screen.getByRole("dialog");
 expect(within(dialog).getByText(/all its attendance records/)).toBeInTheDocument();
 await userEvent.click(within(dialog).getByRole("button", {name:"Cancel"}));
 expect(repo.deleteService).not.toHaveBeenCalled();
 await userEvent.click(screen.getByRole("button", {name:"Delete service"}));
 await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", {name:"Delete service"}));
 await waitFor(()=>expect(repo.deleteService).toHaveBeenCalledWith("s1"));
 await screen.findByText("Service deleted.");
 expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("refreshes cached reports and dashboard after deleting a service", async () => {
 let version=0;
 const repo=cacheRepository(vi.fn()); repo.deleteService=vi.fn(async()=>{version++;});
 function Harness(){
  const dashboard=useQuery({queryKey:["church-analytics","dashboard","delete-test"],queryFn:async()=>version,staleTime:Infinity});
  const report=useQuery({queryKey:["church-analytics","report","delete-test"],queryFn:async()=>version,staleTime:Infinity});
  const deletion=useDeleteService(repo);
  return <><p>Dashboard: {dashboard.data}</p><p>Report: {report.data}</p><button onClick={()=>deletion.mutate("s1")}>Confirm deletion</button></>;
 }
 render(<Harness/>);await screen.findByText("Dashboard: 0");await screen.findByText("Report: 0");
 await userEvent.click(screen.getByRole("button",{name:"Confirm deletion"}));
 await screen.findByText("Dashboard: 1");await screen.findByText("Report: 1");
});

it("keeps deletion errors visible and does not leave the service after failure", async () => {
 const {repo}=setup("/admin/attendance/s1");
 vi.mocked(repo.deleteService).mockRejectedValueOnce(new Error("This service has giving records. Reassign or remove them before deleting the service."));
 await userEvent.click(await screen.findByRole("button",{name:"Delete service"}));
 await userEvent.click(within(screen.getByRole("dialog")).getByRole("button",{name:"Delete service"}));
 expect(await screen.findByRole("alert")).toHaveTextContent("This service has giving records.");
 expect(screen.getByRole("dialog")).toBeInTheDocument();
});
