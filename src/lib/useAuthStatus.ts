"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type AuthStatus = {
  status: "loading" | "guest" | "student" | "teacher" | "admin";
  email: string | null;
  name: string | null;
};

const INITIAL: AuthStatus = { status: "loading", email: null, name: null };

export function useAuthStatus(): AuthStatus {
  const [state, setState] = useState<AuthStatus>(INITIAL);

  useEffect(() => {
    const supabase = createClient();
    let ignore = false;

    async function check() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (!ignore) setState({ status: "guest", email: null, name: null });
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, full_name, is_active")
        .eq("id", user.id)
        .single();

      if (ignore) return;

      if (!profile?.is_active) {
        setState({ status: "guest", email: null, name: null });
        return;
      }

      setState({
        status: profile.role === "admin" || profile.role === "teacher" ? profile.role : "student",
        email: user.email ?? null,
        name: profile.full_name ?? null,
      });
    }

    check();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => check());

    return () => {
      ignore = true;
      subscription.unsubscribe();
    };
  }, []);

  return state;
}
