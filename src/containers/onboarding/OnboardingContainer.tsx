"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { AuthShell } from "@/presentation/auth/AuthShell";
import { OnboardingFormView } from "@/presentation/onboarding/OnboardingFormView";
import { OnboardingDoneView } from "@/presentation/onboarding/OnboardingDoneView";
import { PreviewCard, SaveTheDate } from "@/presentation/onboarding/PreviewCard";
import type { AlertMessage, FormField, PartnerRole, RichText } from "@/presentation/onboarding/types";
import { ApiError } from "@/services/api/errors";
import { weddingService, type Wedding } from "@/services/weddings";
import { SignOutContainer } from "../auth/SignOutContainer";
import { fieldErrorsFrom, generalAlert, problemFor, rateLimitSeconds, type GeneralProblem } from "../auth/errors";
import { useFocusRequest } from "../auth/hooks";
import { usePageTitle } from "../auth/usePageTitle";
import { firstInvalid } from "../auth/validation";
import { copy, shell } from "./onboardingContent";
import { coupleNames, firstName, formatDateRange } from "./format";
import { FIELD_ORDER, validate, type OnboardingField, type OnboardingValues } from "./validation";

const EMPTY: OnboardingValues = {
  brideName: "",
  groomName: "",
  story: "",
  startDate: "",
  endDate: "",
  city: "",
  venueName: "",
};

/**
 * Onboarding: one form that creates the wedding, then the confirmation screen.
 * `today` and `latestStart` (YYYY-MM-DD, wedding time zone) come from the server so the form's date
 * rules match the API's.
 */
