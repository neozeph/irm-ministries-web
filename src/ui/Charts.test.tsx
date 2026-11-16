import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, renderHook, act } from "../test/render";
import { BarChart, LineChart, PieChart, chartScale, useReducedChartMotion } from "./Charts";

// Supply browser measurements, retaining the real Recharts plots and interactions.
beforeEach(() => {
 vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({width:800,height:360,top:0,left:0,right:800,bottom:360,x:0,y:0,toJSON(){}});
 vi.stubGlobal("ResizeObserver", class {
  constructor(private callback: ResizeObserverCallback) {}
  observe(target: Element) { this.callback([{target,contentRect:target.getBoundingClientRect()} as ResizeObserverEntry],this as unknown as ResizeObserver); }
  unobserve() {} disconnect() {}
 });
});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
it("renders flat bars with integer ticks and no permanent attendance values", async () => {
 expect(chartScale([3,17])).toBe(20);
 const {container}=render(<BarChart label="Attendance" data={[{label:"Nov 8, 2026",value:17}]} />);
 expect(await screen.findByText("Members attended")).toBeInTheDocument();
 expect(container.querySelector(".recharts-bar")).toBeInTheDocument();
 expect(container.querySelector(".chart-bar")).toBeNull();
 expect(screen.queryByText("17")).not.toBeInTheDocument();
});
it("renders a dedicated attendance empty state without a chart", () => {
 const {container}=render(<BarChart label="Attendance" data={[]} />);
 expect(screen.getByRole("heading", {name:"No Services Held Yet"})).toBeInTheDocument();
 expect(container.querySelector(".recharts-wrapper")).toBeNull();
});
it("keeps zero giving months on the axis and hides permanent amounts", async () => {
 const {container}=render(<LineChart label="Giving" data={[{label:"Oct 2026",value:0},{label:"Nov 2026",value:1234}]} />);
 expect(await screen.findByText("Oct",{selector:"tspan"})).toBeInTheDocument();
 expect(screen.getByText("Nov",{selector:"tspan"})).toBeInTheDocument();
 expect(container.querySelector(".line-values")).toBeNull();
 expect(container.querySelector("linearGradient")).toBeInTheDocument();
 expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
 const chart=container.querySelector('svg[role="application"]')!;
 fireEvent.focus(chart);
 expect(await screen.findByRole("tooltip")).toHaveTextContent("Oct 2026");
 fireEvent.keyDown(chart,{key:"ArrowRight"});
 expect(await screen.findByRole("tooltip")).toHaveTextContent("1,234.00");
});
it("explains a zero-giving period",()=>{
 render(<LineChart label="Giving" data={[{label:"Nov 2026",value:0}]} />);
 expect(screen.getByText("No giving recorded in this period.")).toBeInTheDocument();
});

it("responds to reduced-motion preference changes",()=>{
 let matches=true;
 let listener=()=>{};
 vi.spyOn(window,"matchMedia").mockImplementation(query=>({media:query,get matches(){return matches;},addEventListener:(_event: string,fn:()=>void)=>{listener=fn;},removeEventListener:vi.fn()} as unknown as MediaQueryList));
 const {result}=renderHook(()=>useReducedChartMotion());
 expect(result.current).toBe(true);
 act(()=>{matches=false;listener();});
 expect(result.current).toBe(false);
});

it("limits pie legends to nonzero categories and exposes currency on focus",async()=>{
 render(<PieChart label="Giving by Method" data={[{label:"Cash",value:200000},{label:"GCash",value:0}]}/>);
 expect(screen.queryByText("GCash")).not.toBeInTheDocument();
 fireEvent.focus(screen.getByRole("button",{name:/Cash:/}));
 expect(await screen.findByRole("tooltip")).toHaveTextContent("200,000.00");
});
