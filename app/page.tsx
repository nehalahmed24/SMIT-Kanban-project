import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MeridianBoard } from "@/components/MeridianBoard";
import { loadOrSeedUserBoard } from "@/lib/supabase/board-db";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function AuthenticatedBoard() {
  if (!isSupabaseConfigured()) {
    return <MeridianBoard />;
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) {
    redirect("/login");
  }

  const userId = claims.sub;
  const userEmail = typeof claims.email === "string" ? claims.email : undefined;
  const result = await loadOrSeedUserBoard(supabase, userId);

  return (
    <MeridianBoard
      initialBoard={result.board}
      userId={userId}
      userEmail={userEmail}
      schemaMissing={result.schemaMissing}
      initialError={result.schemaMissing ? null : result.errorMessage}
    />
  );
}

function BoardFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
      Loading Meridian board...
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<BoardFallback />}>
      <AuthenticatedBoard />
    </Suspense>
  );
}
