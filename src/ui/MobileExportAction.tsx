import {createContext,useContext,type ReactNode} from "react";
import {createPortal} from "react-dom";
export const MobileExportTarget = createContext<HTMLElement|null>(null);
export function MobileExportAction({children}:{children:ReactNode}){
 const target=useContext(MobileExportTarget);
 return target?createPortal(children,target):<>{children}</>;
}
