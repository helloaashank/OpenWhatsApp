import { createRoute, createRouter } from "@tanstack/react-router";
import { Route as rootRoute } from "./routes/__root";
import LandingPage from "./routes/index";
import AppPage from "./routes/app";
import LoginPage from "./routes/login";
import { InfoPage } from "./routes/info";
import { WithinstaPage } from "./components/chatvault/site";

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: LandingPage });
const appRoute = createRoute({ getParentRoute: () => rootRoute, path: "/app", component: AppPage });
const loginRoute = createRoute({ getParentRoute: () => rootRoute, path: "/login", component: LoginPage });
const withinstaRoute = createRoute({ getParentRoute: () => rootRoute, path: "/withinsta", component: WithinstaPage });
const privacyRoute = createRoute({ getParentRoute: () => rootRoute, path: "/privacy", component: () => <InfoPage kind="privacy" /> });
const termsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/terms", component: () => <InfoPage kind="terms" /> });
const noteRoute = createRoute({ getParentRoute: () => rootRoute, path: "/note", component: () => <InfoPage kind="note" /> });

const routeTree = rootRoute.addChildren([indexRoute, appRoute, loginRoute, withinstaRoute, privacyRoute, termsRoute, noteRoute]);
export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" { interface Register { router: typeof router } }
