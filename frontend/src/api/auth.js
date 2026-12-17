import { createClient } from "@supabase/supabase-js";
import { config } from "../config.js";

export const authAvailable = Boolean(config.supabaseUrl && config.supabaseKey);

const supabase = authAvailable ? createClient(config.supabaseUrl, config.supabaseKey) : null;

let currentUser = null;
const listeners = new Set();

supabase?.auth.onAuthStateChange((_event, session) => {
  const user = session ? { id: session.user.id, email: session.user.email } : null;
  // Supabase trimite mai multe evenimente pentru aceeasi sesiune
  if (user?.id === currentUser?.id && user?.email === currentUser?.email) return;
  currentUser = user;
  listeners.forEach((fn) => fn(currentUser));
});

export function getUser() {
  return currentUser;
}

export function onAuthChange(listener) {
  listeners.add(listener);
  listener(currentUser);
  return () => listeners.delete(listener);
}

export async function getAccessToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function login({ email, password }) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function register({ email, password }) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return { needsConfirmation: !data.session };
}

export async function logout() {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
}
