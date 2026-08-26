import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();
export const authEnabled = import.meta.env.VITE_AUTH_ENABLED !== "false";
export const GROK_PROVIDERS: { id: string; name: string }[] = [];

export function getBearerToken(): string | null {
  return null;
}

export async function signOut(redirectTo = "/login") {
  try {
    await authClient.signOut();
  } catch {
    // ignore
  }
  if (typeof window !== "undefined") window.location.href = redirectTo;
}

export async function signIn() {
  window.location.href = "/login";
}
