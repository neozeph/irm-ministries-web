import { expect, it, vi } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "../../test/render";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { ChurchDashboard } from "../dashboard/ChurchDashboard";
import { ChurchReportsPage, reportSheet } from "./ChurchReportsPage";
import type {
  AnalyticsRepository,
  ChurchReport,
  ChurchDashboard as DashboardData,
} from "./analyticsTypes";
const church = {
  id: true,
  church_name: "IRM Ministries - Cupang",
  pastor: "Approved Pastor",
  address: "Cupang, Pandi, Bulacan",
  updated_at: "rev",
};
const report: ChurchReport = {
  month: "2026-11-01",
  church,
  totalGiving: 123.45,
  averageAttendance: 2,
  newMembers: 3,
  servicesHeld: 2,
  weeklyGiving: [{label:"1 Nov 2026",value:123.45}],
  byType: [{ label: "Tithe", value: 123.45 }],
  byMethod: [{ label: "GCash", value: 123.45 }],
  services: [{ id: "s", date: "2026-11-01", time: "08:00", count: 2 }],
  topAttendees: [{ id: "m", name: "Ana Santos", group: "YWAP", count: 2 }],
  attendeeTotal: 1,
  attendeePage: 1,
};
const data: DashboardData = {
  date: "2026-11-11",
  church,
  members: 6,
  activeMembers: 5,
  monthlyVisitors: 3,
  weekAttendance: 2,
  latestSunday: { id: "s", date: "2026-11-08", time: "08:00", count: 2, records: 3 },
  attendanceChange: 1,
  monthGiving: 123.45,
  lastMonthGiving: 100,
  recentMembers: [
    { id: "m", name: "Ana Santos", group: "YWAP", status: "visitor", date: "2026-11-01" },
  ],
  attendanceTrend: report.services,
  givingTrend: [{ label: "Nov 2026", value: 123.45 }],
};
it("paginates large attendee rankings without dropping later members and resets on month change", async () => {
  const attendees = Array.from({length:21},(_,i)=>({id:`fictional-${i}`,name:`Fictional Rank ${i+1}`,group:"YWAP" as const,count:1}));
  const repo: AnalyticsRepository = { dashboard:vi.fn(),report:vi.fn(async(month,page=1)=>({...report,month,topAttendees:attendees.slice((page-1)*10,page*10),attendeeTotal:21,attendeePage:page})) };
  render(<ChurchReportsPage repository={repo}/>);
  const region=await screen.findByRole("region",{name:"Faithful attendees table"});
  expect(within(region).getAllByRole("row")).toHaveLength(11);
  const pagination=screen.getByRole("navigation",{name:"Faithful attendees pagination"});
  await userEvent.click(within(pagination).getByRole("button",{name:"Next page"}));
  expect(await screen.findByText("Fictional Rank 11")).toBeInTheDocument();
  await userEvent.click(within(screen.getByRole("navigation",{name:"Faithful attendees pagination"})).getByRole("button",{name:"Next page"}));
  expect(await screen.findByText("Fictional Rank 21")).toBeInTheDocument();
  expect(within(screen.getByRole("region",{name:"Faithful attendees table"})).getAllByRole("row")).toHaveLength(2);
  fireEvent.change(screen.getByLabelText("Month"),{target:{value:"01"}});
  expect(await screen.findByText("Fictional Rank 1")).toBeInTheDocument();
});
it("shows real repository dashboard values, bounded trends and opens the existing member modal", async () => {
  const repo: AnalyticsRepository = {
    dashboard: vi.fn(async () => data),
    report: vi.fn(),
  };
  render(
    <MemoryRouter>
      <ChurchDashboard
        repository={repo}
        memberRepository={{ list: vi.fn(), save: vi.fn(), setStatus: vi.fn() }}
      />
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { name: church.church_name });
  expect(screen.getByText("5 Active")).toBeInTheDocument();
  expect(screen.getByText("visitor")).toBeInTheDocument();
  expect(document.querySelector(".recent-member-list .group-tag")).toBeNull();
  expect(screen.getByText("1 more than previous service")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Take Attendance" })).toHaveAttribute(
    "href",
    "/admin/attendance",
  );
  expect(screen.getByRole("link", { name: /Ana Santos/ })).toHaveAttribute(
    "href",
    "/admin/members/m",
  );
  await userEvent.click(screen.getByRole("button", { name: "Add Member" }));
  expect(
    screen.getByRole("dialog", { name: "Add member" }),
  ).toBeInTheDocument();
});
it("changes report period, displays fourth metric and builds data-based PDF sections", async () => {
  const repo: AnalyticsRepository = {
    dashboard: vi.fn(),
    report: vi.fn(async () => report),
  };
  render(<ChurchReportsPage repository={repo} />);
  await screen.findByRole("heading", { name: "Faithful Attendees" });
  expect(screen.getByText("Services Held")).toBeInTheDocument();
  expect(screen.getByText("2 / 2")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Month"), { target: { value: "01" } });
  await waitFor(() =>
    expect(repo.report).toHaveBeenLastCalledWith("2026-01-01", 1),
  );
  const pdf = reportSheet(report);
  expect(pdf.summary).toContain("Services Held: 2");
  expect(pdf.charts?.map((c) => c.title)).toEqual([
    "Giving by Type",
    "Giving by Method",
    "Weekly Giving",
    "Attendance per Service",
  ]);
  expect(pdf.rows).toEqual([]);
  expect(pdf.headers).toEqual([]);
  expect(pdf.tableTitle).toBeUndefined();
  expect(pdf.tables?.find(t=>t.title==="Faithful Attendees")?.rows).toEqual([["Ana Santos","YWAP",2]]);
  expect(pdf.filename).toBe("irm-monthly-report-2026-11");
});

it.each([
 { latestSunday: null, weekAttendance: null, label: "no completed services", value: "—" },
 { latestSunday: {id:"s",date:"2026-11-08",time:"08:00",count:0,records:0}, weekAttendance:0, label:"service without attendance records", value:"0" }
])("hides unavailable attendance comparisons: $label", async ({label: _label, value, ...state}) => {
 const repo: AnalyticsRepository={dashboard:async()=>({...data,...state,attendanceTrend:[]}), report:vi.fn()};
 render(<MemoryRouter><ChurchDashboard repository={repo} /></MemoryRouter>);
 await screen.findByRole("heading", {name: church.church_name});
 const metric = screen.getByRole("link", {name:"Sunday Attendance"}).closest(".dashboard-stat")!;
 expect(metric.querySelector("dd")).toHaveTextContent(value);
 expect(metric.querySelector(".metric-trend")).toBeNull();
 expect(await screen.findByRole("heading",{name:"No Services Held Yet"})).toBeInTheDocument();
});
it("renders ten recent member links through the shared avatar", async()=>{
 const recentMembers=Array.from({length:10},(_,i)=>({...data.recentMembers[0],id:String(i),name:"Member "+i}));
 const repo:AnalyticsRepository={dashboard:async()=>({...data,recentMembers}),report:vi.fn()};
 const {container}=render(<MemoryRouter><ChurchDashboard repository={repo}/></MemoryRouter>);
 await screen.findByText("Member 9");
 expect(container.querySelectorAll(".recent-member-list .member-avatar")).toHaveLength(10);
});
