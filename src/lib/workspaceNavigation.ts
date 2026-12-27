import { createContext, useContext, useEffect, useRef, type Context } from "react";
import type { WorkspaceNavTarget } from "../modules/moduleWorkspaceConfig";

export type WorkspaceShellContextValue = {
  inWorkspace: boolean;
  moduleId: number | null;
  activeItemId: string;
};

const WORKSPACE_CTX_GLOBAL_KEY = "__hmisWorkspaceShellContext";

export const WorkspaceShellContext: Context<WorkspaceShellContextValue> =
  (globalThis as Record<string, any>)[WORKSPACE_CTX_GLOBAL_KEY] ??
  ((globalThis as Record<string, any>)[WORKSPACE_CTX_GLOBAL_KEY] = createContext<WorkspaceShellContextValue>({
    inWorkspace: false,
    moduleId: null,
    activeItemId: "overview",
  }));

export function useWorkspaceShell(): WorkspaceShellContextValue {
  return useContext(WorkspaceShellContext);
}

type SyncOptions<T extends string> = {
  moduleId?: number | number[];
  validTabs?: readonly T[];
  onTab?: (tabKey: T) => void;
  onOverview?: () => void;
  onAction?: (actionId: string, modalKey?: string, label?: string) => void;
};

/**
 * Connects a module view directly to `ModuleInternalSidebar` events so clicking
 * any sidebar link updates view state reliably without duplicating tab bars in the page.
 */
export function useWorkspaceSectionSync<T extends string>({
  moduleId,
  validTabs,
  onTab,
  onOverview,
  onAction,
}: SyncOptions<T>) {
  const callbacksRef = useRef({ validTabs, onTab, onOverview, onAction });
  callbacksRef.current = { validTabs, onTab, onOverview, onAction };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const matchesModule = (evModuleId?: number) => {
      if (moduleId === undefined || evModuleId === undefined) return true;
      return Array.isArray(moduleId) ? moduleId.includes(evModuleId) : moduleId === evModuleId;
    };

    const handleSection = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          moduleId?: number;
          itemId?: string;
          target?: WorkspaceNavTarget;
        }>
      ).detail;
      if (!detail || !matchesModule(detail.moduleId)) return;

      const { target } = detail;
      const { validTabs: tabs, onTab: handleTab, onOverview: handleOverview, onAction: handleAction } =
        callbacksRef.current;

      if (target?.kind === "overview") {
        handleOverview?.();
        return;
      }
      if (target?.kind === "tab" && target.tabKey) {
        if (!tabs || tabs.includes(target.tabKey as T)) {
          handleTab?.(target.tabKey as T);
        }
        return;
      }
      if (target?.kind === "action") {
        if (handleAction) {
          event.preventDefault();
          handleAction(detail.itemId || "", target.modalKey, target.buttonMatch);
        }
      }
    };

    const handleTabOnly = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleId?: number; tabKey?: string }>).detail;
      if (!detail?.tabKey || !matchesModule(detail.moduleId)) return;
      const { validTabs: tabs, onTab: handleTab } = callbacksRef.current;
      if (!tabs || tabs.includes(detail.tabKey as T)) {
        handleTab?.(detail.tabKey as T);
      }
    };

    const handleActionOnly = (event: Event) => {
      const detail = (
        event as CustomEvent<{ moduleId?: number; actionId?: string; modalKey?: string; label?: string }>
      ).detail;
      if (!detail || !matchesModule(detail.moduleId)) return;
      if (callbacksRef.current.onAction) {
        event.preventDefault();
        callbacksRef.current.onAction(detail.actionId || "", detail.modalKey, detail.label);
      }
    };

    window.addEventListener("hmis:workspace-section-select", handleSection);
    window.addEventListener("hmis:workspace-tab-select", handleTabOnly);
    window.addEventListener("hmis:workspace-action-select", handleActionOnly);
    return () => {
      window.removeEventListener("hmis:workspace-section-select", handleSection);
      window.removeEventListener("hmis:workspace-tab-select", handleTabOnly);
      window.removeEventListener("hmis:workspace-action-select", handleActionOnly);
    };
  }, [Array.isArray(moduleId) ? moduleId.join(",") : moduleId]);
}
