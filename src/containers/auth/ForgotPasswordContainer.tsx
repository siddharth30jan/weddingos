"use client";

import { useRef, useState } from "react";
import { AuthShell } from "@/presentation/auth/AuthShell";
import { AuthFormView } from "@/presentation/auth/AuthFormView";
import { StatusView } from "@/presentation/auth/StatusView";
import type { AlertMessage, RichText } from "@/presentation/auth/types";
import { withNext } from "@/lib/routes";
import { authService } from "@/services/auth";
import { copy, shells } from "./authContent";
import { fieldErrorsFrom, generalAlert, problemFor, rateLimitSeconds, type GeneralProblem } from "./errors";
import { useFocusRequest, useAuthForm } from "./hooks";
import { usePageTitle } from "./usePageTitle";
import { validateEmail } from "./validation";

type Field = "email";

/** `next` (a join link, checked by the page) rides along in the emailed reset link and back links. */
export function ForgotPasswordContainer({ next = null }: { next?: string | null }) {
  const form = useAuthForm<Field, RichText>({ email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [alert, setAlert] = useState<AlertMessage | undefined>();
  const [problem, setProblem] = useState<GeneralProblem | null>(null);
  const [focusRequest, focus] = useFocusRequest<Field>();
  // Same key for retries of the same email, so a retry never sends a second email (API section 1).
  const attempt = useRef<{ email: string; key: string } | null>(null);
  const c = copy.forgot;
  usePageTitle(sentTo ? c.sent.title : "Forgot password");

  async function submit() {
    if (submitting) return;
    const error = validateEmail(form.values.email);
    form.setErrors({ email: error ? [error] : undefined });
    if (error) return focus("email");

    const email = form.values.email.trim();
    setSubmitting(true);
    setAlert(undefined);
    setProblem(null);
    try {
      // The API answers the same way whether or not the account exists (PRD 3.4).
      const key = attempt.current?.email === email ? attempt.current.key : crypto.randomUUID();
      attempt.current = { email, key };
      await authService.requestPasswordReset(next ? { email, next } : { email }, { idempotencyKey: key });
      attempt.current = null;
      setSentTo(email);
    } catch (err) {
      const wait = rateLimitSeconds(err);
      const fieldErrors = fieldErrorsFrom(err, ["email"] as Field[]);
      if (fieldErrors) {
        form.setErrors(fieldErrors);
        focus("email");
      } else if (wait) {
        setAlert({
          tone: "warning",
          icon: "lock",
          title: copy.alerts.rateLimited.title,
          body: copy.alerts.rateLimited.body(Math.ceil(wait / 60)),
        });
      } else {
        const p = problemFor(err);
        setProblem(p);
        setAlert(generalAlert(p));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function tryAnotherEmail() {
    setSentTo(null);
    form.setValues({ email: "" });
    focus("email");
  }

  return (
    <AuthShell {...shells.recovery}>
      {sentTo ? (
        <StatusView
          icon="mail"
          tone="success"
          title={c.sent.title}
          paragraphs={[c.sent.body(sentTo), c.sent.expiry]}
          action={{ link: { ...c.sent.back, href: withNext(c.sent.back.href, next) }, variant: "secondary" }}
          focusHeading
          footnote={{
            centered: false,
            text: [c.sent.footnoteStart, { label: c.sent.tryAnother, onClick: tryAnotherEmail }, c.sent.footnoteEnd],
          }}
        />
      ) : (
        <AuthFormView
          backLink={{ ...c.back, href: withNext(c.back.href, next) }}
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
              value: form.values.email,
              error: form.errors.email,
              disabled: submitting,
            },
          ]}
          submit={{
            label: submitting ? c.submitting : problem ? c.retry : c.submit,
            icon: submitting ? "spinner" : problem ? "retry" : undefined,
            disabled: submitting,
          }}
          onFieldChange={(name, value) => form.change(name as Field, value)}
          onSubmit={submit}
        />
      )}
    </AuthShell>
  );
}
