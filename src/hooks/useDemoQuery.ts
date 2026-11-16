import { useQuery } from "@tanstack/react-query";
const ids = new WeakMap<object, number>();
let nextId = 0;
export function loaderKey(load: object) {
  if (!ids.has(load)) ids.set(load, ++nextId);
  return ids.get(load)!;
}
/** Compatibility adapter for read-only/demo screens; connected features own their query hooks. */
export function useDemoQuery<T>(
  load: () => Promise<T>,
  errorMessage = "Demonstration records could not be loaded.",
) {
  const query = useQuery({
    queryKey: ["demo", loaderKey(load)],
    queryFn: load,
    staleTime: 0,
  });
  return {
    data: query.data,
    loading: query.isPending,
    error: query.isError ? errorMessage : undefined,
    retry: () => {
      void query.refetch();
    },
  };
}
