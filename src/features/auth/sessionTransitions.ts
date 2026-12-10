import type { AppDispatch, RootState } from "@/lib/store";
import { adoptSession, logout, readStoredSession, setCredentials } from "./authSlice";
import type { AuthResponse } from "./types";

async function withSessionLock<T>(callback: () => T, required: boolean): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("factory1-auth-session", callback);
  }
  if (required) throw new Error("Company switching requires browser support for secure session coordination.");
  return callback();
}

export function replaceSession(response: AuthResponse, expectedRevision: string | undefined, switching = false) {
  return async (dispatch: AppDispatch, getState: () => RootState) =>
    withSessionLock(() => {
      const current = readStoredSession();
      if (current?.revision !== expectedRevision || getState().auth.sessionRevision !== expectedRevision) {
        if (current) dispatch(adoptSession(current));
        return false;
      }
      dispatch(setCredentials(response));
      return true;
    }, switching);
}

export function endSession(expected?: { revision: string | undefined }) {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const revision = expected ? expected.revision : getState().auth.sessionRevision;
    return withSessionLock(() => {
      const current = readStoredSession();
      if ((current && current.revision !== revision) || getState().auth.sessionRevision !== revision) {
        if (current) dispatch(adoptSession(current));
        return false;
      }
      dispatch(logout());
      return true;
    }, false);
  };
}
