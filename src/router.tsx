import { lazy, Suspense, type ReactNode } from "react";
import { createRoute, createRouter } from "@tanstack/react-router";
import { Route as rootRoute } from "./routes/__root";
const LandingPage = lazy(() => import("./routes/index"));
const AppPage = lazy(() => import("./routes/app"));
const LoginPage = lazy(() => import("./routes/login"));
const InfoPage = lazy(() => import("./routes/info").then((module) => ({ default: module.InfoPage })));
const WithinstaPage = lazy(() => import("./components/chatvault/site").then((module) => ({ default: module.WithinstaPage })));

function RouteContent({ children }: { children: ReactNode }) {
  return <Suspense fallback={<main className="cv-splash" role="status">Loading ChatVault…</main>}>{children}</Suspense>;
}

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: () => <RouteContent><LandingPage /></RouteContent> });
const appRoute = createRoute({ getParentRoute: () => rootRoute, path: "/app", component: () => <RouteContent><AppPage /></RouteContent> });
const loginRoute = createRoute({ getParentRoute: () => rootRoute, path: "/login", component: () => <RouteContent><LoginPage /></RouteContent> });
const withinstaRoute = createRoute({ getParentRoute: () => rootRoute, path: "/withinsta", component: () => <RouteContent><WithinstaPage /></RouteContent> });
const privacyRoute = createRoute({ getParentRoute: () => rootRoute, path: "/privacy", component: () => <RouteContent><InfoPage kind="privacy" /></RouteContent> });
const termsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/terms", component: () => <RouteContent><InfoPage kind="terms" /></RouteContent> });
const noteRoute = createRoute({ getParentRoute: () => rootRoute, path: "/note", component: () => <RouteContent><InfoPage kind="note" /></RouteContent> });

const routeTree = rootRoute.addChildren([indexRoute, appRoute, loginRoute, withinstaRoute, privacyRoute, termsRoute, noteRoute]);
export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" { interface Register { router: typeof router } }
