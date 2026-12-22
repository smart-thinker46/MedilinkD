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

// src/components/workspace/FormDialog.tsx
var FormDialog_exports = {};
__export(FormDialog_exports, {
  FormDialog: () => FormDialog
});
module.exports = __toCommonJS(FormDialog_exports);
var import_react4 = require("react");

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

// node_modules/lucide-react/dist/esm/icons/circle-alert.js
var __iconNode = [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["line", { x1: "12", x2: "12", y1: "8", y2: "12", key: "1pkeuh" }],
  ["line", { x1: "12", x2: "12.01", y1: "16", y2: "16", key: "4dfq90" }]
];
var CircleAlert = createLucideIcon("CircleAlert", __iconNode);

// node_modules/lucide-react/dist/esm/icons/x.js
var __iconNode2 = [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
];
var X = createLucideIcon("X", __iconNode2);

// src/components/workspace/ConfirmDialogProvider.tsx
var import_react3 = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var enqueueDialogFn = null;
function hmisConfirm(message, options) {
  const opts = typeof options === "string" ? { title: options } : options;
  if (!enqueueDialogFn) {
    if (typeof window !== "undefined" && typeof window.confirm === "function") {
      return Promise.resolve(window.confirm(message));
    }
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    enqueueDialogFn?.({
      mode: "confirm",
      title: opts?.title || "Confirm Action",
      message,
      confirmLabel: opts?.confirmLabel || "Confirm",
      cancelLabel: opts?.cancelLabel || "Cancel",
      danger: opts?.danger,
      resolve
    });
  });
}

// src/components/workspace/FormDialog.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function FormDialog({
  open,
  onClose,
  title,
  subtitle,
  kicker,
  icon,
  size = "md",
  onSubmit,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  saving = false,
  submitting = false,
  submitDisabled = false,
  isDirty = false,
  error,
  footerExtra,
  hideFooter = false,
  children
}) {
  const busy = Boolean(saving || submitting);
  const titleId = (0, import_react4.useId)();
  const dialogRef = (0, import_react4.useRef)(null);
  const previousFocusRef = (0, import_react4.useRef)(null);
  const attemptClose = async () => {
    if (busy) return;
    if (isDirty) {
      const ok = await hmisConfirm("You have unsaved changes in this form. Discard them and close?", {
        title: "Discard Unsaved Changes?",
        confirmLabel: "Discard",
        cancelLabel: "Keep Editing",
        danger: true
      });
      if (!ok) return;
    }
    onClose();
  };
  (0, import_react4.useEffect)(() => {
    if (!open || typeof document === "undefined") return;
    previousFocusRef.current = document.activeElement;
    const timer = window.setTimeout(() => {
      const target = dialogRef.current?.querySelector(
        "input:not([disabled]):not([type='hidden']), select:not([disabled]), textarea:not([disabled]), button:not([disabled])"
      ) || dialogRef.current;
      target?.focus?.();
    }, 10);
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        void attemptClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  const content = /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ml-form-dialog-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ml-form-dialog-title-wrap", children: [
        icon ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ml-form-dialog-icon", "aria-hidden": "true", children: icon }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ml-form-dialog-titles", children: [
          kicker ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ml-form-dialog-kicker", children: kicker }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { id: titleId, children: title }),
          subtitle ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: subtitle }) : null
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "button",
        {
          type: "button",
          className: "ml-form-dialog-close",
          onClick: () => void attemptClose(),
          disabled: busy,
          "aria-label": `Close ${title}`,
          title: "Close dialog",
          children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(X, { size: 17 })
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ml-form-dialog-body custom-scrollbar", children: [
      error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ml-form-error", role: "alert", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CircleAlert, { size: 16, "aria-hidden": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: error })
      ] }) : null,
      children
    ] }),
    !hideFooter ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ml-form-dialog-foot", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ml-form-dialog-foot-extra", children: footerExtra }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ml-form-dialog-foot-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            className: "ml-btn ml-btn-secondary",
            onClick: () => void attemptClose(),
            disabled: busy,
            children: cancelLabel
          }
        ),
        onSubmit ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "submit",
            className: "ml-btn ml-btn-primary",
            disabled: busy || submitDisabled,
            children: busy ? "Saving..." : submitLabel
          }
        ) : null
      ] })
    ] }) : null
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "div",
    {
      className: "ml-form-dialog-backdrop",
      role: "presentation",
      onMouseDown: (event) => {
        if (event.target === event.currentTarget) {
          void attemptClose();
        }
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "div",
        {
          ref: dialogRef,
          className: `ml-form-dialog is-${size}`,
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": titleId,
          tabIndex: -1,
          children: onSubmit ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "form",
            {
              className: "ml-form-dialog-form",
              onSubmit: (event) => {
                event.preventDefault();
                if (!busy && !submitDisabled) onSubmit(event);
              },
              children: content
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ml-form-dialog-form", children: content })
        }
      )
    }
  );
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  FormDialog
});
/*! Bundled license information:

lucide-react/dist/esm/shared/src/utils.js:
lucide-react/dist/esm/defaultAttributes.js:
lucide-react/dist/esm/Icon.js:
lucide-react/dist/esm/createLucideIcon.js:
lucide-react/dist/esm/icons/circle-alert.js:
lucide-react/dist/esm/icons/x.js:
lucide-react/dist/esm/lucide-react.js:
  (**
   * @license lucide-react v0.475.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
