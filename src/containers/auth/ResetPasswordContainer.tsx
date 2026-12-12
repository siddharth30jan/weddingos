"use client";

import { useState } from "react";
import { AuthShell } from "@/presentation/auth/AuthShell";
import { AuthFormView } from "@/presentation/auth/AuthFormView";
import { StatusView } from "@/presentation/auth/StatusView";
import type { AlertMessage, RichText } from "@/presentation/auth/types";
import { withNext } from "@/lib/routes";
import { authService } from "@/services/auth";
import { ApiError } from "@/services/api/errors";
import { copy, revealLabels, shells } from "./authContent";
import { fieldErrorsFrom, generalAlert, problemFor, rateLimitSeconds, type GeneralProblem } from "./errors";
import { useFocusRequest, useAuthForm } from "./hooks";
import { usePageTitle } from "./usePageTitle";
import { firstInvalid, validateConfirmation, validateNewPassword } from "./validation";

type Field = "password" | "confirm";
const ORDER: Field[] = ["password", "confirm"];
type Screen = "form" | "expired" | "done";

/**
 * `token` comes from the emailed link (`/reset-password?token=...`); without one the link is treated
 * as expired. `next` is set when the reset started from a member invite: afterwards, go back to it.
 */
export function ResetPasswordContainer({ token, next = null }: { token: string | null; next?: string | null }) {
  const form = useAuthForm<Field, RichText>({ password: "", confirm: "" });
  const [screen, setScreen] = useState<Screen>(token ? "form" : "expired");
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<AlertMessage | undefined>();
  const [problem, setProblem] = useState<GeneralProblem | null>(null);
  const [focusRequest, focus] = useFocusRequest<Field>();
  const c = copy.reset;
  usePageTitle(screen === "expired" ? c.expired.title : screen === "done" ? c.done.title : c.title);
  const { values, errors } = form;

  async function submit() {
    if (submitting || !token) return;

    const found = {
      password: validateNewPassword(values.password, copy.validation.resetPasswordRequired),
      confirm: validateConfirmation(values.password, values.confirm),
    };
    const nextErrors = {
      password: found.password ? [found.password] : undefined,
      confirm: found.confirm ? [found.confirm] : undefined,
    };
    form.setErrors(nextErrors);
    const first = firstInvalid(nextErrors, ORDER);
    if (first) return focus(first);

    setSubmitting(true);
    setAlert(undefined);
    setProblem(null);
    try {
      await authService.resetPassword({ token, password: values.password });
      setScreen("done");
    } catch (err) {
      setSubmitting(false);
      const wait = rateLimitSeconds(err);
      const fieldErrors = fieldErrorsFrom(err, ORDER);
      if (err instanceof ApiError && err.status === 410) {
        setScreen("expired");
      } else if (wait) {
        setAlert({
          tone: "warning",
          icon: "lock",
          title: copy.alerts.rateLimited.title,
          body: copy.alerts.rateLimited.body(Math.ceil(wait / 60)),
        });
      } else if (fieldErrors) {
        form.setErrors(fieldErrors);
        focus(firstInvalid(fieldErrors, ORDER) ?? "password");
      } else {
        const p = problemFor(err);
        setProblem(p);
        setAlert(generalAlert(p));
      }
    }
  }

  return (
    <AuthShell {...(screen === "done" ? shells.welcomeBack : shells.recovery)}>
      {screen === "expired" && (
        <StatusView
          icon="clock"
          tone="warning"
          title={c.expired.title}
          paragraphs={[c.expired.body]}
          action={{ link: { ...c.expired.action, href: withNext(c.expired.action.href, next) }, variant: "primary" }}
          footnote={{ centered: true, text: c.expired.footnote }}
          focusHeading={Boolean(token)}
        />
      )}
      {screen === "done" && (
        <StatusView
          icon="check"
          tone="success"
          title={c.done.title}
          paragraphs={[c.done.body]}
          action={{ link: next ? { href: next, label: c.done.backToInvite } : c.done.action, variant: "primary" }}
          focusHeading
        />
      )}
      {screen === "form" && (
        <AuthFormView
          title={c.title}
          alert={alert}
          busy={submitting}
          focusRequest={focusRequest}
          fields={[
            {
              name: "password",
              type: "password",
              autoComplete: "new-password",
              ...copy.fields.resetPassword,
              hint: copy.fields.newPassword.hint,
              value: values.password,
              error: errors.password,
              revealLabels,
              disabled: submitting,
            },
            {
              name: "confirm",
              type: "password",
              autoComplete: "new-password",
              ...copy.fields.confirmPassword,
              value: values.confirm,
              error: errors.confirm,
              disabled: submitting,
            },
          ]}
          submit={{
            label: submitting ? c.submitting : problem ? c.retry : c.submit,
            icon: submitting ? "spinner" : problem ? "retry" : undefined,
            disabled: submitting,
          }}
          note={c.note}
          onFieldChange={(name, value) => form.change(name as Field, value)}
          onSubmit={submit}
        />
      )}
    </AuthShell>
  );
}
