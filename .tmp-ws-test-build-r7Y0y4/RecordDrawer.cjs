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

// src/components/layout/RecordDrawer.tsx
var RecordDrawer_exports = {};
__export(RecordDrawer_exports, {
  RecordDrawer: () => RecordDrawer
});
module.exports = __toCommonJS(RecordDrawer_exports);
var import_jsx_runtime = require("react/jsx-runtime");
var labelize = (value) => value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
var primitiveEntries = (value, prefix = "") => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([key, item]) => {
    if (["original", "actions"].includes(key) || item === null || item === void 0 || typeof item === "function" || item && typeof item === "object" && "$$typeof" in item)
      return [];
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof item === "object") return primitiveEntries(item, path);
    const text = String(item).trim();
    return text ? [[path, text]] : [];
  });
};
function RecordDrawer({
  record,
  title = "Record details",
  onClose,
  inline = false
}) {
  if (!record) return null;
  const entries = primitiveEntries(record).filter(([key]) => !["id", "patientId"].includes(key)).slice(0, 60);
  const asideCard = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "aside",
    {
      className: `module-patient-drawer record-drawer ${inline ? "is-inline" : ""}`.trim(),
      onClick: (event) => event.stopPropagation(),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "module-patient-drawer-header", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "module-patient-drawer-identity", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "module-patient-drawer-avatar", children: String(title).trim().slice(0, 1).toUpperCase() }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: title }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Record overview" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onClose, "aria-label": "Close record details", children: inline ? "\u2190 Back" : "\xD7" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "module-patient-drawer-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "module-patient-drawer-grid", children: entries.map(([key, value]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: labelize(key.split(".").pop() || key) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: value })
          ] }, key)) }),
          entries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "patient-drawer-empty", children: "No displayable details available." }) : null
        ] })
      ]
    }
  );
  if (inline) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", { className: "ml-inspector-wrap", "aria-label": `${title} details`, children: asideCard });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "module-patient-drawer-backdrop", onClick: onClose, children: asideCard });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  RecordDrawer
});
