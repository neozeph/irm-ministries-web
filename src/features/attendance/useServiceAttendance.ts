import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { privateCacheEpoch } from "../../services/queryClient";
import { attendanceKeys } from "./useServices";
import type { AttendanceRepository, RosterFilters } from "./serviceTypes";
export function useServiceAttendance(
  repository: AttendanceRepository,
  serviceId: string,
  filters: RosterFilters,
) {
  const service = useQuery({
    queryKey: attendanceKeys.service(repository, serviceId),
    queryFn: () => repository.getService(serviceId),
  });
  const records = useQuery({
    queryKey: [...attendanceKeys.records(repository, serviceId), "page", filters.search, filters.group, filters.page, filters.size],
    queryFn: () => repository.rosterPage(serviceId, filters),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[5] === filters.search && previousQuery.queryKey[6] === filters.group ? previous : undefined,
    enabled: !!service.data,
  });
  return {
    service,
    records,
    retry: () => {
      void service.refetch();
      if (service.data) void records.refetch();
    },
  };
}
export function useAttendanceUpdates(
  repository: AttendanceRepository,
  serviceId: string,
) {
  const client = useQueryClient(),
    pending = useRef(new Set<string>());
  const [saving, setSaving] = useState<Set<string>>(new Set()),
    [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: ({
      memberId,
      isPresent,
    }: {
      memberId: string;
      isPresent: boolean;
    }) => repository.setPresent(serviceId, memberId, isPresent),
    retry: false,
    gcTime: 0,
    onMutate: async () => {
      const epoch = privateCacheEpoch(client);
      await client.cancelQueries({
        queryKey: attendanceKeys.records(repository, serviceId),
      });
      return { epoch };
    },
    onSuccess: (_record, _variables, context) => {
      if (context.epoch !== privateCacheEpoch(client)) return;
      void client.invalidateQueries({ queryKey: attendanceKeys.records(repository, serviceId) });
      void client.invalidateQueries({
        queryKey: attendanceKeys.services(repository),
      });
      void client.invalidateQueries({queryKey:["church-analytics"]});
      toast.success("Attendance saved.");
    },
  });
  const save = async (memberId: string, isPresent: boolean) => {
    if (pending.current.has(memberId)) return;
    pending.current.add(memberId);
    setSaving(new Set(pending.current));
    setErrors((current) => ({ ...current, [memberId]: "" }));
    const epoch = privateCacheEpoch(client);
    try {
      await mutation.mutateAsync({ memberId, isPresent });
    } catch {
      if (epoch === privateCacheEpoch(client))
        setErrors((current) => ({
          ...current,
          [memberId]:
            "Save could not be confirmed. Refresh to check the saved value, then try again.",
        }));
    } finally {
      pending.current.delete(memberId);
      setSaving(new Set(pending.current));
    }
  };
  return { saving, errors, save };
}
