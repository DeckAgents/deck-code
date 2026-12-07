/* oxlint-disable shadcn/no-raw-colors -- official Google brand colors */
import type { EnvironmentId } from "@deckcode/contracts";
import { useAtomValue } from "@effect/atom-react";
import { T, useGT } from "gt-react";
import { Loader2Icon } from "lucide-react";
import { useEffect, useState } from "react";

import { APP_BASE_NAME } from "../../branding";
import { unwrapCommandResult } from "../../state/customize";
import { useEnvironmentQuery } from "../../state/query";
import { primaryServerConfigAtom } from "../../state/server";
import { supabaseAuthAtoms } from "../../state/supabaseAuth";
import { useAtomCommand } from "../../state/use-atom-command";
import { OnboardingSurvey, readOnboardingSurveyProfile } from "../onboarding/OnboardingSurvey";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

function openAuthorizeUrl(url: string) {
  if (window.desktopBridge?.openExternal) {
    void window.desktopBridge.openExternal(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

export function SideRingsBackground() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full text-foreground"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <defs>
        <linearGradient id="ring-3d-bl-outer" x1="85%" y1="15%" x2="10%" y2="95%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.65" />
          <stop offset="40%" stopColor="currentColor" stopOpacity="0.2" />
          <stop offset="78%" stopColor="currentColor" stopOpacity="0.04" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id="ring-3d-bl-inner" x1="85%" y1="20%" x2="15%" y2="90%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.45" />
          <stop offset="45%" stopColor="currentColor" stopOpacity="0.12" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id="ring-3d-br-outer" x1="15%" y1="15%" x2="90%" y2="95%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.65" />
          <stop offset="40%" stopColor="currentColor" stopOpacity="0.2" />
          <stop offset="78%" stopColor="currentColor" stopOpacity="0.04" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id="ring-3d-br-inner" x1="15%" y1="20%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.45" />
          <stop offset="45%" stopColor="currentColor" stopOpacity="0.12" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.04" />
        </linearGradient>
      </defs>

      {/* Bottom-left corner: bigger, tilted back toward the left edge */}
      <g transform="translate(110, 880) rotate(24)">
        <ellipse
          cx="0"
          cy="0"
          rx="420"
          ry="152"
          stroke="url(#ring-3d-bl-outer)"
          strokeWidth="3.6"
        />
        <ellipse
          cx="0"
          cy="4"
          rx="417"
          ry="148"
          stroke="currentColor"
          strokeOpacity="0.08"
          strokeWidth="1.1"
        />
        <ellipse
          cx="0"
          cy="0"
          rx="362"
          ry="128"
          stroke="url(#ring-3d-bl-inner)"
          strokeWidth="2.4"
        />
        <ellipse
          cx="0"
          cy="3"
          rx="359"
          ry="124"
          stroke="currentColor"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
      </g>

      {/* Bottom-right corner: mirrored bigger, tilted back toward the right edge */}
      <g transform="translate(1330, 880) rotate(-24)">
        <ellipse
          cx="0"
          cy="0"
          rx="420"
          ry="152"
          stroke="url(#ring-3d-br-outer)"
          strokeWidth="3.6"
        />
        <ellipse
          cx="0"
          cy="4"
          rx="417"
          ry="148"
          stroke="currentColor"
          strokeOpacity="0.08"
          strokeWidth="1.1"
        />
        <ellipse
          cx="0"
          cy="0"
          rx="362"
          ry="128"
          stroke="url(#ring-3d-br-inner)"
          strokeWidth="2.4"
        />
        <ellipse
          cx="0"
          cy="3"
          rx="359"
          ry="124"
          stroke="currentColor"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}

export function GoogleMark({ className = "size-4 shrink-0" }: { readonly className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function SupabaseAuthGate({
  enabled,
  children,
}: {
  readonly enabled: boolean;
  readonly children: React.ReactNode;
}) {
  const serverConfig = useAtomValue(primaryServerConfigAtom);
  const environmentId = serverConfig?.environment.environmentId ?? null;

  if (!enabled) {
    return <>{children}</>;
  }

  if (!environmentId) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background text-muted-foreground">
        <Loader2Icon className="size-5 animate-spin" />
      </div>
    );
  }

  return <SupabaseAuthGateInner environmentId={environmentId}>{children}</SupabaseAuthGateInner>;
}

function SupabaseAuthGateInner({
  environmentId,
  children,
}: {
  readonly environmentId: EnvironmentId;
  readonly children: React.ReactNode;
}) {
  const gt = useGT();
  const sessionAtom = supabaseAuthAtoms.session({ environmentId, input: {} });
  const sessionQuery = useEnvironmentQuery(sessionAtom);
  const signInPassword = useAtomCommand(supabaseAuthAtoms.signInPassword, {
    label: "supabase sign in",
  });
  const signUp = useAtomCommand(supabaseAuthAtoms.signUp, {
    label: "supabase sign up",
  });
  const startGoogleOAuth = useAtomCommand(supabaseAuthAtoms.startGoogleOAuth, {
    label: "supabase google oauth",
  });

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [oauthPending, setOauthPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [completedSurveyUserKey, setCompletedSurveyUserKey] = useState<string | null>(null);

  const session = sessionQuery.data;
  const isAuthenticated = Boolean(session?.authenticated);
  const currentUserId = session?.user?.id ?? null;
  const currentUserKey = currentUserId ?? "__anon__";

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- polls the auth session while a Google OAuth flow is pending.
  useEffect(() => {
    if (!oauthPending || isAuthenticated) {
      return;
    }
    const interval = window.setInterval(() => {
      sessionQuery.refresh();
    }, 1500);
    return () => window.clearInterval(interval);
  }, [oauthPending, isAuthenticated, sessionQuery]);

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- clears the pending flag once the poll observes the authenticated session.
  useEffect(() => {
    if (isAuthenticated && oauthPending) {
      // oxlint-disable-next-line react/set-state-in-effect -- the pending flag must clear when the external auth poll reports success.
      setOauthPending(false);
    }
  }, [isAuthenticated, oauthPending]);

  if (sessionQuery.isPending && !session) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background text-muted-foreground">
        <Loader2Icon className="size-5 animate-spin" />
      </div>
    );
  }

  if (session && !session.configured) {
    return <>{children}</>;
  }

  if (isAuthenticated) {
    const hasCompletedSurvey =
      completedSurveyUserKey === currentUserKey ||
      readOnboardingSurveyProfile(currentUserId) !== null;

    if (!hasCompletedSurvey) {
      return (
        <OnboardingSurvey
          environmentId={environmentId}
          userId={currentUserId}
          initialDisplayName={session?.user?.displayName ?? null}
          onComplete={() => setCompletedSurveyUserKey(currentUserKey)}
        />
      );
    }

    return <>{children}</>;
  }

  const handlePasswordSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      if (mode === "signin") {
        const result = unwrapCommandResult(
          await signInPassword({ environmentId, input: { email, password } }),
        );
        if (!result.ok) {
          setErrorMessage(result.message);
        }
      } else {
        const result = unwrapCommandResult(
          await signUp({ environmentId, input: { email, password } }),
        );
        if (!result.ok) {
          setErrorMessage(result.message);
        } else if (result.value.status === "confirmation_required") {
          setInfoMessage(
            result.value.message ?? gt("Check your email to confirm your account, then sign in."),
          );
          setMode("signin");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (submitting) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setOauthPending(true);
    const result = unwrapCommandResult(await startGoogleOAuth({ environmentId, input: {} }));
    if (!result.ok) {
      setOauthPending(false);
      setErrorMessage(result.message);
      return;
    }
    openAuthorizeUrl(result.value.authorizeUrl);
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-background p-6">
      <SideRingsBackground />
      <div className="onboarding-sweep-in relative z-10 w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{APP_BASE_NAME}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {mode === "signin" ? (
              <T>Sign in to continue to your workspace</T>
            ) : (
              <T>Create an account to get started</T>
            )}
          </p>
        </div>

        <form className="space-y-3" onSubmit={(e) => void handlePasswordSubmit(e)}>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              <T>Email</T>
            </label>
            <Input
              type="email"
              required
              autoComplete="email"
              placeholder={gt("you@example.com")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              <T>Password</T>
            </label>
            <Input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {errorMessage ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {errorMessage}
            </p>
          ) : null}

          {infoMessage ? (
            <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-xs text-foreground">
              {infoMessage}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={submitting || oauthPending}>
            {submitting ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : mode === "signin" ? (
              <T>Sign in</T>
            ) : (
              <T>Create account</T>
            )}
          </Button>
        </form>

        <div className="mt-3 text-center text-xs text-muted-foreground">
          {mode === "signin" ? (
            <button
              type="button"
              className="hover:text-foreground"
              onClick={() => {
                setMode("signup");
                setErrorMessage(null);
                setInfoMessage(null);
              }}
            >
              <T>Don't have an account? Sign up</T>
            </button>
          ) : (
            <button
              type="button"
              className="hover:text-foreground"
              onClick={() => {
                setMode("signin");
                setErrorMessage(null);
                setInfoMessage(null);
              }}
            >
              <T>Already have an account? Sign in</T>
            </button>
          )}
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-border/70" />
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            <T>or</T>
          </span>
          <div className="h-px flex-1 bg-border/70" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={submitting || oauthPending}
          onClick={() => void handleGoogleSignIn()}
        >
          {oauthPending ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              <T>Waiting for Google sign-in...</T>
            </>
          ) : (
            <>
              <GoogleMark />
              <T>Continue with Google</T>
            </>
          )}
        </Button>

        {oauthPending ? (
          <button
            type="button"
            className="mt-2 w-full text-center text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setOauthPending(false)}
          >
            <T>Cancel Google sign-in</T>
          </button>
        ) : null}
      </div>
    </div>
  );
}
