import { expect, it } from "vitest";
import { manilaVisitorPeriod, countMonthlyVisitors } from "./monthlyVisitors";
const record = (id: string, added_on: string, status="visitor") => ({id,added_on,status});
it("uses Manila midnight and month/year rollovers",()=>{
 expect(manilaVisitorPeriod(new Date("2026-12-31T16:00:00Z"))).toEqual({start:"2027-01-01",today:"2027-01-01"});
 expect(manilaVisitorPeriod(new Date("2026-11-30T15:59:59Z"))).toEqual({start:"2026-11-01",today:"2026-11-30"});
});
it("counts registered visitors from month start through today only",()=>{
 const period={start:"2026-11-01",today:"2026-11-12"};
 expect(countMonthlyVisitors([
 record("a","2026-11-01"),record("a","2026-11-08"),record("b","2026-11-12"),
 record("c","2026-10-31"),record("d","2026-11-13"),record("e","2026-12-01"),
 record("f","2026-11-08","active")
 ],period)).toBe(2);
 expect(countMonthlyVisitors([],period)).toBe(0);
});
