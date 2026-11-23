import { useState, type ReactNode } from "react";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { createQueryClient } from "../services/queryClient";
export function AppProviders({
  children,
  client,
}: {
  children: ReactNode;
  client?: QueryClient;
}) {
  const [ownedClient] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={client ?? ownedClient}>
      {children}
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          className: "app-toast",
          // Notifications contain no actions. Let clicks reach controls beneath them.
          style: { pointerEvents: "none" },
          success: {
            iconTheme: { primary: "var(--green)", secondary: "var(--surface)" },
          },
          error: {
            iconTheme: {
              primary: "var(--feedback-error)",
              secondary: "var(--surface)",
            },
          },
        }}
      />
    </QueryClientProvider>
  );
}
