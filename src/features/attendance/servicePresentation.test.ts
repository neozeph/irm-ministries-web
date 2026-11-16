import {expect,it} from "vitest";
import {serviceDateRange,formatServiceTime} from "./servicePresentation";
it("builds inclusive month/year ranges, including leap years",()=>{
 expect(serviceDateRange("02","2028")).toEqual({from:"2028-02-01",to:"2028-02-29"});
 expect(serviceDateRange("","2026")).toEqual({from:"2026-01-01",to:"2026-12-31"});
 expect(serviceDateRange("12","2026")).toEqual({from:"2026-12-01",to:"2026-12-31"});
 expect(serviceDateRange("","")).toBeUndefined();
 expect(serviceDateRange("","20")).toBeUndefined();
});
it.each([["00:00","12:00 AM"],["08:05","8:05 AM"],["12:00","12:00 PM"],["18:30:00","6:30 PM"]])("formats %s as %s",(time,expected)=>expect(formatServiceTime(time)).toBe(expected));
