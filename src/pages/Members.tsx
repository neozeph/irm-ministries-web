import { MembersPage } from "../features/members/MembersPage";
import { useSearchParams } from "react-router-dom";
export function Members() {
  const [params] = useSearchParams();
  return (
    <MembersPage
      key={params.get("group") ?? "all"}
      source="supabase"
      initialGroup={params.get("group") ?? ""}
    />
  );
}
