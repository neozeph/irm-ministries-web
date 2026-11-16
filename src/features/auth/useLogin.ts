import { useMutation, useQueryClient } from "@tanstack/react-query";
import { signIn } from "../../services/apiAuth";
import { clearPrivateCache } from "../../services/queryClient";
import { allowExplicitLogin } from "../../services/localLogout";
export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: signIn,
    retry: false,
    gcTime: 0,
    onMutate: () => clearPrivateCache(client),
    onSuccess: allowExplicitLogin,
  });
}
