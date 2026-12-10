"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/lib/hook";
import {
  AUTH_LAST_ACTIVITY_STORAGE_KEY,
  AUTH_TOKEN_STORAGE_KEY,
  adoptSession,
  readStoredSession,
} from "../authSlice";
import { endSession } from "../sessionTransitions";
import { TALLY_UI_ENABLED } from "@/config/features";
import { productionLoginPath } from "@/lib/productionOrderLink";
import { authRedirect } from "../accessScope";

export { isPlatformAdminPath, isEmployeePortalPath } from "../accessScope";

type AuthGuardProps = {
  children: React.ReactNode;
};

const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000;
const ACTIVITY_WRITE_THROTTLE_MS = 30 * 1000;
const ACTIVITY_EVENTS = [
  "click",
  "keydown",
  "mousemove",
  "scroll",
  "touchstart",
] as const;

export function AuthGuard({ children }: AuthGuardProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.auth.user);
  const revision = useAppSelector((state) => state.auth.sessionRevision);
  const redirect = authRedirect(user, pathname, TALLY_UI_ENABLED);
  const [mounted, setMounted] = useState(false);
  const logoutTimerRef = useRef<number | null>(null);
  const lastActivityWriteRef = useRef(0);

  const clearLogoutTimer = useCallback(() => {
    if (logoutTimerRef.current) {
      window.clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
  }, []);

  const logoutInactiveUser = useCallback(async () => {
    clearLogoutTimer();
    const current = readStoredSession();
    if (current && current.revision !== revision) {
      dispatch(adoptSession(current));
      return;
    }
    if (await dispatch(endSession({ revision }))) {
      router.replace(productionLoginPath(window.location.pathname + window.location.search));
    }
  }, [clearLogoutTimer, dispatch, revision, router]);

  const scheduleLogout = useCallback(
    (lastActivityAt: number) => {
      clearLogoutTimer();

      const inactiveFor = Date.now() - lastActivityAt;
      const remainingTime = INACTIVITY_TIMEOUT_MS - inactiveFor;

      if (remainingTime <= 0) {
        logoutInactiveUser();
        return;
      }

      logoutTimerRef.current = window.setTimeout(
        logoutInactiveUser,
        remainingTime
      );
    },
    [clearLogoutTimer, logoutInactiveUser]
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => setMounted(true), 0);

    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    if (!token) {
      router.replace(productionLoginPath(window.location.pathname + window.location.search));
      return;
    }

    if (redirect) router.replace(redirect);
  }, [
    mounted,
    pathname,
    token,
    redirect,
    router,
  ]);

  useEffect(() => {
    if (!mounted || !token) {
      clearLogoutTimer();
      return;
    }

    const storedActivity = Number(
      window.localStorage.getItem(AUTH_LAST_ACTIVITY_STORAGE_KEY)
    );
    const lastActivityAt = Number.isFinite(storedActivity)
      ? storedActivity
      : Date.now();

    window.localStorage.setItem(
      AUTH_LAST_ACTIVITY_STORAGE_KEY,
      String(lastActivityAt)
    );
    lastActivityWriteRef.current = lastActivityAt;
    scheduleLogout(lastActivityAt);

    function markActive() {
      const now = Date.now();

      if (now - lastActivityWriteRef.current < ACTIVITY_WRITE_THROTTLE_MS) {
        return;
      }

      lastActivityWriteRef.current = now;
      window.localStorage.setItem(AUTH_LAST_ACTIVITY_STORAGE_KEY, String(now));
      scheduleLogout(now);
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === AUTH_TOKEN_STORAGE_KEY && !event.newValue && !readStoredSession()) {
        logoutInactiveUser();
        return;
      }

      if (event.key !== AUTH_LAST_ACTIVITY_STORAGE_KEY || !event.newValue) {
        return;
      }

      const nextActivityAt = Number(event.newValue);

      if (Number.isFinite(nextActivityAt)) {
        lastActivityWriteRef.current = nextActivityAt;
        scheduleLogout(nextActivityAt);
      }
    }

    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, markActive, { passive: true });
    });
    window.addEventListener("storage", handleStorage);

    return () => {
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, markActive);
      });
      window.removeEventListener("storage", handleStorage);
      clearLogoutTimer();
    };
  }, [
    clearLogoutTimer,
    logoutInactiveUser,
    mounted,
    scheduleLogout,
    token,
  ]);

  if (!mounted || !token || redirect) {
    return null;
  }

  return <>{children}</>;
}
