import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { privateCacheEpoch } from "../../services/queryClient";
import { memberKeys } from "./useMembers";
import type { MemberRepository } from "./data/repository.types";
import type { Member } from "./types";
import type { MemberDraft } from "./memberValidation";
export function useMemberMutations(
  repository: MemberRepository,
  connected = true,
) {
  const client = useQueryClient();
  const onMutate = () => ({ epoch: privateCacheEpoch(client) });
  const remember = (member: Member, epoch: number) => {
    if (epoch !== privateCacheEpoch(client)) return false;
    client.setQueryData(memberKeys.detail(repository, member.id), member);
    client.setQueryData<Member[]>(memberKeys.list(repository), (current) =>
      current
        ? (current.some((m) => m.id === member.id)
            ? current.map((m) => (m.id === member.id ? member : m))
            : [...current, member]
          ).sort((a, b) => a.name.localeCompare(b.name))
        : undefined,
    );
    void client.invalidateQueries({
      queryKey: memberKeys.list(repository),
      refetchType: "none",
    });
    void client.invalidateQueries({
      queryKey: [...memberKeys.all(repository), "page"],
    });
    void client.invalidateQueries({ queryKey: ["member-groups"] });
    void client.invalidateQueries({ queryKey: ["church-analytics"] });
    void client.invalidateQueries({ queryKey: ["giving"] });
    void client.invalidateQueries({ queryKey: ["giving-options"] });
    void client.invalidateQueries({ queryKey: ["service-attendance"] });
    return true;
  };
  const save = useMutation({
    mutationFn: ({
      draft,
      id,
      revision,
    }: {
      draft: MemberDraft;
      id?: string;
      revision?: string;
    }) => Promise.resolve(repository.save(draft, id, revision)),
    onMutate,
    onSuccess: (member, _variables, context) => {
      if (!remember(member, context.epoch)) return;
      toast.success(
        connected
          ? "Member saved to Supabase."
          : "Demonstration member saved in memory.",
      );
    },
    onError: (_error, _variables, context) => {
      if (context?.epoch === privateCacheEpoch(client))
        toast.error("Member save could not be confirmed.");
    },
  });
  const updateStatus = useMutation({
    mutationFn: ({
      id,
      status,
      revision,
    }: {
      id: string;
      status: Member["status"];
      revision?: string;
    }) => Promise.resolve(repository.setStatus(id, status, revision)),
    onMutate,
    onSuccess: (member, _variables, context) => {
      if (remember(member, context.epoch))
        toast.success(
          member.status === "archived"
            ? "Member archived. You can restore this member."
            : "Member restored.",
        );
    },
    onError: (_error, _variables, context) => {
      if (context?.epoch === privateCacheEpoch(client))
        toast.error("Membership status could not be updated.");
    },
  });
  const remove = useMutation({
    mutationFn: async ({ id, revision }: { id: string; revision?: string }) => {
      if (!repository.remove) throw new Error("Deletion unavailable.");
      await repository.remove(id, revision);
      return id;
    },
    onMutate,
    onSuccess: (id, _variables, context) => {
      if (context.epoch !== privateCacheEpoch(client)) return;
      client.setQueryData(memberKeys.detail(repository, id), null);
      client.setQueryData<Member[]>(memberKeys.list(repository), (current) =>
        current?.filter((m) => m.id !== id),
      );
      void client.invalidateQueries({
        queryKey: memberKeys.list(repository),
        refetchType: "none",
      });
      void client.invalidateQueries({
        queryKey: [...memberKeys.all(repository), "page"],
      });
      void client.invalidateQueries({ queryKey: ["member-groups"] });
      void client.invalidateQueries({ queryKey: ["church-analytics"] });
      void client.invalidateQueries({ queryKey: ["giving-options"] });
      toast.success("Member deleted.");
      void client.invalidateQueries({ queryKey: ["service-attendance"] });
    },
    onError: (_error, _variables, context) => {
      if (context?.epoch === privateCacheEpoch(client))
        toast.error("Member deletion could not be confirmed.");
    },
  });
  return {
    save,
    updateStatus,
    remove,
    busy: save.isPending || updateStatus.isPending || remove.isPending,
  };
}
