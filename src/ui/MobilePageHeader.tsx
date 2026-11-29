import { createContext } from "react";

// Compact layouts place the real page heading beside navigation and actions.
export const MobilePageHeaderTarget = createContext<HTMLElement | null>(null);
