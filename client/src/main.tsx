import { trpc } from "@/lib/trpc";
import { COOKIE_NAME, UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, httpLink, splitLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import { startLogin } from "./const";
import "./index.css";

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;

  startLogin();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

const TRPC_REQUEST_TIMEOUT_MS = 20_000;

const trpcSharedLinkConfig = {
  url: "/api/trpc",
  transformer: superjson,
  headers() {
    // Preview auto-login fallback: when the browser blocks iframe cookies
    // (Safari ITP / private browsing / WebView), the runtime mirrors the
    // session into sessionStorage so we can forward it as a Bearer token.
    // The regular OAuth cookie flow keeps working and takes priority server-side.
    try {
      const raw = sessionStorage.getItem("manus-cookie");
      if (raw) {
        const prefix = `${COOKIE_NAME}=`;
        const pair = raw.split(";").find(s => s.trim().startsWith(prefix));
        const token = pair?.trim().slice(prefix.length);
        if (token) {
          return { Authorization: `Bearer ${token}` };
        }
      }
    } catch {
      // sessionStorage unavailable
    }
    return {};
  },
  fetch(input: RequestInfo | URL, init?: RequestInit) {
    const controller = new AbortController();
    const timeoutId = globalThis.setTimeout(() => {
      controller.abort();
    }, TRPC_REQUEST_TIMEOUT_MS);

    const callerSignal = init?.signal;
    const onCallerAbort = () => controller.abort();
    if (callerSignal) {
      if (callerSignal.aborted) {
        controller.abort();
      } else {
        callerSignal.addEventListener("abort", onCallerAbort, { once: true });
      }
    }

    return globalThis
      .fetch(input, {
        ...(init ?? {}),
        credentials: "include",
        signal: controller.signal,
      })
      .finally(() => {
        globalThis.clearTimeout(timeoutId);
        callerSignal?.removeEventListener("abort", onCallerAbort);
      });
  },
};

const trpcClient = trpc.createClient({
  links: [
    splitLink({
      // Keep session checks isolated from catalog/carousel batches so auth never waits behind heavy queries
      condition: (op) => op.path === "auth.me" || op.path === "adminAuth.me",
      true: httpLink(trpcSharedLinkConfig),
      false: httpBatchLink(trpcSharedLinkConfig),
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);
