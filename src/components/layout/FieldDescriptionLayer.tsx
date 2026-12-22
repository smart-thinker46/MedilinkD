import { useEffect } from "react";

const DESCRIPTION_RULES: Array<[RegExp, string]> = [
  [/\b(?:patient|client)\b/i, "Select the patient this record applies to."],
  [/\b(?:full\s*name|first\s*name|last\s*name|middle\s*name|surname|given\s*name|mother.*name|father.*name|guardian.*name|contact\s*name|witness\s*name|clinician\s*name|doctor\s*name|nurse\s*name|staff\s*name)\b/i, "Enter the person's official name."],
  [/\b(?:date|dob|birth|expiry|due\s*date)\b/i, "Choose the applicable date."],
  [/\b(?:time|duration|length\s*of\s*stay|minutes|hours)\b/i, "Enter the relevant time or duration."],
  [/\b(?:status|state|outcome|decision)\b/i, "Choose the current status or outcome."],
  [/\b(?:type|category|class|classification|source)\b/i, "Choose the option that best describes this record."],
  [/\b(?:department|ward|unit|location|bay|room)\b(?!.*\b(?:cost|price|stock|purchase|blood)\b)/i, "Select the responsible department or location."],
  [/\b(?:phone|mobile|cell|outbound.*number|caller.*id|telephone)\b/i, "Enter a reachable telephone or contact number."],
  [/\b(?:doctor|clinician|prescriber|nurse|practitioner|assigned\s*staff|staff\s*member)\b(?!.*\bnumber\b)/i, "Select the responsible staff member."],
  [/\b(?:email)\b/i, "Enter a valid email address."],
  [/\b(?:address|county|village|residence)\b/i, "Enter the relevant location details."],
  [/\b(?:amount|cost|price|salary|revenue|budget|limit|fee|charge|discount)\b/i, "Enter the amount in the configured currency."],
  [/\b(?:quantity|qty|dose|dosage|volume)\b/i, "Enter the applicable quantity."],
  [/\b(?:priority|severity|risk\s*level)\b/i, "Choose the appropriate priority or risk level."],
  [/\b(?:reason|indication|diagnosis|symptom|complaint)\b/i, "Explain the reason or clinical indication."],
  [/\b(?:note|comment|instruction|detail|description|history|finding|assessment|plan)\b/i, "Add the relevant notes and supporting details."],
  [/\b(?:password|passcode)\b|\bpin\b/i, "Enter the secure credential for this account."],
  [/\b(?:username|login)\b/i, "Enter the account identifier."],
  [/\b(?:code|mrn|reference|token)\b|\bid\b/i, "Enter the corresponding identifier."],
  [/\b(?:file|upload|attachment|image|photo|document)\b/i, "Attach supporting evidence if available."],
  [/\b(?:consent|approval|authori[sz]ation)\b/i, "Record the required approval or consent."],
];

function extractLabelHeadingText(label: HTMLLabelElement): string {
  const clone = label.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("input, select, textarea, small, .form-helper, .ml-form-hint, [data-field-description]").forEach((el) => el.remove());
  return (clone.textContent || "").replace(/\*/g, "").replace(/\s+/g, " ").trim();
}

function descriptionFor(labelText: string): string | null {
  const normalized = labelText.replace(/\*/g, "").replace(/\s+/g, " ").trim();
  if (!normalized) return null;
  // Only return a description when a specific rule matches.
  // Never fall back to the generic "Provide the information required…" text.
  return DESCRIPTION_RULES.find(([pattern]) => pattern.test(normalized))?.[1] ?? null;
}

/** Returns true if the label wraps a filter / search / utility control that
 *  should not receive a field description. */
function isFilterOrSearchControl(
  label: HTMLLabelElement,
  control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
): boolean {
  // Explicit text-based exclusions on the label text
  if (/search|filter|sort|select all|remember|agree|confirm|active/i.test(label.textContent || ""))
    return true;
  // Input placeholder looks like a search / filter hint
  if (
    control instanceof HTMLInputElement &&
    /search|filter|find|look/i.test(control.placeholder || "")
  )
    return true;
  // The control or any ancestor carries a filter/search CSS class
  const filterClasses =
    /pv-search|search-bar|filter-bar|filter-row|filter-group|toolbar|worklist-filter/i;
  let el: Element | null = control;
  while (el && el !== document.body) {
    if (filterClasses.test(el.className || "")) return true;
    el = el.parentElement;
  }
  return false;
}

function isExcludedLabel(label: HTMLLabelElement) {
  if (label.dataset.descriptionAdded === "true") return true;
  if (label.closest(".call-center-modal, .cc-form-modal, .no-auto-desc, [data-manual-descriptions]")) {
    return true;
  }
  if (
    label.querySelector(
      "small, .form-helper, .doctor-field-hint, .field-description, .cc-field-hint, [data-field-description]",
    )
  )
    return true;
  const control = label.querySelector(
    "input, select, textarea",
  ) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  if (!control) return true;
  if (control instanceof HTMLInputElement && ["checkbox", "radio"].includes(control.type))
    return true;
  if (isFilterOrSearchControl(label, control)) return true;
  return false;
}

function addDescriptions(root: ParentNode) {
  const labels = root.querySelectorAll<HTMLLabelElement>("label");
  labels.forEach((label) => {
    if (isExcludedLabel(label)) return;
    const control = label.querySelector("input, select, textarea");
    if (!control || !label.isConnected || !label.contains(control)) return;
    const text = descriptionFor(extractLabelHeadingText(label));
    // Skip if no specific description matched — never show the generic fallback.
    if (!text) {
      label.dataset.descriptionAdded = "true"; // mark so we don't re-process
      return;
    }
    const heading =
      label.querySelector(":scope > span, :scope > strong, :scope > b") || label.firstChild;
    const description = document.createElement("small");
    description.className = "global-form-field-description";
    description.setAttribute("data-field-description", "true");
    description.textContent = text;
    try {
      if (
        heading &&
        heading.nodeType === Node.ELEMENT_NODE &&
        (heading as Element).parentNode === label
      ) {
        (heading as Element).parentNode?.insertBefore(description, heading.nextSibling);
      } else {
        const parent = control.parentNode;
        if (!parent || !parent.contains(control)) return;
        parent.insertBefore(description, control);
      }
      label.dataset.descriptionAdded = "true";
    } catch {
      // Retried on observer commit if replaced
    }
  });
}

export function FieldDescriptionLayer() {
  useEffect(() => {
    addDescriptions(document.body);
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) addDescriptions(node as Element);
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
}

