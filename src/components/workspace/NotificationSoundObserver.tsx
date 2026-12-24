import { useEffect } from "react";
import {
  ensureNotificationAudioUnlocked,
  inferNotificationTone,
  isLoadingOnlyNotification,
  playNotificationSound,
} from "../../lib/notificationSound";

/**
 * Matches every module toast / action popup class rendered across Medilink-Desktop.
 */
export const HMIS_TOAST_SELECTOR = [
  ".module-toast",
  ".module-notice-toast",
  ".patient-action-toast",
  ".workflow-toast",
  ".appointment-toast",
  ".billing-toast",
  ".biomed-toast",
  ".blockchain-toast",
  ".canteen-toast",
  ".community-toast",
  ".consent-toast",
  ".cost-toast",
  ".doctor-toast",
  ".documents-toast",
  ".exec-toast",
  ".feedback-toast",
  ".helpdesk-toast",
  ".homecare-toast",
  ".hr-toast",
  ".ict-toast",
  ".infection-toast",
  ".insurance-toast",
  ".integrations-toast",
  ".inventory-toast",
  ".lab-toast",
  ".medical-director-toast",
  ".messaging-toast",
  ".nicu-toast",
  ".nursing-toast",
  ".nutrition-toast",
  ".orch-toast",
  ".paeds-toast",
  ".pharmacy-toast",
  ".physio-toast",
  ".prf-toast.show",
  ".qa-toast",
  ".radiology-toast",
  ".rcm-toast",
  ".referrals-toast",
  ".reports-toast",
  ".research-toast",
  ".security-toast",
  ".telemedicine-toast",
  ".wf-toast",
].join(", ");

const OBSERVED_CACHE = new WeakMap<HTMLElement, string>();

function processToastElement(el: HTMLElement): void {
  if (!el || el.nodeType !== 1) return;
  const rawText = String(el.textContent || "").replace(/[×x]\s*$/i, "").trim();
  if (!rawText) return;

  const isLoading = isLoadingOnlyNotification(rawText);
  const tone = isLoading ? "info" : inferNotificationTone(el.className || "", rawText);

  if (el.dataset.hmisToastTone !== tone) {
    el.dataset.hmisToastTone = tone;
  }
  if (!el.getAttribute("role")) {
    el.setAttribute("role", tone === "error" ? "alert" : "status");
  }
  if (!el.getAttribute("aria-live")) {
    el.setAttribute("aria-live", tone === "error" ? "assertive" : "polite");
  }

  if (isLoading) return;

  const previousText = OBSERVED_CACHE.get(el);
  if (previousText === rawText) return;
  OBSERVED_CACHE.set(el, rawText);

  playNotificationSound(tone, rawText);
}

function scanNode(node: Node): void {
  if (node.nodeType !== 1) return;
  const el = node as HTMLElement;
  if (el.matches?.(HMIS_TOAST_SELECTOR)) {
    processToastElement(el);
  }
  if (el.querySelectorAll) {
    const matches = el.querySelectorAll<HTMLElement>(HMIS_TOAST_SELECTOR);
    for (let i = 0; i < matches.length; i += 1) {
      processToastElement(matches[i]);
    }
  }
}

/**
 * Global observer that classifies every popup notification across all HMIS modules
 * with semantic `data-hmis-toast-tone` styling and plays a subtle synthesized sound.
 */
export function NotificationSoundObserver() {
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    ensureNotificationAudioUnlocked();

    if (document.body) {
      scanNode(document.body);
    }

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "childList") {
          for (let i = 0; i < mutation.addedNodes.length; i += 1) {
            scanNode(mutation.addedNodes[i]);
          }
          const target = mutation.target as HTMLElement | null;
          if (target?.closest) {
            const toastParent = target.closest<HTMLElement>(HMIS_TOAST_SELECTOR);
            if (toastParent) processToastElement(toastParent);
          }
        } else if (mutation.type === "characterData") {
          const parent = mutation.target.parentElement;
          const toastParent = parent?.closest?.<HTMLElement>(HMIS_TOAST_SELECTOR);
          if (toastParent) processToastElement(toastParent);
        } else if (mutation.type === "attributes") {
          const el = mutation.target as HTMLElement;
          if (el.matches?.(HMIS_TOAST_SELECTOR)) {
            processToastElement(el);
          } else if (el.classList?.contains("prf-toast") && !el.classList.contains("show")) {
            OBSERVED_CACHE.delete(el);
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  return null;
}
