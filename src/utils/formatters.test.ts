import { expect, it } from "vitest";
import { formatCompactMoney } from "./formatters";
it.each([
 [10000, "₱10K"], [10500, "₱10.5K"], [1270000, "₱1.27M"],
 [1000, "₱1K"], [999, "₱999.00"], [0, "₱0.00"],
])("abbreviates giving of %s pesos as %s", (pesos, expected) => {
 expect(formatCompactMoney(pesos * 100)).toBe(expected);
});
