import { createRoute, createRouter } from "@tanstack/react-router";
import { Route as rootRoute } from "./routes/__root";
import Home from "./routes/index";
import { InfoPage } from "./routes/info";

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Home,
});

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/privacy",
  component: () => <InfoPage kind="privacy" />,
});

const termsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/terms",
  component: () => <InfoPage kind="terms" />,
});

const noteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/note",
  component: () => <InfoPage kind="note" />,
});

const routeTree = rootRoute.addChildren([indexRoute, privacyRoute, termsRoute, noteRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
