import { useQuery } from "@tanstack/react-query";
import { loaderKey } from "../../hooks/useDemoQuery";
import type { MemberRepository } from "./data/repository.types";
export const memberKeys = {
  all: (repository: MemberRepository) =>
    ["members", loaderKey(repository)] as const,
  list: (repository: MemberRepository) =>
    [...memberKeys.all(repository), "list"] as const,
  detail: (repository: MemberRepository, id: string) =>
    [...memberKeys.all(repository), "detail", id] as const,
};
export function useMembers(
  repository: MemberRepository,
  connected: boolean,
  enabled = true,
) {
  const query = useQuery({
    queryKey: memberKeys.list(repository),
    queryFn: async () => await repository.list(),
    enabled,
  });
  return {
    data: query.data,
    loading: query.isPending,
    refreshing: query.isFetching && !query.isPending,
    error: query.isError
      ? connected
        ? "Members could not be loaded. Your access or connection may have changed."
        : "Demonstration records could not be loaded."
      : undefined,
    retry: () => {
      void query.refetch();
    },
  };
}
export function useMember(repository: MemberRepository, id: string) {
  const query = useQuery({
    queryKey: memberKeys.detail(repository, id),
    queryFn: async () =>
      repository.get
        ? await repository.get(id)
        : ((await repository.list()).find((m) => m.id === id) ?? null),
  });
  return {
    data: query.data,
    loading: query.isPending,
    error: query.isError
      ? "Member details could not be loaded. Check your connection and administrator access."
      : undefined,
    retry: () => {
      void query.refetch();
    },
  };
}
