import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { loaderKey } from "../../hooks/useDemoQuery";
import { privateCacheEpoch } from "../../services/queryClient";
import type { GivingDraft, GivingFilters, GivingRepository } from "./types";
export function useGiving(
  repository: GivingRepository,
  filters: GivingFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ["giving", loaderKey(repository), filters],
    queryFn: () => repository.list(filters),
    enabled,
  });
}
export function useGivingMutations(repository: GivingRepository) {
  const client = useQueryClient();
  const lifecycle = {
    retry: false as const,
    gcTime: 0,
    onMutate: async () => {
      const epoch = privateCacheEpoch(client);
      await client.cancelQueries({ queryKey: ["giving"] });
      return { epoch };
    },
    onSuccess: (
      _data: void,
      _variables: unknown,
      context: { epoch: number },
    ) => {
      if (context.epoch !== privateCacheEpoch(client)) return;
      void client.invalidateQueries({ queryKey: ["giving"] });
      void client.invalidateQueries({ queryKey: ["church-analytics"] });
      toast.success("Giving records updated.");
    },
  };
  const save = useMutation({
    ...lifecycle,
    mutationFn: ({
      draft,
      id,
      revision,
    }: {
      draft: GivingDraft;
      id: string;
      revision?: string;
    }) => repository.save(draft, id, revision),
  });
  const remove = useMutation({
    ...lifecycle,
    mutationFn: ({ id, revision }: { id: string; revision: string }) =>
      repository.remove(id, revision),
  });
  return { save, remove, busy: save.isPending || remove.isPending };
}
