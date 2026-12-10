"use client";

import { Provider } from "react-redux";
import { BrandingProvider } from "@/features/whitelabel/components/BrandingProvider";
import { store } from "./store";
import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "./hook";
import { AUTH_SESSION_STORAGE_KEY, AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY, adoptSession, readStoredSession } from "@/features/auth/authSlice";
import { endSession } from "@/features/auth/sessionTransitions";

type Props = {
  children: React.ReactNode;
};

export function AppProviders({ children }: Props) {
  return (
    <Provider store={store}>
      <SessionBoundary>{children}</SessionBoundary>
    </Provider>
  );
}

function SessionBoundary({ children }: Props) {
  const generation = useAppSelector((state) => state.auth.generation ?? 0);
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.auth.user);
  const revision = useAppSelector((state) => state.auth.sessionRevision);
  const dispatch = useAppDispatch();
  useEffect(() => {
    function changed(event: StorageEvent) {
      const current = readStoredSession();
      if (event.key === AUTH_SESSION_STORAGE_KEY && current) {
        if (current.revision !== revision) dispatch(adoptSession(current));
        return;
      }
      if (event.key === AUTH_SESSION_STORAGE_KEY && !current) {
        void dispatch(endSession());
        return;
      }
      if (current && event.key !== null) {
        if (event.key === AUTH_TOKEN_STORAGE_KEY && event.newValue !== current.token &&
            localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) === event.newValue) {
          if (current.token === token) void dispatch(endSession());
          else if (current.revision !== revision) dispatch(adoptSession(current));
        }
        return;
      }
      if ((event.key === AUTH_TOKEN_STORAGE_KEY && event.newValue !== token) ||
          (event.key === AUTH_USER_STORAGE_KEY && event.newValue !== JSON.stringify(user)) ||
          event.key === null) {
        void dispatch(endSession());
      }
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, [dispatch, revision, token, user]);
  return <BrandingProvider key={generation}>{children}</BrandingProvider>;
}