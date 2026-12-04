"use client";

import { useEffect, useRef, useState } from "react";
import { TURNSTILE_SITE_KEY, captchaEnabled } from "@/lib/auth/captcha-config";
import { loadTurnstile } from "@/lib/auth/turnstile-loader";

/**
 * Cloudflare Turnstile "I'm human" check. Renders nothing when CAPTCHA isn't configured.
 * Turnstile adds a hidden input to the surrounding form, so the token is submitted with it.
 * Tokens work once, so the widget is reset every time `resetSignal` changes (each submit).
 */
export default function CaptchaField({
  onVerifiedChange,
  resetSignal,
}: {
  onVerifiedChange: (verified: boolean) => void;
  resetSignal?: unknown;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const notify = useRef(onVerifiedChange);
  notify.current = onVerifiedChange;
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!captchaEnabled) return;
    let cancelled = false;

    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return;
        widgetId.current = turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "light",
          callback: () => notify.current(true),
          "expired-callback": () => notify.current(false),
          "error-callback": () => notify.current(false),
        });
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });

    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, []);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (widgetId.current && window.turnstile) {
      window.turnstile.reset(widgetId.current);
      notify.current(false);
    }
  }, [resetSignal]);

  if (!captchaEnabled) return null;

  return (
    <div>
      <div ref={containerRef} className="min-h-[65px]" />
      {loadFailed && (
        <p role="alert" className="mt-1 text-sm text-danger">
          The &ldquo;I&apos;m human&rdquo; check couldn&apos;t load. Check your connection or turn off content
          blockers for this site, then reload the page.
        </p>
      )}
    </div>
  );
}
