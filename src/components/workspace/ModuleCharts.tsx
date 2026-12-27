import React from "react";

export type ChartDatum = {
  label: string;
  value: number;
  color: string;
  detail?: string;
};

export type ChartRowProps = {
  children: React.ReactNode;
  className?: string;
};

export function ChartRow({ children, className = "" }: ChartRowProps) {
  return (
    <section
      className={className}
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
        gap: "14px",
        margin: "14px 0",
      }}
    >
      {children}
    </section>
  );
}

const cardStyle: React.CSSProperties = {
  background: "var(--ml-surface, #ffffff)",
  border: "1px solid var(--ml-border, #e2e8f0)",
  borderRadius: "var(--ml-radius-lg, 12px)",
  padding: "16px 18px",
  boxShadow: "var(--ml-shadow-xs, 0 1px 2px rgba(15, 23, 42, 0.04))",
  color: "var(--ml-text, #0f172a)",
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  minWidth: 0,
};

const titleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: "0.94rem",
  fontWeight: 700,
  color: "var(--ml-text, #0f172a)",
};

const subtitleStyle: React.CSSProperties = {
  margin: "2px 0 0",
  fontSize: "0.78rem",
  color: "var(--ml-text-muted, #64748b)",
};

const emptyStyle: React.CSSProperties = {
  padding: "22px 12px",
  textAlign: "center",
  fontSize: "0.82rem",
  color: "var(--ml-text-muted, #64748b)",
  background: "var(--ml-surface-2, #f8fafc)",
  borderRadius: "var(--ml-radius-md, 8px)",
  border: "1px dashed var(--ml-border-strong, #cbd5e1)",
};

