import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { loaderKey } from "../../hooks/useDemoQuery";
import { privateCacheEpoch } from "../../services/queryClient";
import type { AccountCommand, AccountFilters, UsersRepository } from "./types";
export function useUsers(repository: UsersRepository, filters: AccountFilters) {
  const client = useQueryClient();
  const key = ["admin-accounts", loaderKey(repository)];
  const query = useQuery({ queryKey: [...key, filters], queryFn: () => repository.list(filters) });
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  async function command(value: AccountCommand) {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    const epoch = privateCacheEpoch(client);
    try {
      const result = await repository.command(value);
      if (epoch !== privateCacheEpoch(client)) return;
      await client.invalidateQueries({ queryKey: key });
      if (epoch !== privateCacheEpoch(client)) return;
      return result;
    } finally { lock.current = false; setBusy(false); }
  }
  return { query, command, busy };
}
