import { useEffect, useId, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart as RechartsBarChart, CartesianGrid,
  ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, Cell, PieChart as RechartsPieChart,
} from "recharts";
import { ClipboardCheck } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { formatMoney } from "../utils/formatters";

export interface ChartDatum { label: string; value: number }
export function chartScale(values: number[]) {
  const max = Math.max(1, ...values);
  const step = Math.max(1, 10 ** Math.floor(Math.log10(max / 4)));
  return Math.max(4, Math.ceil(max / (step * 4)) * step * 4);
}
export function useReducedChartMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}
function ChartTooltip({active, datum, money}: {active?: boolean; datum?: ChartDatum; money?: boolean}) {
  if (!active || !datum) return null;
  return <div className="workspace-chart-tooltip" role="tooltip">
    <strong>{datum.label}</strong>
    <span>{money ? formatMoney(Math.round(datum.value * 100)) : `${datum.value} members attended`}</span>
  </div>;
}
const currencyTick = (value: number) => new Intl.NumberFormat("en-PH", {
  style: "currency", currency: "PHP", notation: "compact", maximumFractionDigits: 1,
}).format(value);
const axisStyle = { fill: "var(--muted)", fontSize: 11 };

export function BarChart({data, money = false, horizontal = false, label}: {
  data: ChartDatum[]; money?: boolean; horizontal?: boolean; label: string;
}) {
  const reduced = useReducedChartMotion();
  const max = chartScale(data.map(d => d.value));
  const text = (v: number) => money ? formatMoney(Math.round(v * 100)) : String(v);
  if (!data.length) return <EmptyState icon={ClipboardCheck} title="No Services Held Yet">
    There are currently no attendance records to display. Attendance trends will appear once a service has been recorded.
  </EmptyState>;
  // Report breakdowns keep their existing compact horizontal presentation.
  if (horizontal) return <div className="horizontal-chart" role="group" aria-label={label}>
    {data.map((d, i) => <div key={d.label + i} className="chart-entry" tabIndex={0} aria-label={`${d.label}: ${text(d.value)}`}>
      <span className="chart-label">{d.label}</span>
      <div className="chart-track"><span className="chart-bar" style={{width: `${d.value / max * 100}%`}} /></div>
      <strong>{text(d.value)}</strong>
      <span className="chart-tooltip" role="tooltip">{d.label}: {text(d.value)}</span>
    </div>)}
  </div>;
  return <div className="workspace-chart attendance-trend-chart" role="group" aria-label={label}>
    <p className="axis-title">Members attended</p>
    <div className="workspace-chart-plot">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <RechartsBarChart data={data} accessibilityLayer margin={{top: 12, right: 8, bottom: 8, left: 0}} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} minTickGap={20} tickMargin={12}
            tickFormatter={(value: string) => value.replace(/,?\s\d{4}$/, "")} />
          <YAxis width={36} domain={[0, max]} ticks={[0, max / 4, max / 2, max * .75, max]} allowDecimals={false} tick={axisStyle} tickLine={false} axisLine={false} />
          <Tooltip cursor={{fill: "var(--sand)", opacity: .5}} isAnimationActive={false} allowEscapeViewBox={{y: true}}
            content={props => <ChartTooltip active={props.active} datum={props.payload?.[0]?.payload as ChartDatum | undefined} />} />
          <Bar dataKey="value" name="Members attended" fill="var(--green)" maxBarSize={42}
            isAnimationActive={!reduced} animationBegin={0} animationDuration={650} animationEasing="ease-out" />
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  </div>;
}
export function LineChart({data, label}: {data: ChartDatum[]; label: string}) {
  const gradient = useId().replace(/:/g, "");
  const reduced = useReducedChartMotion();
  const max = chartScale(data.map(d => d.value));
  return <div className="workspace-chart giving-trend-chart" role="group" aria-label={label}>
    <p className="axis-title">Giving amount (PHP)</p>
    {!data.some(d => d.value > 0) && <p className="field-hint">No giving recorded in this period.</p>}
    <div className="workspace-chart-plot">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={data} accessibilityLayer margin={{top: 12, right: 14, bottom: 8, left: 0}}>
          <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--green)" stopOpacity={.28} />
            <stop offset="100%" stopColor="var(--green)" stopOpacity={.02} />
          </linearGradient></defs>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} tickMargin={12} interval={0}
            tickFormatter={(value: string) => value.split(" ")[0]} padding={{left: 8, right: 8}} />
          <YAxis width={62} domain={[0, max]} ticks={[0, max / 4, max / 2, max * .75, max]}
            tick={axisStyle} tickFormatter={currencyTick} tickLine={false} axisLine={false} />
          <Tooltip isAnimationActive={false} allowEscapeViewBox={{y: true}} cursor={{stroke: "var(--muted)", strokeDasharray: "3 3"}}
            content={props => <ChartTooltip active={props.active} datum={props.payload?.[0]?.payload as ChartDatum | undefined} money />} />
          <Area type="monotone" dataKey="value" name="Giving" stroke="var(--green)" strokeWidth={3} fill={`url(#${gradient})`}
            dot={{r: 4, strokeWidth: 2, fill: "var(--surface)", stroke: "var(--green)"}}
            activeDot={{r: 6, fill: "var(--green)", stroke: "var(--surface)", strokeWidth: 2}}
            isAnimationActive={!reduced} animationBegin={0} animationDuration={650} animationEasing="ease-out" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  </div>;
}

const pieColors:Record<string,string>={Tithe:"var(--group-blue-text)",Offering:"var(--green)","Love Gift":"var(--group-red-text)",Pledge:"var(--group-violet-text)",Cash:"var(--green)",GCash:"var(--group-blue-text)","Bank Transfer":"var(--group-yellow-text)",Check:"var(--group-violet-text)"};
export function PieChart({data,label}:{data:ChartDatum[];label:string}){
 const reduced=useReducedChartMotion();
 const [selected,setSelected]=useState<ChartDatum>();
 const positive=data.filter(datum=>datum.value>0);
 if(!positive.length)return <EmptyState icon={ClipboardCheck} title="No giving in this period">Giving breakdowns appear when giving is recorded.</EmptyState>;
 return <div className="giving-pie-chart" role="group" aria-label={label}>
  <div className="pie-chart-plot"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
   <RechartsPieChart accessibilityLayer>
    <Pie data={positive} dataKey="value" nameKey="label" innerRadius="55%" outerRadius="85%" paddingAngle={2} isAnimationActive={!reduced} animationDuration={650}>
     {positive.map(datum=><Cell key={datum.label} fill={pieColors[datum.label]??"var(--muted)"} stroke="var(--surface)" strokeWidth={2}/>)}
    </Pie>
    <Tooltip isAnimationActive={false} content={props=><ChartTooltip active={props.active} datum={props.payload?.[0]?.payload as ChartDatum|undefined} money/>}/>
   </RechartsPieChart>
  </ResponsiveContainer></div>
  <ul className="pie-legend" aria-label={`${label} legend`}>
   {positive.map(datum=><li key={datum.label}><button type="button" onFocus={()=>setSelected(datum)} onBlur={()=>setSelected(undefined)} onMouseEnter={()=>setSelected(datum)} onMouseLeave={()=>setSelected(undefined)} aria-label={`${datum.label}: ${formatMoney(Math.round(datum.value*100))}`}><span className="pie-legend-swatch" style={{background:pieColors[datum.label]??"var(--muted)"}}/>{datum.label}</button></li>)}
  </ul>
  {selected&&<div className="pie-legend-tooltip"><ChartTooltip active datum={selected} money/></div>}
 </div>;
}
