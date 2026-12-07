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
import { useFocusRequest, useAuthForm } from "./hooks";
import { firstInvalid, validateEmail, validateName, validateNewPassword } from "./validation";

type Field = "name" | "email" | "password";
const ORDER: Field[] = ["name", "email", "password"];

/** `next` (a join link) is where to go after signing up; otherwise onboarding. `email` pre-fills the form. */
export function SignUpContainer({ next = null, email = "" }: { next?: string | null; email?: string }) {
  const router = useRouter();
  const form = useAuthForm<Field, RichText>({ name: "", email, password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<AlertMessage | undefined>();
  const [problem, setProblem] = useState<GeneralProblem | null>(null);
  const [focusRequest, focus] = useFocusRequest<Field>();
  const { values, errors } = form;

  async function submit() {
    if (submitting) return;

    const found = {
      name: validateName(values.name),
      email: validateEmail(values.email),
      password: validateNewPassword(values.password, copy.validation.newPasswordRequired),
    };
    const nextErrors = {
      name: found.name ? [found.name] : undefined,
      email: found.email ? [found.email] : undefined,
      password: found.password ? [found.password] : undefined,
    };
    form.setErrors(nextErrors);
    const first = firstInvalid(nextErrors, ORDER);
    if (first) return focus(first);

    setSubmitting(true);
    setAlert(undefined);
    setProblem(null);
    try {
      await authService.signUp({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      router.replace(next ?? routes.onboarding);
    } catch (err) {
      setSubmitting(false);
      const wait = rateLimitSeconds(err);
      const fieldErrors = fieldErrorsFrom(err, ORDER);
      if (isApiError(err, "email_taken")) {
        form.setErrors({ email: copy.validation.emailTaken });
        focus("email");
      } else if (wait) {
        setAlert({
          tone: "warning",
          icon: "lock",
          title: copy.alerts.rateLimited.title,
          body: copy.alerts.rateLimited.body(Math.ceil(wait / 60)),
        });
      } else if (fieldErrors) {
        form.setErrors(fieldErrors);
        focus(firstInvalid(fieldErrors, ORDER) ?? "name");
      } else {
        const p = problemFor(err);
        setProblem(p);
        setAlert(generalAlert(p));
      }
    }
  }

  const c = copy.signUp;

  return (
    <AuthShell {...shells.signUp}>
      <AuthFormView
        title={c.title}
        subtitle={c.subtitle}
        alert={alert}
        busy={submitting}
        focusRequest={focusRequest}
        fields={[
          {
            name: "name",
            type: "text",
            autoComplete: "name",
            ...copy.fields.name,
            value: values.name,
            error: errors.name,
            disabled: submitting,
          },
          {
            name: "email",
            type: "email",
            autoComplete: "email",
            ...copy.fields.email,
            value: values.email,
            error: errors.email,
            disabled: submitting,
          },
          {
            name: "password",
            type: "password",
            autoComplete: "new-password",
            ...copy.fields.newPassword,
            value: values.password,
            error: errors.password,
            revealLabels,
            disabled: submitting,
          },
        ]}
        submit={{
          label: submitting ? c.submitting : problem ? c.retry : c.submit,
          icon: submitting ? "spinner" : problem ? "retry" : undefined,
          disabled: submitting,
        }}
        footer={{ ...c.footer, link: { ...c.footer.link, href: withNext(c.footer.link.href, next) } }}
        onFieldChange={(name, value) => form.change(name as Field, value)}
        onSubmit={submit}
      />
    </AuthShell>
  );
}
