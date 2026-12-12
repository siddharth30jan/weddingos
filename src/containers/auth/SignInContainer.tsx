"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { routes, withNext } from "@/lib/routes";
import { AuthShell } from "@/presentation/auth/AuthShell";
import { AuthFormView } from "@/presentation/auth/AuthFormView";
import type { AlertMessage, RichText } from "@/presentation/auth/types";
import { authService } from "@/services/auth";
import { copy, revealLabels, shells } from "./authContent";
import { fieldErrorsFrom, generalAlert, isApiError, problemFor, rateLimitSeconds, type GeneralProblem } from "./errors";
import { formatCountdown, useCountdown, useFocusRequest, useAuthForm } from "./hooks";
import { firstInvalid, validateCurrentPassword, validateEmail } from "./validation";

type Field = "email" | "password";
const ORDER: Field[] = ["email", "password"];

/**
 * `next` (a join link, already checked by the page) is where to go after signing in; `email`
 * pre-fills the form when arriving from an invite.
 */
export function SignInContainer({ next = null, email = "" }: { next?: string | null; email?: string }) {
  const router = useRouter();
  const form = useAuthForm<Field, RichText>({ email, password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<GeneralProblem | "invalid" | null>(null);
  const lock = useCountdown();
  const [focusRequest, focus] = useFocusRequest<Field>();

  const locked = lock.secondsLeft > 0;
  const disabled = submitting || locked;
  const { values, errors } = form;

  async function submit() {
    if (disabled) return;

    const found = { email: validateEmail(values.email), password: validateCurrentPassword(values.password) };
    const nextErrors = {
      email: found.email ? [found.email] : undefined,
      password: found.password ? [found.password] : undefined,
    };
    form.setErrors(nextErrors);
    const first = firstInvalid(nextErrors, ORDER);
    if (first) return focus(first);

    setSubmitting(true);
    setProblem(null);
    try {
      await authService.signIn({ email: values.email.trim(), password: values.password });
      router.replace(next ?? routes.dashboard);
    } catch (err) {
      setSubmitting(false);
      const wait = rateLimitSeconds(err);
      const fieldErrors = fieldErrorsFrom(err, ORDER);
      if (isApiError(err, "invalid_credentials")) {
        setProblem("invalid");
        form.setValues((v) => ({ ...v, password: "" }));
        focus("password");
      } else if (wait) {
        form.setValues((v) => ({ ...v, password: "" }));
        lock.start(wait);
      } else if (fieldErrors) {
        form.setErrors(fieldErrors);
        focus(firstInvalid(fieldErrors, ORDER) ?? "email");
      } else {
        setProblem(problemFor(err));
      }
    }
  }

  let alert: AlertMessage | undefined;
  if (locked) {
    alert = {
      tone: "warning",
      icon: "lock",
      title: copy.alerts.locked.title,
      body: copy.alerts.locked.body(Math.ceil(lock.total / 60)),
    };
  } else if (problem === "invalid") {
    alert = { tone: "error", icon: "alert", ...copy.alerts.invalid };
  } else if (problem) {
    alert = generalAlert(problem);
  }

  const c = copy.signIn;
  const canRetry = !locked && (problem === "offline" || problem === "server");

  return (
    <AuthShell {...shells.signIn}>
      <AuthFormView
        title={c.title}
        subtitle={c.subtitle}
        alert={alert}
        busy={submitting}
        focusRequest={focusRequest}
        fields={[
          {
            name: "email",
            type: "email",
            autoComplete: "email",
            ...copy.fields.email,
            value: values.email,
            error: errors.email,
            disabled,
          },
          {
            name: "password",
            type: "password",
            autoComplete: "current-password",
            ...copy.fields.password,
            value: values.password,
            error: errors.password,
            labelAside: disabled ? undefined : { ...c.forgotLink, href: withNext(c.forgotLink.href, next) },
            revealLabels,
            disabled,
          },
        ]}
        submit={{
          label: submitting
            ? c.submitting
            : locked
              ? c.lockedSubmit(formatCountdown(lock.secondsLeft))
              : canRetry
                ? c.retry
                : c.submit,
          icon: submitting ? "spinner" : canRetry ? "retry" : undefined,
          disabled,
        }}
        footer={{ ...c.footer, link: { ...c.footer.link, href: withNext(c.footer.link.href, next) } }}
        onFieldChange={(name, value) => form.change(name as Field, value)}
        onSubmit={submit}
      />
    </AuthShell>
  );
}
