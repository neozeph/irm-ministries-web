// Minimal local typecheck contract for the Deno APIs used by index.ts.
// This does not replace a real Deno/runtime or hosted verification.
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): unknown;
};
