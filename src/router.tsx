import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();
  const isFileProtocol = typeof window !== "undefined" && window.location.protocol === "file:";

  const router = createRouter({
    routeTree,
    context: { queryClient },
    ...(isFileProtocol ? { history: createMemoryHistory({ initialEntries: ["/"] }) } : {}),
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
