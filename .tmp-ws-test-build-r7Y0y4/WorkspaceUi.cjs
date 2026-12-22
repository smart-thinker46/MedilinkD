"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/components/workspace/WorkspaceUi.tsx
var WorkspaceUi_exports = {};
__export(WorkspaceUi_exports, {
  ActionOverflowMenu: () => ActionOverflowMenu,
  StatusBadge: () => StatusBadge,
  WorkspaceCard: () => WorkspaceCard,
  WorkspaceErrorBanner: () => WorkspaceErrorBanner,
  WorkspacePagination: () => WorkspacePagination,
  WorkspaceStatCard: () => WorkspaceStatCard,
  parseApiFailure: () => parseApiFailure
});
module.exports = __toCommonJS(WorkspaceUi_exports);
var import_react3 = require("react");

// node_modules/lucide-react/dist/esm/createLucideIcon.js
var import_react2 = require("react");

// node_modules/lucide-react/dist/esm/shared/src/utils.js
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
  return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();

// node_modules/lucide-react/dist/esm/Icon.js
var import_react = require("react");

// node_modules/lucide-react/dist/esm/defaultAttributes.js
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};

// node_modules/lucide-react/dist/esm/Icon.js
var Icon = (0, import_react.forwardRef)(
  ({
    color = "currentColor",
    size = 24,
    strokeWidth = 2,
    absoluteStrokeWidth,
    className = "",
    children,
    iconNode,
    ...rest
  }, ref) => {
    return (0, import_react.createElement)(
      "svg",
      {
        ref,
        ...defaultAttributes,
        width: size,
        height: size,
        stroke: color,
        strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
        className: mergeClasses("lucide", className),
        ...rest
      },
      [
        ...iconNode.map(([tag, attrs]) => (0, import_react.createElement)(tag, attrs)),
        ...Array.isArray(children) ? children : [children]
      ]
    );
  }
);

// node_modules/lucide-react/dist/esm/createLucideIcon.js
var createLucideIcon = (iconName, iconNode) => {
  const Component = (0, import_react2.forwardRef)(
    ({ className, ...props }, ref) => (0, import_react2.createElement)(Icon, {
      ref,
      iconNode,
      className: mergeClasses(`lucide-${toKebabCase(iconName)}`, className),
      ...props
    })
  );
  Component.displayName = `${iconName}`;
  return Component;
};

