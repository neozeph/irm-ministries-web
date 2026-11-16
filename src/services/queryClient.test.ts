import { expect, it } from "vitest";
import { createQueryClient, clearPrivateCache } from "./queryClient";
it("does not restore private results from a fetch completed after cache clearing", async () => {
  const client = createQueryClient();
  let finish: (value: string) => void = () => {};
  const pending = client
    .fetchQuery({
      queryKey: ["private"],
      queryFn: () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    })
    .catch(() => undefined);
  clearPrivateCache(client);
  finish("private-data");
  await pending;
  expect(client.getQueryData(["private"])).toBeUndefined();
  client.clear();
});
