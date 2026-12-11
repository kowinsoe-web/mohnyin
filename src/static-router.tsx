import { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createHashHistory, createRouter } from "@tanstack/react-router";
import { Route as rootRoute } from "./routes/__root";
import { Route as indexRoute } from "./routes/index";
import { Route as adminRoute } from "./routes/admin";
import { Route as shoppingRoute } from "./routes/shopping";
import { Route as publicVoiceRoute } from "./routes/public-voice";
import { Route as phonesRoute } from "./routes/phones";
import { Route as lotteryRoute } from "./routes/lottery";
import { Route as askAiRoute } from "./routes/ask-ai";
import { Route as demuRoute } from "./routes/demu";
import { Route as busRoute } from "./routes/bus";
import { Route as travelRoute } from "./routes/travel";
import { Route as calculationsRoute } from "./routes/calculations";
import { Route as worldClockRoute } from "./routes/world-clock";
import { Route as eyeCheckRoute } from "./routes/eye-check";
import { Route as brickCalculatorRoute } from "./routes/brick-calculator";
import { Route as woodCalculatorRoute } from "./routes/wood-calculator";
import { Route as landCalculatorRoute } from "./routes/land-calculator";
import { Route as goldCalculatorRoute } from "./routes/gold-calculator";
import { Route as electricityCalculatorRoute } from "./routes/electricity-calculator";
import { Route as fuelCalculatorRoute } from "./routes/fuel-calculator";
import { Route as ageCalculatorRoute } from "./routes/age-calculator";
import { Route as tripCalculatorRoute } from "./routes/trip-calculator";
import { Route as interestCalculatorRoute } from "./routes/interest-calculator";
import { Route as luckyDrawRoute } from "./routes/lucky-draw";
import { Route as teamDividerRoute } from "./routes/team-divider";
import { Route as passwordGeneratorRoute } from "./routes/password-generator";
import { Route as driverLedgerRoute } from "./routes/driver-ledger";
import { Route as appUpdateRoute } from "./routes/app-update";
import { Route as lawSectionsRoute } from "./routes/law-sections";
import { Route as updateNewsRoute } from "./routes/update-news";
import { Route as pcGuideRoute } from "./routes/pc-guide";
import { Route as mobileOperatorsRoute } from "./routes/mobile-operators";

Object.assign(indexRoute.options, { id: "/", path: "/", getParentRoute: () => rootRoute });
Object.assign(adminRoute.options, { id: "/admin", path: "/admin", getParentRoute: () => rootRoute });
Object.assign(shoppingRoute.options, { id: "/shopping", path: "/shopping", getParentRoute: () => rootRoute });
Object.assign(publicVoiceRoute.options, { id: "/public-voice", path: "/public-voice", getParentRoute: () => rootRoute });
Object.assign(phonesRoute.options, { id: "/phones", path: "/phones", getParentRoute: () => rootRoute });
Object.assign(lotteryRoute.options, { id: "/lottery", path: "/lottery", getParentRoute: () => rootRoute });
Object.assign(askAiRoute.options, { id: "/ask-ai", path: "/ask-ai", getParentRoute: () => rootRoute });
Object.assign(demuRoute.options, { id: "/demu", path: "/demu", getParentRoute: () => rootRoute });
Object.assign(busRoute.options, { id: "/bus", path: "/bus", getParentRoute: () => rootRoute });
Object.assign(travelRoute.options, { id: "/travel", path: "/travel", getParentRoute: () => rootRoute });
Object.assign(calculationsRoute.options, { id: "/calculations", path: "/calculations", getParentRoute: () => rootRoute });
Object.assign(worldClockRoute.options, { id: "/world-clock", path: "/world-clock", getParentRoute: () => rootRoute });
Object.assign(eyeCheckRoute.options, { id: "/eye-check", path: "/eye-check", getParentRoute: () => rootRoute });
Object.assign(brickCalculatorRoute.options, { id: "/brick-calculator", path: "/brick-calculator", getParentRoute: () => rootRoute });
Object.assign(woodCalculatorRoute.options, { id: "/wood-calculator", path: "/wood-calculator", getParentRoute: () => rootRoute });
Object.assign(landCalculatorRoute.options, { id: "/land-calculator", path: "/land-calculator", getParentRoute: () => rootRoute });
Object.assign(goldCalculatorRoute.options, { id: "/gold-calculator", path: "/gold-calculator", getParentRoute: () => rootRoute });
Object.assign(electricityCalculatorRoute.options, { id: "/electricity-calculator", path: "/electricity-calculator", getParentRoute: () => rootRoute });
Object.assign(fuelCalculatorRoute.options, { id: "/fuel-calculator", path: "/fuel-calculator", getParentRoute: () => rootRoute });
Object.assign(ageCalculatorRoute.options, { id: "/age-calculator", path: "/age-calculator", getParentRoute: () => rootRoute });
Object.assign(tripCalculatorRoute.options, { id: "/trip-calculator", path: "/trip-calculator", getParentRoute: () => rootRoute });
Object.assign(interestCalculatorRoute.options, { id: "/interest-calculator", path: "/interest-calculator", getParentRoute: () => rootRoute });
Object.assign(luckyDrawRoute.options, { id: "/lucky-draw", path: "/lucky-draw", getParentRoute: () => rootRoute });
Object.assign(teamDividerRoute.options, { id: "/team-divider", path: "/team-divider", getParentRoute: () => rootRoute });
Object.assign(passwordGeneratorRoute.options, { id: "/password-generator", path: "/password-generator", getParentRoute: () => rootRoute });
Object.assign(driverLedgerRoute.options, { id: "/driver-ledger", path: "/driver-ledger", getParentRoute: () => rootRoute });
Object.assign(appUpdateRoute.options, { id: "/app-update", path: "/app-update", getParentRoute: () => rootRoute });
Object.assign(lawSectionsRoute.options, { id: "/law-sections", path: "/law-sections", getParentRoute: () => rootRoute });
Object.assign(updateNewsRoute.options, { id: "/update-news", path: "/update-news", getParentRoute: () => rootRoute });
Object.assign(pcGuideRoute.options, { id: "/pc-guide", path: "/pc-guide", getParentRoute: () => rootRoute });
Object.assign(mobileOperatorsRoute.options, { id: "/mobile-operators", path: "/mobile-operators", getParentRoute: () => rootRoute });

const routeTree = rootRoute.addChildren([
  indexRoute,
  adminRoute,
  shoppingRoute,
  publicVoiceRoute,
  phonesRoute,
  lotteryRoute,
  askAiRoute,
  demuRoute,
  busRoute,
  travelRoute,
  calculationsRoute,
  worldClockRoute,
  eyeCheckRoute,
  brickCalculatorRoute,
  woodCalculatorRoute,
  landCalculatorRoute,
  goldCalculatorRoute,
  electricityCalculatorRoute,
  fuelCalculatorRoute,
  ageCalculatorRoute,
  tripCalculatorRoute,
  interestCalculatorRoute,
  luckyDrawRoute,
  teamDividerRoute,
  passwordGeneratorRoute,
  driverLedgerRoute,
  appUpdateRoute,
  lawSectionsRoute,
  updateNewsRoute,
  pcGuideRoute,
  mobileOperatorsRoute,
]);

Object.assign(routeTree.options, {
  shellComponent: ({ children }: { children: ReactNode }) => <>{children}</>,
});

export function getStaticRouter() {
  return createRouter({
    routeTree,
    history: createHashHistory(),
    context: { queryClient: new QueryClient() },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });
}
