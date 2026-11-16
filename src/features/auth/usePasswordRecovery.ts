import { useMutation } from "@tanstack/react-query";
import {
  requestPasswordReset,
  updatePassword,
  endPasswordSession,
} from "../../services/apiAuth";

export function usePasswordRecovery() {
  const request = useMutation({
    mutationFn: requestPasswordReset,
    retry: false,
    gcTime: 0,
  });
  const update = useMutation({
    mutationFn: updatePassword,
    retry: false,
    gcTime: 0,
  });
  const signOut = useMutation({
    mutationFn: endPasswordSession,
    retry: false,
    gcTime: 0,
  });
  return { request, update, signOut };
}
