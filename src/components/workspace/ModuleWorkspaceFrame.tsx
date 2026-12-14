import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, PanelLeft } from "lucide-react";
import { apiFetch } from "../../lib/apiClient";
import { navigateToPath } from "../../lib/navigation";
import { isAdminLikeRole } from "../../lib/utils";
import { useAppStore } from "../../store/appStore";
import {
  getModuleWorkspaceConfig,
  type WorkspaceNavItem,
} from "../../modules/moduleWorkspaceConfig";
import type { SelectedRecordData } from "../layout/RecordDetailModal";
import { InlineRecordInspector } from "./InlineRecordInspector";
import { ModuleInternalSidebar } from "./ModuleInternalSidebar";
import { OrderInbox } from "../layout/OrderInbox";

const COLLAPSE_PREF_KEY = "hmis.moduleSidebarCollapsed";

type ModuleWorkspaceFrameProps = {
  moduleId: number;
  children: React.ReactNode;
  userRole?: string;
};

export function ModuleWorkspaceFrame({ moduleId, children, userRole }: ModuleWorkspaceFrameProps) {
  const { user } = useAppStore();
  const isAdmin = isAdminLikeRole(userRole ?? user?.role);
  const config = useMemo(() => getModuleWorkspaceConfig(moduleId), [moduleId]);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(COLLAPSE_PREF_KEY) === "true";
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeItemId, setActiveItemId] = useState<string>("overview");
  const [waitingCount, setWaitingCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [inlineRecord, setInlineRecord] = useState<SelectedRecordData | null>(null);
  const [inlineOrderDest, setInlineOrderDest] = useState<string | null>(null);
  const mainContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveItemId(config?.items[0]?.id || "overview");
    setInlineRecord(null);
    setInlineOrderDest(null);
    setMobileOpen(false);
  }, [moduleId, config?.items]);

  // Listen for inline record inspections and orders inbox inside opened modules
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOpenRecord = (event: Event) => {
      const detail = (event as CustomEvent<{ record?: SelectedRecordData | null }>).detail;
      if (detail?.record) {
        setInlineOrderDest(null);
        setInlineRecord(detail.record);
      }
    };
    const onCloseRecord = () => setInlineRecord(null);
    const onOpenOrders = (event: Event) => {
      const dest = (event as CustomEvent<{ destinationModule?: string }>).detail?.destinationModule;
      if (dest) {
        setInlineRecord(null);
        setInlineOrderDest(dest);
      }
    };
    window.addEventListener("hmis:open-inline-record", onOpenRecord);
    window.addEventListener("hmis:close-inline-record", onCloseRecord);
    window.addEventListener("hmis:open-module-orders", onOpenOrders);
    return () => {
      window.removeEventListener("hmis:open-inline-record", onOpenRecord);
      window.removeEventListener("hmis:close-inline-record", onCloseRecord);
      window.removeEventListener("hmis:open-module-orders", onOpenOrders);
    };
  }, []);

  // Load real waiting queue count only when module owns a queue department
  useEffect(() => {
    const deptId = config?.queueDepartmentId;
    if (!deptId) {
      setWaitingCount(0);
      return;
    }
    let cancelled = false;
    const loadWaiting = async () => {
      try {
        const res = await apiFetch(`/outpatient/queue/board?departmentId=${encodeURIComponent(deptId)}`);
        const data = await res.json().catch(() => null);
        const tokens = Array.isArray(data?.tokens)
          ? data.tokens
          : Array.isArray(data?.data?.tokens)
          ? data.data.tokens
          : Array.isArray(data)
          ? data
          : [];
        if (!cancelled) setWaitingCount(tokens.length);
      } catch {
        if (!cancelled) setWaitingCount(0);
      }
    };
    void loadWaiting();
    const onQueued = () => void loadWaiting();
    if (typeof window !== "undefined") {
      window.addEventListener("hmis:patient-queued", onQueued);
    }
    return () => {
      cancelled = true;
      if (typeof window !== "undefined") {
        window.removeEventListener("hmis:patient-queued", onQueued);
      }
    };
  }, [config?.queueDepartmentId]);

  // Load real incoming orders count only when module is an order receiver
  useEffect(() => {
    const dest = config?.orderDestination;
    if (!dest) {
      setOrderCount(0);
      return;
    }
    let cancelled = false;
    const loadOrders = async () => {
      try {
        const res = await apiFetch(
          `/orchestration/orders?destinationModule=${encodeURIComponent(dest)}&status=ORDERED,SUBMITTED,ROUTED,RECEIVED,ACKNOWLEDGED,READY,SCHEDULED,IN_PROGRESS`,
        );
        const data = await res.json().catch(() => null);
        const rows = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        if (!cancelled) setOrderCount(rows.length);
      } catch {
        if (!cancelled) setOrderCount(0);
      }
    };
    void loadOrders();
    const refresh = () => void loadOrders();
    if (typeof window !== "undefined") {
      window.addEventListener("hmis:clinical-order-created", refresh);
      window.addEventListener("hmis:clinical-order-updated", refresh);
    }
    return () => {
      cancelled = true;
      if (typeof window !== "undefined") {
        window.removeEventListener("hmis:clinical-order-created", refresh);
        window.removeEventListener("hmis:clinical-order-updated", refresh);
      }
    };
  }, [config?.orderDestination]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(COLLAPSE_PREF_KEY, String(next));
      }
      return next;
    });
  };

  const triggerMatchingDomControl = (labelHint: string) => {
    const root = mainContainerRef.current;
    if (!root) return false;
    const needle = labelHint.trim().toLowerCase();
    const candidates = Array.from(
      root.querySelectorAll<HTMLButtonElement>(
        "nav button, [role='tablist'] button, .nursing-tabs button, .pv-tabs button, .qa-tabs button, .ipc-tabs button, .governance-tabs button, .integrations-tabs button, .billing-action-bar button, .nursing-header-actions button, .pv-header-actions button, .module-actions button, .medical-director-actions button, .medical-director-toolbar button, .messaging-actions button, .canteen-actions button, .feedback-actions button, .consent-actions button, .documents-actions button, .orch-actions button, .research-actions button, .blood-tabs button, .biomed-tabs button, .cost-actions button, .ai-actions button, .doctors-actions button, .wf-tabs button, .hr-tabs button, .inventory-tabs button, .ict-tabs button",
      ),
    );
    const exact = candidates.find((btn) => btn.textContent?.trim().toLowerCase() === needle);
    const fuzzy = exact || candidates.find((btn) => btn.textContent?.trim().toLowerCase().includes(needle));
    if (fuzzy && !fuzzy.disabled) {
      fuzzy.click();
      return true;
    }
    return false;
  };

  const closeDockedOverlays = () => {
    const root = mainContainerRef.current;
    if (!root) return;
    const activeBackdrop = root.querySelector<HTMLElement>(
      ".modal-overlay, .module-form-overlay, .module-form-backdrop, .module-modal-backdrop, .accounting-modal-backdrop, .ai-modal-backdrop, .exec-modal-backdrop, .biomed-modal-backdrop, .cdss-modal-backdrop, .research-modal-backdrop, .community-modal-backdrop, .consent-modal-backdrop, .cost-modal-backdrop, .dental-modal-backdrop, .doctor-modal-backdrop, .documents-modal-backdrop, .feedback-modal-backdrop, .helpdesk-modal-backdrop, .homecare-modal-backdrop, .hr-modal-backdrop, .icu-modal-backdrop, .ict-modal-backdrop, .insurance-modal-backdrop, .ipc-modal-backdrop, .maternity-modal-backdrop, .nicu-modal-backdrop, .nutrition-modal-backdrop, .orch-modal-backdrop, .paeds-modal-backdrop, .payroll-modal-backdrop, .pos-sale-modal, .qa-modal-backdrop, .queue-form-overlay, .rcm-modal-backdrop, .referrals-modal-backdrop, .reports-modal-backdrop, .security-user-detail-overlay, .wf-modal-backdrop",
    );
    if (!activeBackdrop) return;
    const closeBtn = activeBackdrop.querySelector<HTMLButtonElement>(
      ".module-modal-close, .modal-close-btn, .module-form-close, .pos-modal-close, button[aria-label*='close' i], button[aria-label*='cancel' i]",
    );
    if (closeBtn && !closeBtn.disabled) {
      closeBtn.click();
    } else if (activeBackdrop !== root) {
      activeBackdrop.click();
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && (inlineRecord || inlineOrderDest)) {
        setInlineRecord(null);
        setInlineOrderDest(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inlineRecord, inlineOrderDest]);

  const handleSelectItem = (item: WorkspaceNavItem) => {
    setActiveItemId(item.id);
    setInlineRecord(null);
    setInlineOrderDest(null);
    if (item.target.kind === "overview" || item.target.kind === "tab" || item.target.kind === "subpath") {
      closeDockedOverlays();
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("hmis:workspace-section-select", {
          detail: { moduleId, itemId: item.id, target: item.target },
        }),
      );
    }

    const { target } = item;
    if (target.kind === "overview") {
      mainContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      if (config?.items[0]?.target.kind === "tab") {
        triggerMatchingDomControl(config.items[0].target.buttonMatch || config.items[0].label);
      } else {
        // Trigger first overview/default tab if present
        triggerMatchingDomControl("Overview");
      }
      return;
    }

    if (target.kind === "subpath") {
      navigateToPath(target.path);
      return;
    }

    if (target.kind === "event") {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(target.eventName, { detail: target.detail }));
      }
      return;
    }

    if (target.kind === "tab") {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("hmis:workspace-tab-select", {
            detail: { moduleId, tabKey: target.tabKey },
          }),
        );
      }
      if (target.buttonMatch) {
        triggerMatchingDomControl(target.buttonMatch);
      }
      return;
    }

    if (target.kind === "action") {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("hmis:workspace-action-select", {
            detail: { moduleId, actionId: item.id, modalKey: target.modalKey, label: target.buttonMatch },
          }),
        );
      }
      triggerMatchingDomControl(target.buttonMatch);
    }
  };

  if (!config) {
    return <div className="w-full">{children}</div>;
  }

  const activeItem = config.items.find((i) => i.id === activeItemId) || config.items[0];

  return (
    <div className="ml-workspace-shell" data-module-id={moduleId}>
      <ModuleInternalSidebar
        config={config}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        activeItemId={activeItemId}
        waitingCount={waitingCount}
        orderCount={orderCount}
        isAdmin={isAdmin}
        onToggleCollapse={toggleCollapse}
        onSelectItem={handleSelectItem}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="ml-workspace-body">
        <div className="ml-workspace-top-strip">
          <div className="ml-workspace-breadcrumb">
            <button
              type="button"
              className="ml-mobile-nav-trigger"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Open module navigation menu"
            >
              <PanelLeft size={14} />
              <span>Menu</span>
            </button>
            <span>{config.layer}</span>
            <span className="ml-workspace-breadcrumb-sep">/</span>
            <span>{config.title}</span>
            {activeItem ? (
              <>
                <span className="ml-workspace-breadcrumb-sep">/</span>
                <strong>{activeItem.label}</strong>
              </>
            ) : null}
            {inlineRecord ? (
              <>
                <span className="ml-workspace-breadcrumb-sep">/</span>
                <strong>{inlineRecord.primaryTitle}</strong>
              </>
            ) : null}
          </div>

          {inlineRecord ? (
            <button
              type="button"
              className="ml-btn ml-btn-secondary ml-btn-sm"
              onClick={() => setInlineRecord(null)}
            >
              <ArrowLeft size={14} /> Back to {config.title}
            </button>
          ) : null}
        </div>

        <div className="ml-workspace-main-wrap">
          <div ref={mainContainerRef} className="ml-workspace-main custom-scrollbar">
            <div className="ml-workspace-main-inner">
              <div style={inlineRecord || inlineOrderDest ? { display: "none" } : undefined}>{children}</div>
              {inlineOrderDest ? (
                <OrderInbox
                  inline
                  destinationModule={inlineOrderDest}
                  onClose={() => setInlineOrderDest(null)}
                />
              ) : null}
              {inlineRecord ? (
                <InlineRecordInspector
                  record={inlineRecord}
                  onClose={() => setInlineRecord(null)}
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
