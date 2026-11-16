import { QueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { forgetAccessCheck } from "./adminAccess";
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30000, retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}
const epochs = new WeakMap<QueryClient, number>();
export function privateCacheEpoch(client: QueryClient) {
  return epochs.get(client) ?? 0;
}
export function clearPrivateCache(client: QueryClient) {
  forgetAccessCheck();
  epochs.set(client, privateCacheEpoch(client) + 1);
  void client.cancelQueries();
  client.clear();
  toast.remove();
}
