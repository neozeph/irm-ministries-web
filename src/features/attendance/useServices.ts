import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { loaderKey } from "../../hooks/useDemoQuery";
import { privateCacheEpoch } from "../../services/queryClient";
import type {
  AttendanceRepository,
  ChurchService,
  ServiceDraft,
} from "./serviceTypes";
export const attendanceKeys = {
  root: (repository: AttendanceRepository) =>
    ["service-attendance", loaderKey(repository)] as const,
  services: (repository: AttendanceRepository) =>
    [...attendanceKeys.root(repository), "services"] as const,
  service: (repository: AttendanceRepository, id: string) =>
    [...attendanceKeys.root(repository), "service", id] as const,
  records: (repository: AttendanceRepository, id: string) =>
    [...attendanceKeys.root(repository), "records", id] as const,
};
export function useServices(repository: AttendanceRepository, enabled = true) {
  const query = useQuery({
    queryKey: attendanceKeys.services(repository),
    queryFn: () => repository.listServices(),
    enabled,
  });
  return {
    data: query.data
      ?.slice()
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          b.time.localeCompare(a.time) ||
          a.id.localeCompare(b.id),
      ),
    loading: query.isPending,
    refreshing: query.isFetching && !query.isPending,
    error: query.isError
      ? "Services could not be loaded. Check your connection and administrator access."
      : undefined,
    retry: () => {
      void query.refetch();
    },
  };
}
export function useCreateService(repository: AttendanceRepository) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (draft: ServiceDraft) => repository.createService(draft),
    retry: false,
    gcTime: 0,
    onMutate: async () => {
      const epoch = privateCacheEpoch(client);
      await client.cancelQueries({
        queryKey: attendanceKeys.services(repository),
      });
      return { epoch };
    },
    onSuccess: (service, _draft, context) => {
      if (context.epoch !== privateCacheEpoch(client)) return;
      client.setQueryData(
        attendanceKeys.service(repository, service.id),
        service,
      );
      client.setQueryData<ChurchService[]>(
        attendanceKeys.services(repository),
        (current) =>
          current
            ? [...current.filter((s) => s.id !== service.id), service]
            : undefined,
      );
      void client.invalidateQueries({
        queryKey: attendanceKeys.services(repository),
      });
      toast.success("Service created.");
    },
  });
}
