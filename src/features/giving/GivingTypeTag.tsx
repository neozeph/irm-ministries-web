import type { GivingType } from "./types";
const classes: Record<GivingType, string> = {
  Tithe: "group-kalalakihan",
  Offering: "group-ywap",
  "Love Gift": "group-kababaihan",
  Pledge: "group-kidz",
};
export function GivingTypeTag({ type }: { type: GivingType }) {
  return <span className={`giving-type ${classes[type]}`}>{type}</span>;
}
