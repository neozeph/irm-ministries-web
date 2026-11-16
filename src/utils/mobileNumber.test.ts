import { expect, it } from "vitest";
import { formatMobile, mobileDigits, validMobile } from "./mobileNumber";
it("formats partial mobile input and normalizes only supported separators", () => {
  expect(formatMobile("09123456789")).toBe("0912-345-6789");
  expect(formatMobile("09123")).toBe("0912-3");
  expect(mobileDigits("0912-345-6789")).toBe("09123456789");
  expect(validMobile("0912-345-6789")).toBe(true);
  for (const value of [
    "08123456789",
    "09123",
    "091234567890",
    "09ab3456789",
    "+639123456789",
  ])
    expect(validMobile(value)).toBe(false);
});
