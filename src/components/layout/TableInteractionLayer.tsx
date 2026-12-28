import React, { useEffect, useState } from "react";
import { MODULE_BY_ID } from "../../lib/moduleCatalog";
import {
  RecordDetailModal,
  SelectedRecordData,
  RecordField,
  RecordAction,
} from "./RecordDetailModal";
import {
  StatCardDetailModal,
  SelectedStatData,
  StatMatchingRow,
} from "./StatCardDetailModal";

type TableInteractionLayerProps = {
  activeModuleId?: number | null;
};

/**
 * Enterprise Table and Metric Interaction Layer for Medilink-Desktop.
 * Enhances all tables and stat cards with click-to-view detail screens,
 * pagination, keyboard navigation, and metric inspection.
 */
export function TableInteractionLayer({ activeModuleId }: TableInteractionLayerProps) {
  const [selectedRecord, setSelectedRecord] = useState<SelectedRecordData | null>(null);
  const [selectedStat, setSelectedStat] = useState<SelectedStatData | null>(null);

  // Keyboard shortcut (Escape) to close open modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedRecord) setSelectedRecord(null);
        if (selectedStat) setSelectedStat(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRecord, selectedStat]);

  useEffect(() => {
    let activeWrap: HTMLElement | null = null;
    let backdrop: HTMLDivElement | null = null;
    const cleanups: Array<() => void> = [];
    const paginationCleanups: Array<() => void> = [];
    const paginationRefreshers: Array<() => void> = [];

    // Helper to determine status pill styling based on keywords
    const getBadgeType = (text: string): "success" | "warning" | "danger" | "info" | "neutral" => {
      const lower = text.toLowerCase();
      if (lower.includes("active") || lower.includes("done") || lower.includes("completed") || lower.includes("paid") || lower.includes("approved") || lower.includes("discharged") || lower.includes("normal") || lower.includes("verified")) {
        return "success";
      }
      if (lower.includes("pending") || lower.includes("in progress") || lower.includes("waiting") || lower.includes("hold") || lower.includes("triaged") || lower.includes("scheduled")) {
        return "warning";
      }
      if (lower.includes("critical") || lower.includes("urgent") || lower.includes("danger") || lower.includes("failed") || lower.includes("cancelled") || lower.includes("deceased") || lower.includes("overdue") || lower.includes("rejected")) {
        return "danger";
      }
      if (lower.includes("info") || lower.includes("routine") || lower.includes("review") || lower.includes("admitted") || lower.includes("transferred")) {
        return "info";
      }
      return "neutral";
    };

    // Helper to extract clean record data from a clicked table row
    const extractRecordFromRow = (row: HTMLTableRowElement, table: HTMLTableElement): SelectedRecordData => {
      const catalogModule = activeModuleId ? MODULE_BY_ID.get(activeModuleId) : undefined;
      // Find module header or title
      const root = row.closest("main, .pv-page, .nursing-view, .desktop-main-scroll") || document.body;
      const domHeading = root.querySelector("h1, h2, .pv-header-title, .module-title")?.textContent?.trim();
      const moduleHeading =
        catalogModule?.name ||
        (domHeading && !/medilink hmis/i.test(domHeading) ? domHeading : undefined) ||
        "Patient Management";

      // Find nearest section or card title
      const sectionHeading =
        row.closest("section, .pv-card, .data-card, article")?.querySelector("h2, h3, h4, .pv-card-title")?.textContent?.trim() ||
        table.getAttribute("aria-label") ||
        `${moduleHeading} Records`;

      // Extract column headers
      const headers: string[] = [];
      const thead = table.tHead;
      if (thead) {
        const thCells = Array.from(thead.querySelectorAll("th, td"));
        thCells.forEach((th, i) => {
          headers.push(th.textContent?.trim() || `Column ${i + 1}`);
        });
      }

      const cells = Array.from(row.cells);
      const fields: RecordField[] = [];
      let primaryTitle = "";
      let recordId = "";
      let statusBadgeText = "";
      const actions: RecordAction[] = [];

      const ICON_ONLY_LABELS = new Set([
        "description",
        "visibility",
        "edit",
        "delete",
        "close",
        "more_vert",
        "more_horiz",
        "menu",
        "check",
        "add",
        "remove",
        "search",
        "refresh",
        "×",
        "✕",
        "⛶",
      ]);

      let explicitPatientId = row.dataset.patientId || "";
      let explicitPatientMrn = row.dataset.patientMrn || row.dataset.mrn || "";
      let hasPatientColumnWithName = false;
      const explicitRecordId = row.dataset.recordId || "";

      cells.forEach((cell, idx) => {
        const headerLabel = (headers[idx] || `Field ${idx + 1}`).trim();
        const headerLower = headerLabel.toLowerCase();
        const isActionColumn = /^actions?$|^manage$|^ops$/i.test(headerLabel);

        // Extract action buttons from this cell if any (skip icon-only / ligature noise)
        const buttons = Array.from(cell.querySelectorAll<HTMLButtonElement>("button, a.btn, [role='button']"));
        buttons.forEach((btn) => {
          const rawLabel = (btn.getAttribute("aria-label") || btn.getAttribute("title") || btn.textContent || "").trim();
          const normalized = rawLabel.toLowerCase();
          if (!rawLabel || rawLabel.length <= 1 || ICON_ONLY_LABELS.has(normalized)) {
            return;
          }
          if (!actions.some((a) => a.label === rawLabel)) {
            actions.push({
              label: rawLabel,
              onClick: () => {
                btn.click();
              },
              variant: normalized.includes("delete") || normalized.includes("cancel") || normalized.includes("remove")
                ? "danger"
                : normalized.includes("edit") || normalized.includes("open") || normalized.includes("view")
                ? "primary"
                : "secondary",
            });
          }
        });

        // Skip pure action columns so button labels never pollute detail fields
        if (isActionColumn) return;

        // Cell text content (excluding action buttons and decorative icons)
        const nonButtonNodes: string[] = [];
        cell.childNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            nonButtonNodes.push(node.textContent?.trim() || "");
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            const el = node as HTMLElement;
            if (!el.matches("button, a, svg, [role='button'], .material-icons, .material-symbols-outlined")) {
              nonButtonNodes.push(el.textContent?.trim() || "");
            }
          }
        });
        let cellText = nonButtonNodes.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
        if (!cellText && buttons.length === 0) {
          cellText = (cell.textContent || "").replace(/\s+/g, " ").trim();
        }
        if (!cellText || cellText === "—" || cellText === "-" || cellText === "[object Object]") {
          return;
        }

        // Check for pill / badge in cell
        const badgeEl = cell.querySelector(".status-badge, .badge, .pv-badge, .pill, [class*='badge'], [class*='pill'], [class*='status']");
        const isBadge = Boolean(badgeEl) || /\b(status|priority|severity|state)\b/.test(headerLower);

        fields.push({
          label: headerLabel,
          value: cellText,
          isBadge,
          badgeType: isBadge ? getBadgeType(cellText) : undefined,
        });

        const cleanedIdCandidate = cellText.replace(/^#\s*/, "").trim();

        // Capture explicit patient MRN/ID strictly (never confuse fleet/invoice/order codes!)
        if (!explicitPatientMrn && (/\b(mrn|patient\s*code|patient\s*no|reg\s*no)\b/.test(headerLower) || /^(PT|MRN|PAT)[-_A-Z0-9]{2,}$/i.test(cleanedIdCandidate))) {
          explicitPatientMrn = cleanedIdCandidate;
        }
        if (!explicitPatientId && /^patient\s*id$/.test(headerLower)) {
          explicitPatientId = cleanedIdCandidate;
        }
        if (/^(patient|patient name|full name)$/.test(headerLower) && !/^(unknown|unassigned|none|n\/a|\d+)$/i.test(cleanedIdCandidate)) {
          hasPatientColumnWithName = true;
        }

        // Detect generic display Reference ID
        if (
          !recordId &&
          (/\b(id|mrn|reg|code|ref|number|plate|vehicle|invoice|ticket)\b/.test(headerLower) || headerLower === "#")
        ) {
          recordId = cleanedIdCandidate;
        }

        // Detect Primary Title
        if (
          !primaryTitle &&
          !/\b(id|mrn|code|ref|date|time|status|priority|amount|cost|price|phone)\b/.test(headerLower) &&
          /\b(name|patient|client|title|item|subject|vehicle|procedure|medication|drug|test|department|ward|supplier|vendor|staff|doctor)\b/.test(headerLower) &&
          !/^(PT|MRN|PAT|INV|ORD|LAB)[-_0-9]+$/i.test(cleanedIdCandidate)
        ) {
          primaryTitle = cellText;
        }

        // Detect Status badge
        if (!statusBadgeText && isBadge && /\b(status|state|condition)\b/.test(headerLower)) {
          statusBadgeText = cellText;
        }
      });

      if (!primaryTitle) {
        const readableField = fields.find(
          (f) =>
            !f.isBadge &&
            /[a-z]{2,}/i.test(f.value) &&
            !/^\d{4}-\d{2}-\d{2}/.test(f.value),
        );
        primaryTitle = readableField?.value || fields[0]?.value || `${sectionHeading} Record`;
      }

      const resolvedRecordId = explicitRecordId || recordId || undefined;
      const isPatientEntity = Boolean(
        explicitPatientId ||
        explicitPatientMrn ||
        hasPatientColumnWithName ||
        /patient/i.test(sectionHeading),
      );

      return {
        moduleName: moduleHeading,
        tableName: sectionHeading,
        primaryTitle,
        recordId: resolvedRecordId,
        patientId: explicitPatientId || undefined,
        patientMrn: explicitPatientMrn || undefined,
        isPatientEntity,
        statusBadge: statusBadgeText
          ? { text: statusBadgeText, type: getBadgeType(statusBadgeText) }
          : undefined,
        fields,
        actions,
        rawText: row.textContent?.replace(/\s+/g, " ").trim() || "",
      };
    };

    const addPagination = (table: HTMLTableElement, wrap: HTMLElement) => {
      if (table.dataset.paginationEnhanced === "true") return;
      const body = table.tBodies[0];
      if (!body) return;
      table.dataset.paginationEnhanced = "true";
      let page = 0;
      const pageSize = 12;
      const pagination = document.createElement("div");
      pagination.className = "global-table-pagination";
      const previous = document.createElement("button");
      previous.type = "button";
      previous.className = "global-table-page-btn";
      previous.textContent = "Back";
      const status = document.createElement("span");
      status.className = "global-table-page-status";
      const next = document.createElement("button");
      next.type = "button";
      next.className = "global-table-page-btn";
      next.textContent = "Next";
      pagination.append(previous, status, next);
      wrap.appendChild(pagination);

      const refresh = () => {
        const rows = Array.from(body.rows);
        const dataRows = rows.filter(
          (row) => !(row.cells.length === 1 && row.cells[0]?.colSpan > 1),
        );
        const pages = Math.max(1, Math.ceil(dataRows.length / pageSize));
        page = Math.min(page, pages - 1);
        rows.forEach((row, index) => {
          row.hidden =
            dataRows.length > pageSize &&
            (index < page * pageSize || index >= (page + 1) * pageSize);
        });
        pagination.hidden = dataRows.length <= pageSize;
        status.textContent = dataRows.length
          ? `Page ${page + 1} of ${pages} · ${dataRows.length} rows`
          : "No rows";
        previous.disabled = page <= 0;
        next.disabled = page >= pages - 1;
      };
      const onPrevious = () => {
        page = Math.max(0, page - 1);
        refresh();
      };
      const onNext = () => {
        page += 1;
        refresh();
      };
      previous.addEventListener("click", onPrevious);
      next.addEventListener("click", onNext);
      paginationRefreshers.push(refresh);
      refresh();
      paginationCleanups.push(() => {
        previous.removeEventListener("click", onPrevious);
        next.removeEventListener("click", onNext);
        pagination.remove();
        delete table.dataset.paginationEnhanced;
        const index = paginationRefreshers.indexOf(refresh);
        if (index >= 0) paginationRefreshers.splice(index, 1);
      });
    };

    const closeExpanded = () => {
      if (activeWrap) {
        activeWrap.classList.remove("is-global-expanded");
        activeWrap = null;
      }
      document
        .querySelectorAll<HTMLElement>(".global-table-module-root.has-global-expanded-table")
        .forEach((root) => {
          root.classList.remove("has-global-expanded-table");
        });
      backdrop?.remove();
      backdrop = null;
    };

    const openExpanded = (wrap: HTMLElement, root: HTMLElement) => {
      if (activeWrap === wrap) {
        closeExpanded();
        return;
      }
      closeExpanded();
      activeWrap = wrap;
      activeWrap.classList.add("is-global-expanded");
      root.classList.add("has-global-expanded-table");
      backdrop = document.createElement("div");
      backdrop.className = "global-table-backdrop";
      backdrop.setAttribute("aria-hidden", "true");
      document.body.appendChild(backdrop);
    };

    const enhance = (wrap: HTMLElement) => {
      if (wrap.dataset.researchNativeExpansion === "true") return;
      if (wrap.dataset.tableEnhanced === "true") return;
      if (wrap.closest("button, a, [role='button']")) return;
      if (wrap.closest(".cost-table-wrap")) return;
      if (wrap.closest(".module-dashboard-table-shell, .qa-view")) return;
      // Pharmacy keeps its own row selection and pagination, but still opts
      // into the shared table expansion interaction.
      const expansionOnly = wrap.dataset.tableExpansionOnly === "true";
      if (!expansionOnly && wrap.closest(".nursing-worklist, .billing-audit-table")) return;
      if (wrap.closest(".hmis-rd-surface, .hmis-record-modal, .hmis-patient-detail-shell, .record-drawer, .patient-drawer-shell, .ml-inspector-wrap, [role='dialog']")) return;
      const table = wrap.querySelector("table");
      if (!table) return;

      wrap.dataset.tableEnhanced = "true";
      wrap.classList.add("global-table-wrap");
      const root =
        (wrap.closest("main, .pv-page, .nursing-view, .desktop-main-scroll") as HTMLElement | null) ??
        wrap.parentElement;
      if (!root) return;
      root.classList.add("global-table-module-root");

      const expand = document.createElement("button");
      expand.type = "button";
      expand.className = "global-table-expand-btn";
      expand.setAttribute("aria-label", "Expand table");
      expand.title = "Expand table";
      expand.textContent = "⛶";
      const onExpand = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
        const expanded = !wrap.classList.contains("is-global-expanded");
        openExpanded(wrap, root);
        expand.textContent = expanded ? "×" : "⛶";
        expand.setAttribute("aria-label", expanded ? "Collapse table" : "Expand table");
        expand.title = expanded ? "Collapse table" : "Expand table";
      };
      expand.addEventListener("click", onExpand);
      wrap.appendChild(expand);

      const onRowClick = (event: Event) => {
        const target = event.target as HTMLElement | null;
        if (target?.closest("button, a, input, select, textarea, [role='button']")) return;
        const row = target?.closest("tbody tr") as HTMLTableRowElement | null;
        if (!row) return;
        // Skip empty-state / loading / colSpan placeholder rows
        if (row.cells.length === 1 && row.cells[0]?.colSpan > 1) return;
        const rawRowText = (row.textContent || "").trim().toLowerCase();
        if (!rawRowText || /^(no records|no data|no matching|loading)/.test(rawRowText)) return;
        // Let rows with their own exact-object detail drawer handle clicks once (no double view)
        if (row.dataset.rowDetailHandled === "true") return;

        wrap
          .querySelectorAll<HTMLElement>("tbody tr.is-global-selected-row")
          .forEach((item) => {
            if (item !== row) {
              item.classList.remove("is-global-selected-row");
              item.removeAttribute("aria-selected");
            }
          });
        const selected = !row.classList.contains("is-global-selected-row");
        row.classList.toggle("is-global-selected-row", selected);
        row.setAttribute("aria-selected", String(selected));
        row.dispatchEvent(new CustomEvent("hmis:table-row-selected", { bubbles: true }));

        // Open full information screen inside the module workspace instead of a popup when a module is open
        const recordData = extractRecordFromRow(row, table);
        if (activeModuleId) {
          window.dispatchEvent(new CustomEvent("hmis:open-inline-record", { detail: { record: recordData } }));
        } else {
          setSelectedRecord(recordData);
        }
      };
      if (!expansionOnly) wrap.addEventListener("click", onRowClick);

      cleanups.push(() => {
        if (!expansionOnly) wrap.removeEventListener("click", onRowClick);
        expand.removeEventListener("click", onExpand);
        expand.remove();
        delete wrap.dataset.tableEnhanced;
        wrap.classList.remove("global-table-wrap", "is-global-expanded");
      });
    };

    // Statistical card inspector listener
    const onStatCardSelected = (event: Event) => {
      const customEvt = event as CustomEvent<{
        label: string;
        value?: string;
        subtext?: string;
        card?: HTMLElement;
      }>;
      const label = customEvt.detail?.label || "Metric";
      const card = customEvt.detail?.card;

      let value = customEvt.detail?.value || "";
      let subtext = customEvt.detail?.subtext || "";

      if (card && !value) {
        const valEl = card.querySelector(
          ".pv-stat-value, .stat-value, [class*='-stat-val'], [class*='value'], strong, h2, h3, h4",
        );
        value = valEl?.textContent?.trim() || "";
      }
      if (card && !subtext) {
        const subEl = card.querySelector(
          ".pv-stat-subtext, .stat-desc, [class*='-stat-sub'], [class*='hint'], small",
        );
        subtext = subEl?.textContent?.trim() || "";
      }

      const catalogModule = activeModuleId ? MODULE_BY_ID.get(activeModuleId) : undefined;
      const resolvedModuleName =
        catalogModule?.name ||
        document.querySelector("h1, .pv-header-title, .module-title")?.textContent?.trim() ||
        "Module Analytics";

      // Find matching rows in active worklist tables
      const matchingRows: StatMatchingRow[] = [];
      const allTableRows: StatMatchingRow[] = [];
      const tables = Array.from(document.querySelectorAll<HTMLTableElement>("table"));
      const keywords = label
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 2 && !["total", "all", "count", "today", "current", "number", "patients", "records"].includes(w));

      const isTotalOrSummaryMetric =
        keywords.length === 0 ||
        /\b(total|all|registered|overview|patients|records|visits|orders|invoices|admissions|calls)\b/i.test(label);

      const buildStatRow = (r: HTMLTableRowElement, t: HTMLTableElement): StatMatchingRow => {
        const c0 = r.cells[0]?.textContent?.trim() || "Record";
        const c1 = r.cells[1]?.textContent?.trim() || "";
        const c2 = r.cells[2]?.textContent?.trim() || "";
        const c3 = r.cells[3]?.textContent?.trim() || "";
        const statusBadge = r.querySelector(".status-badge, .badge, .pv-badge, .pill, [class*='badge'], [class*='status']")?.textContent?.trim();
        const titleParts = [c0, c1].filter(Boolean);
        const subParts = [c2, c3].filter(Boolean);
        return {
          title: titleParts.join(" — "),
          subtitle: subParts.length > 0 ? subParts.join(" · ") : undefined,
          badge: statusBadge || undefined,
          onSelect: () => {
            const rec = extractRecordFromRow(r, t);
            if (activeModuleId) {
              window.dispatchEvent(new CustomEvent("hmis:open-inline-record", { detail: { record: rec } }));
            } else {
              setSelectedRecord(rec);
            }
          },
        };
      };

      tables.forEach((t) => {
        const tbody = t.tBodies[0];
        if (!tbody) return;
        Array.from(tbody.rows).forEach((r) => {
          // Skip empty-state rows
          if (r.cells.length <= 1 && (r.textContent || "").toLowerCase().includes("no ")) return;
          const rowItem = buildStatRow(r, t);
          allTableRows.push(rowItem);
          const rowText = r.textContent?.toLowerCase() || "";
          const isMatch = keywords.length > 0 && keywords.some((kw) => rowText.includes(kw));
          if (isMatch) {
            matchingRows.push(rowItem);
          }
        });
      });

      const finalRows =
        matchingRows.length > 0
          ? matchingRows
          : isTotalOrSummaryMetric
            ? allTableRows
            : [];

      // Filter function to highlight/filter rows in table
      const filterFn = () => {
        if (keywords.length === 0) return;
        tables.forEach((t) => {
          const tbody = t.tBodies[0];
          if (!tbody) return;
          Array.from(tbody.rows).forEach((r) => {
            const rowText = r.textContent?.toLowerCase() || "";
            const isMatch = keywords.some((kw) => rowText.includes(kw));
            r.hidden = !isMatch;
          });
        });
      };

      const resetFilterFn = () => {
        tables.forEach((t) => {
          const tbody = t.tBodies[0];
          if (!tbody) return;
          Array.from(tbody.rows).forEach((r) => {
            r.hidden = false;
          });
        });
        document.querySelectorAll(".hmis-stat-filter-banner").forEach((el) => el.remove());
        document.querySelectorAll(".is-active").forEach((el) => {
          if (el.matches("[role='button']")) el.classList.remove("is-active");
        });
      };

      if (activeModuleId) {
        const alreadyActive = card?.dataset.statFilterApplied === "true";
        document.querySelectorAll<HTMLElement>("[data-stat-filter-applied='true']").forEach((el) => {
          delete el.dataset.statFilterApplied;
        });
        if (alreadyActive) {
          resetFilterFn();
          return;
        }
        if (keywords.length > 0 && matchingRows.length > 0) {
          filterFn();
          if (card) card.dataset.statFilterApplied = "true";
          document.querySelectorAll(".hmis-stat-filter-banner").forEach((el) => el.remove());
          const firstTableWrap = tables[0]?.closest(".pv-table-wrap, .global-table-wrap") || tables[0]?.parentElement;
          if (firstTableWrap?.parentElement) {
            const banner = document.createElement("div");
            banner.className = "hmis-stat-filter-banner";
            const msg = document.createElement("span");
            msg.textContent = `Filtered by "${label}" (${matchingRows.length} matching row${matchingRows.length === 1 ? "" : "s"})`;
            const clearBtn = document.createElement("button");
            clearBtn.type = "button";
            clearBtn.textContent = "Clear filter";
            clearBtn.addEventListener("click", resetFilterFn);
            banner.append(msg, clearBtn);
            firstTableWrap.parentElement.insertBefore(banner, firstTableWrap);
          }
        }
        return;
      }

      setSelectedStat({
        label,
        value: value || String(finalRows.length),
        subtext: subtext || undefined,
        moduleName: resolvedModuleName,
        matchingRows: finalRows.slice(0, 25),
        filterFn: keywords.length > 0 && matchingRows.length > 0 ? filterFn : undefined,
        resetFilterFn,
      });
    };

    window.addEventListener("hmis:stat-card-selected", onStatCardSelected);
    cleanups.push(() => {
      window.removeEventListener("hmis:stat-card-selected", onStatCardSelected);
    });

    const scan = () => {
      document.querySelectorAll<HTMLTableElement>("table").forEach((table) => {
        const existing = table.closest<HTMLElement>(
          ".pv-table-wrap, .global-table-wrap, .wf-table-wrap, .facility-table-wrap, .biomed-table-wrap, .data-table-wrap",
        );
        if (existing) {
          // Nursing owns its table pagination through WorkspacePagination. Do
          // not inject the shared pagination a second time into that worklist.
          if (!existing.closest(".nursing-worklist")) {
            addPagination(table, existing);
          }
          enhance(existing);
          return;
        }
        const parent = table.parentElement;
        if (!parent) return;
        const wrap = document.createElement("div");
        wrap.className = "pv-table-wrap global-table-wrap global-generated-table-wrap";
        parent.insertBefore(wrap, table);
        wrap.appendChild(table);
        addPagination(table, wrap);
        enhance(wrap);
      });
      // Some module workspaces render their table wrappers before the table
      // contents settle. Explicitly re-check opted-in research surfaces so
      // every Clinical Research table receives the shared expansion control.
      document
        .querySelectorAll<HTMLElement>(".research-view [data-table-expansion-only='true']")
        .forEach((wrap) => {
          if (wrap.querySelector("table") && wrap.dataset.tableEnhanced !== "true") {
            enhance(wrap);
          }
        });
      paginationRefreshers.forEach((refresh) => refresh());
    };

    let scanScheduled = false;
    let scanFrame: number | null = null;
    const scheduleScan = () => {
      if (scanScheduled) return;
      scanScheduled = true;
      scanFrame = window.requestAnimationFrame(() => {
        scanFrame = null;
        scanScheduled = false;
        scan();
      });
    };

    scan();
    const scheduledObserver = new MutationObserver(scheduleScan);
    scheduledObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      scheduledObserver.disconnect();
      if (scanFrame !== null) window.cancelAnimationFrame(scanFrame);
      closeExpanded();
      cleanups.splice(0).forEach((cleanup) => cleanup());
      paginationCleanups.splice(0).forEach((cleanup) => cleanup());
      document.querySelectorAll<HTMLElement>(".global-table-module-root").forEach((root) => {
        root.classList.remove("global-table-module-root", "has-global-expanded-table");
      });
    };
  }, [activeModuleId]);

  return (
    <>
      {selectedRecord && (
        <RecordDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}
      {selectedStat && (
        <StatCardDetailModal
          stat={selectedStat}
          onClose={() => setSelectedStat(null)}
        />
      )}
    </>
  );
}