export function DonutChartCard({
  title,
  subtitle,
  data,
  centerLabel = "Total",
  formatValue = (v) => v.toLocaleString("en-KE"),
  emptyText = "No records available yet to visualize.",
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
  centerLabel?: string;
  formatValue?: (value: number) => string;
  emptyText?: string;
}) {
  const clean = data.filter((d) => Number.isFinite(d.value) && d.value > 0);
  const total = clean.reduce((sum, d) => sum + d.value, 0);
  const size = 132;
  const stroke = 18;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const slices = clean.map((d) => {
    const frac = total > 0 ? d.value / total : 0;
    const len = frac * circumference;
    const slice = { ...d, dasharray: `${Math.max(len, 1)} ${circumference}`, dashoffset: -offset, pct: frac * 100 };
    offset += len;
    return slice;
  });

  return (
    <article style={cardStyle}>
      <div>
        <h3 style={titleStyle}>{title}</h3>
        {subtitle ? <p style={subtitleStyle}>{subtitle}</p> : null}
      </div>
      {total <= 0 ? (
        <div style={emptyStyle}>{emptyText}</div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap" }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={`${title} donut chart`}
            style={{ flexShrink: 0 }}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--ml-surface-3, #f1f5f9)"
              strokeWidth={stroke}
            />
            {slices.map((s) => (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={s.color}
                strokeWidth={stroke}
                strokeDasharray={s.dasharray}
                strokeDashoffset={s.dashoffset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              >
                <title>{`${s.label}: ${formatValue(s.value)} (${s.pct.toFixed(1)}%)`}</title>
              </circle>
            ))}
            <text
              x="50%"
              y="47%"
              textAnchor="middle"
              fill="var(--ml-text, #0f172a)"
              style={{ fontSize: "1.05rem", fontWeight: 800 }}
            >
              {formatValue(total)}
            </text>
            <text
              x="50%"
              y="62%"
              textAnchor="middle"
              fill="var(--ml-text-muted, #64748b)"
              style={{ fontSize: "0.66rem", fontWeight: 600, textTransform: "uppercase" }}
            >
              {centerLabel}
            </text>
          </svg>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, flex: "1 1 140px", display: "flex", flexDirection: "column", gap: "8px", minWidth: 0 }}>
            {slices.map((s) => (
              <li
                key={s.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  fontSize: "0.8rem",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: "7px", minWidth: 0, color: "var(--ml-text-secondary, #334155)" }}>
                  <span style={{ width: 9, height: 9, borderRadius: "999px", background: s.color, flexShrink: 0 }} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.label}</span>
                </span>
                <span style={{ fontWeight: 700, whiteSpace: "nowrap", color: "var(--ml-text, #0f172a)" }}>
                  {formatValue(s.value)}{" "}
                  <small style={{ fontWeight: 600, color: "var(--ml-text-muted, #64748b)" }}>
                    ({s.pct.toFixed(0)}%)
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

export function BarChartCard({
  title,
  subtitle,
  data,
  formatValue = (v) => v.toLocaleString("en-KE"),
  emptyText = "No records available yet to visualize.",
  maxItems = 8,
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  emptyText?: string;
  maxItems?: number;
}) {
  const clean = data
    .filter((d) => Number.isFinite(d.value) && d.value > 0)
    .slice(0, maxItems);
  const maxVal = clean.reduce((m, d) => Math.max(m, d.value), 0);

  return (
    <article style={cardStyle}>
      <div>
        <h3 style={titleStyle}>{title}</h3>
        {subtitle ? <p style={subtitleStyle}>{subtitle}</p> : null}
      </div>
      {clean.length === 0 || maxVal <= 0 ? (
        <div style={emptyStyle}>{emptyText}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {clean.map((d) => {
            const pct = Math.max(2, Math.min(100, (d.value / maxVal) * 100));
            return (
              <div key={d.label} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "10px", fontSize: "0.79rem" }}>
                  <span style={{ color: "var(--ml-text-secondary, #334155)", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {d.label}
                    {d.detail ? (
                      <small style={{ marginLeft: 6, fontWeight: 500, color: "var(--ml-text-muted, #64748b)" }}>
                        {d.detail}
                      </small>
                    ) : null}
                  </span>
                  <strong style={{ color: "var(--ml-text, #0f172a)", whiteSpace: "nowrap" }}>
                    {formatValue(d.value)}
                  </strong>
                </div>
                <div
                  style={{
                    height: "9px",
                    borderRadius: "999px",
                    background: "var(--ml-surface-3, #f1f5f9)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      borderRadius: "999px",
                      background: d.color,
                      transition: "width 240ms ease",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}

export function SparkColumnChartCard({
  title,
  subtitle,
  data,
  formatValue = (v) => v.toLocaleString("en-KE"),
  emptyText = "No trend points available yet.",
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  emptyText?: string;
}) {
  const clean = data.filter((d) => Number.isFinite(d.value) && d.value >= 0);
  const maxVal = clean.reduce((m, d) => Math.max(m, d.value), 0);

  return (
    <article style={cardStyle}>
      <div>
        <h3 style={titleStyle}>{title}</h3>
        {subtitle ? <p style={subtitleStyle}>{subtitle}</p> : null}
      </div>
      {clean.length === 0 || maxVal <= 0 ? (
        <div style={emptyStyle}>{emptyText}</div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${clean.length}, minmax(0, 1fr))`,
            gap: "10px",
            alignItems: "end",
            height: "146px",
            paddingTop: "10px",
          }}
        >
          {clean.map((d) => {
            const pct = maxVal > 0 ? Math.max(4, (d.value / maxVal) * 100) : 0;
            return (
              <div
                key={d.label}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: "5px",
                  height: "100%",
                  minWidth: 0,
                }}
                title={`${d.label}: ${formatValue(d.value)}`}
              >
                <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--ml-text, #0f172a)", whiteSpace: "nowrap" }}>
                  {formatValue(d.value)}
                </span>
                <div
                  style={{
                    width: "100%",
                    maxWidth: "46px",
                    height: `${pct * 0.85}%`,
                    minHeight: "6px",
                    borderRadius: "6px 6px 2px 2px",
                    background: d.color,
                    transition: "height 240ms ease",
                  }}
                />
                <span
                  style={{
                    fontSize: "0.7rem",
                    color: "var(--ml-text-muted, #64748b)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    maxWidth: "100%",
                  }}
                >
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
