import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { loaderKey } from "../../utils/loaderKey";
import { privateCacheEpoch } from "../../services/queryClient";
import type {
  AttendanceRepository,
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
      void client.invalidateQueries({
        queryKey: attendanceKeys.services(repository),
      });
      void client.invalidateQueries({ queryKey: ["church-analytics"] });
      toast.success("Service created.");
    },
  });
}

export function useDeleteService(repository: AttendanceRepository) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repository.deleteService(id),
    retry: false,
    gcTime: 0,
    onMutate: () => ({ epoch: privateCacheEpoch(client) }),
    onSuccess: async (_result, id, context) => {
      if (context.epoch !== privateCacheEpoch(client)) return;
      await client.cancelQueries({ queryKey: attendanceKeys.root(repository) });
      if (context.epoch !== privateCacheEpoch(client)) return;
      client.removeQueries({ queryKey: attendanceKeys.records(repository, id) });
      client.setQueryData(attendanceKeys.service(repository, id), null);
      void client.invalidateQueries({ queryKey: attendanceKeys.services(repository) });
      void client.invalidateQueries({ queryKey: ["church-analytics"] });
      toast.success("Service deleted.");
    },
  });
}
