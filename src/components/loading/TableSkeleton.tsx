import React from "react";
import "./loading.css";

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 5,
  columns = 5,
  className = "",
}) => {
  return (
    <div className={`hmis-table-skeleton-wrap ${className}`} role="status" aria-label="Loading table data">
      <div className="hmis-table-skeleton">
        {/* Header skeleton */}
        <div className="hmis-skeleton-header-row">
          {Array.from({ length: columns }).map((_, i) => (
            <div
              key={i}
              className="pf-skeleton hmis-skeleton-cell-header"
              style={{ width: `${Math.max(40, 90 - (i % 3) * 20)}%` }}
            />
          ))}
        </div>
        {/* Body rows skeleton */}
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="hmis-skeleton-body-row">
            {Array.from({ length: columns }).map((_, cIdx) => (
              <div
                key={cIdx}
                className="pf-skeleton hmis-skeleton-cell"
                style={{
                  width: `${Math.max(30, 80 - ((rIdx + cIdx) % 4) * 15)}%`,
                  opacity: 1 - rIdx * 0.12,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const CardSkeleton: React.FC<{ count?: number; className?: string }> = ({
  count = 4,
  className = "",
}) => {
  return (
    <div className={`hmis-cards-skeleton-grid ${className}`} role="status" aria-label="Loading metrics">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="hmis-card-skeleton">
          <div className="pf-skeleton hmis-skeleton-card-pill" />
          <div className="pf-skeleton hmis-skeleton-card-val" />
          <div className="pf-skeleton hmis-skeleton-card-desc" />
        </div>
      ))}
    </div>
  );
};
