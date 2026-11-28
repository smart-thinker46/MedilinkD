import React from "react";

export type StatMatchingRow = {
  title: string;
  subtitle?: string;
  badge?: string;
  onSelect?: () => void;
};

export type SelectedStatData = {
  label: string;
  value: string;
  subtext?: string;
  moduleName?: string;
  matchingRows: StatMatchingRow[];
  filterFn?: () => void;
  resetFilterFn?: () => void;
};

type StatCardDetailModalProps = {
  stat: SelectedStatData | null;
  onClose: () => void;
};

export function StatCardDetailModal({ stat, onClose }: StatCardDetailModalProps) {
  if (!stat) return null;

  return (
    <div
      className="hmis-stat-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hmis-stat-modal-title"
    >
      <div className="hmis-stat-modal">
        {/* Header */}
        <div className="hmis-stat-modal-header">
          <div className="hmis-stat-header-info">
            <span className="hmis-module-pill">{stat.moduleName || "Module Analytics"}</span>
            <h2 id="hmis-stat-modal-title" className="hmis-stat-modal-title">
              {stat.label}
            </h2>
          </div>
          <button
            type="button"
            className="hmis-record-modal-close"
            onClick={onClose}
            aria-label="Close metric inspector"
          >
            ✕
          </button>
        </div>

        {/* Hero Value Card */}
        <div className="hmis-stat-hero-card">
          <div className="hmis-stat-hero-number">{stat.value}</div>
          <div className="hmis-stat-hero-label">{stat.label}</div>
          {stat.subtext && <div className="hmis-stat-hero-subtext">{stat.subtext}</div>}
        </div>

        {/* Associated Worklist Items */}
        <div className="hmis-stat-modal-body">
          <div className="hmis-stat-worklist-header">
            <h3>Relevant Records ({stat.matchingRows.length})</h3>
            <p className="hmis-stat-worklist-desc">
              Data records associated with or matching &ldquo;{stat.label}&rdquo; in the current view:
            </p>
          </div>

          <div className="hmis-stat-rows-container">
            {stat.matchingRows.length === 0 ? (
              <div className="hmis-record-empty">
                No individual table records directly matched &ldquo;{stat.label}&rdquo;. Use the action button below to filter the active worklist table.
              </div>
            ) : (
              stat.matchingRows.map((item, idx) => (
                <div
                  key={idx}
                  className="hmis-stat-row-item"
                  onClick={() => {
                    if (item.onSelect) {
                      item.onSelect();
                      onClose();
                    }
                  }}
                  role={item.onSelect ? "button" : undefined}
                  tabIndex={item.onSelect ? 0 : undefined}
                >
                  <div className="hmis-stat-row-content">
                    <span className="hmis-stat-row-title">{item.title}</span>
                    {item.subtitle && (
                      <span className="hmis-stat-row-subtitle">{item.subtitle}</span>
                    )}
                  </div>
                  {item.badge && (
                    <span className="hmis-status-pill hmis-status-info">
                      {item.badge}
                    </span>
                  )}
                  {item.onSelect && (
                    <span className="hmis-stat-row-arrow">➔</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="hmis-stat-modal-footer">
          {stat.filterFn && (
            <button
              type="button"
              className="hmis-btn-primary"
              onClick={() => {
                stat.filterFn?.();
                onClose();
              }}
            >
              Filter Table to &ldquo;{stat.label}&rdquo;
            </button>
          )}

          {stat.resetFilterFn && (
            <button
              type="button"
              className="hmis-btn-secondary"
              onClick={() => {
                stat.resetFilterFn?.();
                onClose();
              }}
            >
              Reset Filters
            </button>
          )}

          <button
            type="button"
            className="hmis-btn-secondary"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
