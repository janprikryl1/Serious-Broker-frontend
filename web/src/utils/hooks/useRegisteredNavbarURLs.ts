import { useMemo } from "react";
import { registeredUserNavbarURLs } from "../constants";
import type { NavbarURLs } from "../types/NavLink.ts";
import { useTradingStatus } from "./queries/useTrading.ts";

/** Menu of a signed-in user. Automatic trading is left out where the service does not exist. */
export const useRegisteredNavbarURLs = (): NavbarURLs => {
  const isTradingAvailable = !!useTradingStatus().data;

  return useMemo(() => {
    const profile = registeredUserNavbarURLs.investmentProfile;
    if (isTradingAvailable || !("subLinks" in profile)) return registeredUserNavbarURLs;
    const subLinks = Object.fromEntries(Object.entries(profile.subLinks).filter(([key]) => key !== "autoTrading"));
    return { ...registeredUserNavbarURLs, investmentProfile: { ...profile, subLinks } };
  }, [isTradingAvailable]);
};
