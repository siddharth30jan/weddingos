"use client";

import { useEffect, useId, useState } from "react";
import { Alert } from "../auth/Alert";
import { Field } from "../auth/Field";
import { primaryButton } from "../auth/buttons";
import { AlertCircleIcon, Spinner } from "../auth/icons";
import { RichTextView } from "../shared/RichTextView";
import type { FormField, OnboardingFormViewProps } from "./types";

const sectionLabel = "m-0 text-xs font-semibold uppercase tracking-[0.08em] text-olive-text";

/** The single onboarding form. Pure presentation: values, errors and copy come from the container. */
export function OnboardingFormView(props: OnboardingFormViewProps) {
  const { focusRequest, onFieldChange } = props;
  const formId = useId();
  const [inputs] = useState(() => new Map<string, HTMLElement>());

  useEffect(() => {
    if (focusRequest) inputs.get(focusRequest.name)?.focus();
  }, [focusRequest, inputs]);

  const register = (name: string) => (el: HTMLElement | null) => {
    if (el) inputs.set(name, el);
    else inputs.delete(name);
  };

  const field = (f: FormField) => (
    <Field
      key={f.name}
      field={f}
      formId={formId}
      inputRef={register(f.name)}
      onChange={(value) => onFieldChange(f.name, value)}
    />
  );

  const storyId = `${formId}-story`;
  const storyHasError = Boolean(props.story.error?.length);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span>{props.signedInAs}</span>
        {props.signOut}
      </div>
      <h1 className="mb-0 mt-7 font-serif text-[clamp(2.4rem,7vw,3rem)] font-medium leading-[1.05]">{props.title}</h1>
      <p className="mb-0 mt-2.5 text-base text-muted">{props.subtitle}</p>

      {props.alert && <Alert {...props.alert} />}

      <form
        method="post"
        noValidate
        aria-busy={props.busy || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          props.onSubmit();
        }}
        className="mt-8 flex flex-col gap-[22px]"
      >
        <h2 className={sectionLabel}>{props.sections.couple}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field(props.brideField)}
          {field(props.groomField)}
        </div>

        <fieldset className="m-0 border-0 p-0" aria-describedby={`${formId}-role-hint`}>
          <legend className="mb-2.5 text-sm font-medium text-ink">{props.role.legend}</legend>
          {/* Native radios: one Tab stop, arrow keys move between options. */}
          <div className="flex gap-2.5">
            {props.role.options.map((o) => (
              <label key={o.value} className="cursor-pointer">
                <input
                  type="radio"
                  name={`${formId}-role`}
                  value={o.value}
                  checked={props.role.value === o.value}
                  disabled={props.role.disabled}
                  onChange={() => props.onRoleChange(o.value)}
                  className="peer sr-only"
                />
                <span className="flex h-11 items-center rounded-full border border-line bg-white px-[18px] text-[15px] font-medium text-ink transition-colors peer-checked:border-olive peer-checked:bg-sage-tint peer-checked:text-olive-deep peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-olive peer-disabled:cursor-not-allowed peer-disabled:opacity-85 hover:border-olive">
                  {o.label}
                </span>
              </label>
            ))}
          </div>
          <p id={`${formId}-role-hint`} className="m-0 mt-2 text-[13px] text-hint">
            {props.role.hint}
          </p>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor={storyId} className="text-sm font-medium text-ink">
            {props.story.label} <span className="ml-1 text-[13px] font-normal text-hint">{props.story.optionalLabel}</span>
          </label>
          <textarea
            ref={register("story")}
            id={storyId}
            rows={3}
            value={props.story.value}
            placeholder={props.story.placeholder}
            readOnly={props.story.disabled}
            aria-disabled={props.story.disabled || undefined}
            aria-invalid={storyHasError || undefined}
            aria-describedby={`${storyId}-${storyHasError ? "error" : "hint"}`}
            onChange={(e) => onFieldChange("story", e.target.value)}
            className={`w-full resize-y rounded-xl border px-4 py-3.5 text-base leading-normal text-ink placeholder:text-muted/80 aria-disabled:bg-cream aria-disabled:text-muted ${
              storyHasError ? "border-[1.5px] border-danger bg-danger-tint" : "border-line bg-white"
            }`}
          />
          {storyHasError && props.story.error ? (
            <p id={`${storyId}-error`} className="m-0 flex items-start gap-1.5 text-[13px] text-danger">
              <AlertCircleIcon size={16} className="mt-0.5 flex-none" />
              <span>
                <RichTextView parts={props.story.error} />
              </span>
            </p>
          ) : (
            <p id={`${storyId}-hint`} className="m-0 text-[13px] text-hint">
              {props.story.hint}
            </p>
          )}
        </div>

        <h2 className={`${sectionLabel} mt-1.5`}>{props.sections.wedding}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field(props.startField)}
          {field(props.endField)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field(props.cityField)}
          {field(props.venueField)}
        </div>
        <p className="-mt-1.5 mb-0 text-[13px] text-hint">{props.defaultsNote}</p>

        <button
          type="submit"
          aria-disabled={props.submit.disabled || undefined}
          onClick={(e) => {
            if (props.submit.disabled) e.preventDefault();
          }}
          className={`${primaryButton} mt-1.5`}
        >
          {props.submit.icon === "spinner" && <Spinner />}
          <span>{props.submit.label}</span>
        </button>
      </form>
    </>
  );
}
