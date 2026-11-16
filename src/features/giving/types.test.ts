import { expect, it } from "vitest";
import { amountMinor, validateGiving } from "./types";
it("validates positive exact peso amounts, types and calendar dates", () => {
  expect(amountMinor("12.30")).toBe(1230);
  for (const value of ["0", "-1", "1.234", "NaN", "1e3", "10000000000"])
    expect(amountMinor(value)).toBeNull();
  expect(
    validateGiving({
      date: "2026-02-30",
      memberId: "",
      serviceId: "",
      type: "Tithe",
      method: "Cash",
      amount: "0",
    }),
  ).toHaveProperty("date");
  expect(
    validateGiving({
      date: "2026-11-11",
      memberId: "",
      serviceId: "",
      type: "Offering",
      method: "Cash",
      amount: "0.01",
    }),
  ).toEqual({});
});
