import type { ReactElement, ReactNode } from "react";
import {
  render as rtlRender,
  type RenderOptions,
} from "@testing-library/react";
import { AppProviders } from "../app/AppProviders";
import { createQueryClient } from "../services/queryClient";
export * from "@testing-library/react";
export function render(ui: ReactElement, options: RenderOptions = {}) {
  const client = createQueryClient();
  client.setDefaultOptions({
    queries: {
      retry: false,
      gcTime: Infinity,
      staleTime: 0,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false, gcTime: 0 },
  });
  const Wrapper = options.wrapper;
  return rtlRender(ui, {
    ...options,
    wrapper: ({ children }: { children: ReactNode }) => (
      <AppProviders client={client}>
        {Wrapper ? <Wrapper>{children}</Wrapper> : children}
      </AppProviders>
    ),
  });
}