export function OnboardingContainer({ email, today, latestStart }: { email: string; today: string; latestStart: string }) {
  const router = useRouter();
  const [values, setValues] = useState<OnboardingValues>(EMPTY);
  const [role, setRole] = useState<PartnerRole>("bride");
  const [errors, setErrors] = useState<Partial<Record<OnboardingField, RichText>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<AlertMessage | undefined>();
  const [problem, setProblem] = useState<GeneralProblem | null>(null);
  const [created, setCreated] = useState<Wedding | null>(null);
  const [focusRequest, focus] = useFocusRequest<OnboardingField>();
  usePageTitle(created ? copy.doneTitle : copy.pageTitle);

  function change(name: string, value: string) {
    const field = name as OnboardingField;
    setValues((prev) => {
      const next = { ...prev, [field]: value };
      // Most weddings are one day: fill the end date when the start date is first chosen,
      // and keep them together while the end date simply mirrors the start.
      if (field === "startDate" && (!prev.endDate || prev.endDate === prev.startDate)) next.endDate = value;
      return next;
    });
    // Changing the start date can fix or change an end-date problem, so clear both.
    const clears: OnboardingField[] = field === "startDate" ? ["startDate", "endDate"] : [field];
    setErrors((prev) => (clears.some((c) => prev[c]) ? { ...prev, ...Object.fromEntries(clears.map((c) => [c, undefined])) } : prev));
  }

  function showFieldErrors(found: Partial<Record<OnboardingField, RichText>>) {
    setErrors(found);
    const count = Object.values(found).filter(Boolean).length;
    setAlert({ tone: "error", icon: "alert", ...copy.alerts.fieldsNeedLook(count) });
    const first = firstInvalid(found, FIELD_ORDER);
    if (first) focus(first);
  }

  async function submit() {
    if (submitting) return;
    const found = validate(values, today, latestStart);
    if (Object.keys(found).length) {
      showFieldErrors(Object.fromEntries(Object.entries(found).map(([k, m]) => [k, [m as string]])));
      return;
    }

    setSubmitting(true);
    setAlert(undefined);
    setProblem(null);
    try {
      const wedding = await weddingService.create({
        brideName: values.brideName.trim(),
        groomName: values.groomName.trim(),
        creatorRole: role,
        story: values.story.trim(),
        startDate: values.startDate,
        endDate: values.endDate,
        city: values.city.trim(),
        venueName: values.venueName.trim(),
      });
      setCreated(wedding);
    } catch (err) {
      setSubmitting(false);
      const fieldErrors = fieldErrorsFrom(err, FIELD_ORDER);
      const wait = rateLimitSeconds(err);
      if (err instanceof ApiError && err.status === 401) {
        router.replace(routes.signIn);
      } else if (err instanceof ApiError && err.code === "wedding_exists") {
        router.replace(routes.dashboard);
      } else if (fieldErrors) {
        showFieldErrors(fieldErrors);
      } else if (wait) {
        setAlert({ tone: "warning", icon: "lock", ...copy.alerts.rateLimited });
      } else {
        const p = problemFor(err);
        setProblem(p);
        setAlert(generalAlert(p));
      }
    }
  }

  if (created) {
    // Which partner you are comes from the server, so it is right even for a returned existing wedding.
    const me = created.you ?? role;
    const you = me === "bride" ? created.partners.bride : created.partners.groom;
    const partner = me === "bride" ? created.partners.groom : created.partners.bride;
    const d = copy.done;
    return (
      <AuthShell
        {...shell}
        wide
        asideBody={
          <SaveTheDate
            eyebrow={d.saveTheDate}
            names={coupleNames(you, partner)}
            lines={[
              [formatDateRange(created.startDate, created.endDate), created.venue.city].filter(Boolean).join(" · "),
              created.venue.name,
            ].filter(Boolean)}
          />
        }
      >
        <OnboardingDoneView
          greeting={{ start: d.greetingStart, name: firstName(you), end: d.greetingEnd }}
          summary={d.summary(created.daysToGo)}
          steps={d.steps(firstName(partner)).map((s) => ({ ...s, link: { href: routes.dashboard, label: s.title } }))}
          primary={{ href: routes.dashboard, label: d.primary }}
          footnote={d.footnote}
        />
      </AuthShell>
    );
  }

  const you = role === "bride" ? values.brideName : values.groomName;
  const partner = role === "bride" ? values.groomName : values.brideName;
  const previewNames = coupleNames(you, partner) || copy.preview.namesPlaceholder;
  const previewMeta =
    [formatDateRange(values.startDate, values.endDate), values.city.trim()].filter(Boolean).join(" · ") ||
    copy.preview.metaPlaceholder;

  const f = copy.fields;
  const textField = (
    name: OnboardingField,
    labels: { label: string; optionalLabel?: string; placeholder?: string; hint?: string },
    type: FormField["type"],
    autoComplete: string,
  ): FormField => ({
    name,
    type,
    autoComplete,
    ...labels,
    value: values[name],
    error: errors[name],
    disabled: submitting,
  });

  return (
    <AuthShell
      {...shell}
      wide
      asideFooter={<PreviewCard label={copy.preview.label} names={previewNames} meta={previewMeta} />}
    >
      <OnboardingFormView
        signedInAs={copy.signedInAs(email)}
        signOut={<SignOutContainer variant="link" />}
        title={copy.title}
        subtitle={copy.subtitle}
        alert={alert}
        sections={copy.sections}
        brideField={textField("brideName", f.bride, "text", "off")}
        groomField={textField("groomName", f.groom, "text", "off")}
        role={{ ...copy.role, value: role, disabled: submitting }}
        story={{ ...copy.story, value: values.story, error: errors.story, disabled: submitting }}
        startField={textField("startDate", f.start, "date", "off")}
        endField={textField("endDate", f.end, "date", "off")}
        cityField={textField("city", f.city, "text", "address-level2")}
        venueField={textField("venueName", f.venue, "text", "off")}
        defaultsNote={copy.defaultsNote}
        submit={{
          label: submitting ? copy.submitting : problem ? copy.retry : copy.submit,
          icon: submitting ? "spinner" : undefined,
          disabled: submitting,
        }}
        busy={submitting}
        focusRequest={focusRequest}
        onFieldChange={change}
        onRoleChange={setRole}
        onSubmit={submit}
      />
    </AuthShell>
  );
}
