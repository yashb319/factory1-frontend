"use client";

import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser } from "./types";

export type AuthState = {
  token: string | null;
  user: AuthUser | null;
  generation?: number;
  sessionRevision?: string;
};

export const AUTH_TOKEN_STORAGE_KEY = "factory1_token";
export const AUTH_USER_STORAGE_KEY = "factory1_user";
export const AUTH_SESSION_STORAGE_KEY = "factory1_session_v1";
export const AUTH_LAST_ACTIVITY_STORAGE_KEY = "factory1_last_activity_at";
export const AUTH_LAST_LOGIN_EMAIL_STORAGE_KEY = "factory1_last_login_email";
export const AUTH_LAST_LOGIN_NAME_STORAGE_KEY = "factory1_last_login_name";

function newSessionRevision() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;

  const rawUser = localStorage.getItem(AUTH_USER_STORAGE_KEY);

  if (!rawUser || rawUser === "undefined" || rawUser === "null") {
    return null;
  }

  try {
    return JSON.parse(rawUser) as AuthUser;
  } catch {
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    return null;
  }
}

export type StoredSession = {
  revision: string;
  token: string | null;
  user: AuthUser | null;
};

export function readStoredSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null ||
        !("revision" in value) || typeof value.revision !== "string" ||
        !("token" in value) || !(typeof value.token === "string" || value.token === null) ||
        !("user" in value) || !(typeof value.user === "object")) return null;
    return value as StoredSession;
  } catch {
    return null;
  }
}

const initialState = (): AuthState => {
  const session = readStoredSession();
  return {
    token: session ? session.token : typeof window !== "undefined" ? localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) : null,
    user: session ? session.user : getStoredUser(),
    sessionRevision: session?.revision,
  };
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ token: string; user?: AuthUser | null }>
    ) => {
      state.generation = (state.generation ?? 0) + 1;
      state.token = action.payload.token;
      state.user = action.payload.user ?? null;
      state.sessionRevision = newSessionRevision();

      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, action.payload.token);
      localStorage.setItem(AUTH_LAST_ACTIVITY_STORAGE_KEY, String(Date.now()));

      if (action.payload.user) {
        localStorage.setItem(
          AUTH_USER_STORAGE_KEY,
          JSON.stringify(action.payload.user)
        );
        localStorage.setItem(
          AUTH_LAST_LOGIN_EMAIL_STORAGE_KEY,
          action.payload.user.email
        );
        localStorage.setItem(
          AUTH_LAST_LOGIN_NAME_STORAGE_KEY,
          action.payload.user.name
        );
      } else {
        localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      }
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify({
        revision: state.sessionRevision, token: state.token, user: state.user,
      }));
    },

    logout: (state) => {
      const current = readStoredSession();
      if (current && state.sessionRevision !== current.revision) {
        state.generation = (state.generation ?? 0) + 1;
        state.token = current.token;
        state.user = current.user;
        state.sessionRevision = current.revision;
        return;
      }
      state.generation = (state.generation ?? 0) + 1;
      state.token = null;
      state.user = null;
      state.sessionRevision = newSessionRevision();

      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      localStorage.removeItem(AUTH_LAST_ACTIVITY_STORAGE_KEY);
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify({
        revision: state.sessionRevision, token: null, user: null,
      }));
    },
    adoptSession: (state, action: PayloadAction<StoredSession>) => {
      if (state.sessionRevision === action.payload.revision) return;
      state.generation = (state.generation ?? 0) + 1;
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.sessionRevision = action.payload.revision;
    },
  },
});

export const { setCredentials, logout, adoptSession } = authSlice.actions;
export default authSlice.reducer;
