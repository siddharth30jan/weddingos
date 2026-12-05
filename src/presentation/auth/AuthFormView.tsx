"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Alert } from "./Alert";
import { Field } from "./Field";
import { BackIcon, RetryIcon, Spinner } from "./icons";
import { primaryButton } from "./buttons";
import type { AuthFormViewProps } from "./types";

/**
 * Shared layout for the sign-in, sign-up, forgot-password and reset-password forms.
 * Pure presentation: values, errors, labels and handlers all come from the container.
 */
export function AuthFormView({
  backLink,
  title,
  subtitle,
  alert,
  fields,
  submit,
  busy,
  focusRequest,
  footer,
  note,
  onFieldChange,
  onSubmit,
}: AuthFormViewProps) {
  const formId = useId();
  // One stable map of field name → input element, for moving focus.
  const [inputs] = useState(() => new Map<string, HTMLInputElement>());

  useEffect(() => {
    if (focusRequest) inputs.get(focusRequest.name)?.focus();
  }, [focusRequest, inputs]);

  return (
    <>
      {backLink && (
        <Link href={backLink.href} className="inline-flex items-center gap-2 py-2.5 text-sm no-underline">
          <BackIcon />
          {backLink.label}
        </Link>
      )}
      <h1
        className={`${backLink ? "mt-4" : "mt-0"} mb-0 font-serif text-[clamp(2.4rem,7vw,3rem)] font-medium leading-[1.05]`}
      >
        {title}
      </h1>
      {subtitle && <p className="mb-0 mt-2.5 text-base text-muted">{subtitle}</p>}

      {alert && <Alert {...alert} />}

      {/* method="post" so a submit before hydration never puts the password in the URL. */}
      <form
        method="post"
        noValidate
        aria-busy={busy || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className={`${alert ? "mt-6" : "mt-8"} flex flex-col gap-5`}
      >
        {fields.map((field) => (
          <Field
            key={field.name}
            field={field}
            formId={formId}
            onChange={(value) => onFieldChange(field.name, value)}
            inputRef={(el) => {
              if (el) inputs.set(field.name, el);
              else inputs.delete(field.name);
            }}
          />
        ))}
        {/* aria-disabled instead of disabled keeps keyboard focus on the button while it waits. */}
        <button
          type="submit"
          aria-disabled={submit.disabled || undefined}
          onClick={(e) => {
            if (submit.disabled) e.preventDefault();
          }}
          className={`${primaryButton} mt-2`}
        >
          {submit.icon === "spinner" && <Spinner />}
          {submit.icon === "retry" && <RetryIcon />}
          <span>{submit.label}</span>
        </button>
      </form>

      {note && <p className="mb-0 mt-5 text-sm text-hint">{note}</p>}

      {footer && (
        <p className="mb-0 mt-7 text-center text-[15px] text-muted">
          {footer.text}{" "}
          <Link href={footer.link.href} className="font-semibold">
            {footer.link.label}
          </Link>
        </p>
      )}
    </>
  );
}