// node_modules/lucide-react/dist/esm/icons/chevron-down.js
var __iconNode = [["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]];
var ChevronDown = createLucideIcon("ChevronDown", __iconNode);

// node_modules/lucide-react/dist/esm/icons/chevron-left.js
var __iconNode2 = [["path", { d: "m15 18-6-6 6-6", key: "1wnfg3" }]];
var ChevronLeft = createLucideIcon("ChevronLeft", __iconNode2);

// node_modules/lucide-react/dist/esm/icons/chevron-right.js
var __iconNode3 = [["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]];
var ChevronRight = createLucideIcon("ChevronRight", __iconNode3);

// node_modules/lucide-react/dist/esm/icons/circle-alert.js
var __iconNode4 = [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["line", { x1: "12", x2: "12", y1: "8", y2: "12", key: "1pkeuh" }],
  ["line", { x1: "12", x2: "12.01", y1: "16", y2: "16", key: "4dfq90" }]
];
var CircleAlert = createLucideIcon("CircleAlert", __iconNode4);

// node_modules/lucide-react/dist/esm/icons/ellipsis.js
var __iconNode5 = [
  ["circle", { cx: "12", cy: "12", r: "1", key: "41hilf" }],
  ["circle", { cx: "19", cy: "12", r: "1", key: "1wjl8i" }],
  ["circle", { cx: "5", cy: "12", r: "1", key: "1pcz8c" }]
];
var Ellipsis = createLucideIcon("Ellipsis", __iconNode5);

// node_modules/lucide-react/dist/esm/icons/lock.js
var __iconNode6 = [
  ["rect", { width: "18", height: "11", x: "3", y: "11", rx: "2", ry: "2", key: "1w4ew1" }],
  ["path", { d: "M7 11V7a5 5 0 0 1 10 0v4", key: "fwvmzm" }]
];
var Lock = createLucideIcon("Lock", __iconNode6);

// node_modules/lucide-react/dist/esm/icons/refresh-cw.js
var __iconNode7 = [
  ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", key: "v9h5vc" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }],
  ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", key: "3uifl3" }],
  ["path", { d: "M8 16H3v5", key: "1cv678" }]
];
var RefreshCw = createLucideIcon("RefreshCw", __iconNode7);

// src/components/workspace/WorkspaceUi.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function parseApiFailure(error, fallback) {
  const status = Number(error?.response?.status || error?.status || 0);
  const denied = status === 403;
  const serverMsg = String(error?.response?.data?.message || error?.message || "").trim();
  if (denied) {
    return {
      denied: true,
      status,
      message: serverMsg || "Access restricted by role permissions."
    };
  }
  if (status === 401) {
    return {
      denied: false,
      status,
      message: "Your HMIS session expired. Sign in again to refresh live records."
    };
  }
  if (status === 429) {
    return {
      denied: false,
      status,
      message: "Request rate limit reached temporarily. Retry in a moment."
    };
  }
  return {
    denied: false,
    status,
    message: serverMsg || fallback
  };
}
function WorkspaceStatCard({
  label,
  value,
  icon,
  description,
  hint,
  tone = "neutral",
  loading = false,
  error = false,
  errorLabel = "Load failed",
  denied = false,
  active = false,
  onClick
}) {
  const displayValue = denied ? "Restricted" : error ? errorLabel : loading ? "\u2014" : value;
  const subcopy = description ?? hint;
  const classes = `ml-stat-card tone-${tone}${onClick ? " is-clickable" : ""}${active ? " is-active" : ""}${loading ? " is-loading" : ""}`;
  if (onClick) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: classes, onClick, "aria-pressed": active, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-stat-card-top", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ml-stat-card-label", children: label }),
        icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ml-stat-card-icon", "aria-hidden": "true", children: icon }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ml-stat-card-value", children: displayValue }),
      subcopy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ml-stat-card-desc", children: subcopy }) : null
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: classes, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-stat-card-top", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ml-stat-card-label", children: label }),
      icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ml-stat-card-icon", "aria-hidden": "true", children: icon }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ml-stat-card-value", children: displayValue }),
    subcopy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ml-stat-card-desc", children: subcopy }) : null
  ] });
}
function WorkspaceErrorBanner({
  title = "Unable to load workspace data",
  message,
  denied = false,
  onRetry,
  retrying = false,
  retryLabel = "Retry"
}) {
  if (!message) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `ml-error-banner ${denied ? "is-denied" : "is-error"}`, role: "alert", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-error-banner-copy", children: [
      denied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { size: 16, "aria-hidden": "true" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { size: 16, "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: title }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: message })
      ] })
    ] }),
    onRetry ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "ml-btn ml-btn-sm ml-btn-secondary",
        onClick: onRetry,
        disabled: retrying,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { size: 13, className: retrying ? "animate-spin" : "", "aria-hidden": "true" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: retrying ? "Retrying..." : retryLabel })
        ]
      }
    ) : null
  ] });
}
function WorkspacePagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [15, 25, 50],
  itemLabel = "records"
}) {
  if (totalItems === 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-pagination", "aria-label": "Worklist pagination", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "ml-pagination-summary", children: [
      "Showing ",
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
        start,
        "\u2013",
        end
      ] }),
      " of ",
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: totalItems }),
      " ",
      itemLabel
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-pagination-controls", children: [
      onPageSizeChange ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "ml-pagination-size", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Rows" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "select",
          {
            value: pageSize,
            onChange: (event) => onPageSizeChange(Number(event.target.value)),
            children: pageSizeOptions.map((size) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: size, children: size }, size))
          }
        )
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "ml-btn ml-btn-sm ml-btn-secondary",
          onClick: () => onPageChange(safePage - 1),
          disabled: safePage <= 1,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { size: 14, "aria-hidden": "true" }),
            " Prev"
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "ml-pagination-page", children: [
        "Page ",
        safePage,
        " / ",
        totalPages
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "ml-btn ml-btn-sm ml-btn-secondary",
          onClick: () => onPageChange(safePage + 1),
          disabled: safePage >= totalPages,
          children: [
            "Next ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 14, "aria-hidden": "true" })
          ]
        }
      )
    ] })
  ] });
}
function WorkspaceCard({
  title,
  subtitle,
  badge,
  actions,
  className = "",
  children
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: `ml-card ${className}`.trim(), children: [
    title || actions || badge ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "ml-card-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-card-title-block", children: [
        title ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: title }) : null,
        subtitle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: subtitle }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-card-head-right", children: [
        badge,
        actions
      ] })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ml-card-body", children })
  ] });
}
function StatusBadge({
  label,
  tone = "neutral"
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `ml-status-badge tone-${tone}`, children: label });
}
function ActionOverflowMenu({
  label = "More Actions",
  items
}) {
  const [open, setOpen] = (0, import_react3.useState)(false);
  const rootRef = (0, import_react3.useRef)(null);
  (0, import_react3.useEffect)(() => {
    if (!open || typeof window === "undefined") return;
    const onDocClick = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (!items.length) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { ref: rootRef, className: "ml-overflow-wrap", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "ml-btn ml-btn-secondary",
        "aria-haspopup": "menu",
        "aria-expanded": open,
        onClick: () => setOpen((prev) => !prev),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, { size: 15, "aria-hidden": "true" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { size: 14, "aria-hidden": "true" })
        ]
      }
    ),
    open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ml-overflow-menu", role: "menu", children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        role: "menuitem",
        disabled: item.disabled,
        className: `ml-overflow-item${item.danger ? " is-danger" : ""}`,
        onClick: () => {
          setOpen(false);
          item.onClick();
        },
        children: [
          item.icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "aria-hidden": "true", children: item.icon }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })
        ]
      },
      item.id
    )) }) : null
  ] });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ActionOverflowMenu,
  StatusBadge,
  WorkspaceCard,
  WorkspaceErrorBanner,
  WorkspacePagination,
  WorkspaceStatCard,
  parseApiFailure
});
/*! Bundled license information:

lucide-react/dist/esm/shared/src/utils.js:
lucide-react/dist/esm/defaultAttributes.js:
lucide-react/dist/esm/Icon.js:
lucide-react/dist/esm/createLucideIcon.js:
lucide-react/dist/esm/icons/chevron-down.js:
lucide-react/dist/esm/icons/chevron-left.js:
lucide-react/dist/esm/icons/chevron-right.js:
lucide-react/dist/esm/icons/circle-alert.js:
lucide-react/dist/esm/icons/ellipsis.js:
lucide-react/dist/esm/icons/lock.js:
lucide-react/dist/esm/icons/refresh-cw.js:
lucide-react/dist/esm/lucide-react.js:
  (**
   * @license lucide-react v0.475.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
