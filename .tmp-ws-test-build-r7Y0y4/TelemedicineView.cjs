"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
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

// node_modules/@tauri-apps/api/external/tslib/tslib.es6.js
function __classPrivateFieldGet(receiver, state, kind, f) {
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
  return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
}
function __classPrivateFieldSet(receiver, state, value, kind, f) {
  if (kind === "m") throw new TypeError("Private method is not writable");
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
  return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
}
var init_tslib_es6 = __esm({
  "node_modules/@tauri-apps/api/external/tslib/tslib.es6.js"() {
  }
});

// node_modules/@tauri-apps/api/core.js
var core_exports = {};
__export(core_exports, {
  Channel: () => Channel,
  PluginListener: () => PluginListener,
  Resource: () => Resource,
  SERIALIZE_TO_IPC_FN: () => SERIALIZE_TO_IPC_FN,
  addPluginListener: () => addPluginListener,
  checkPermissions: () => checkPermissions,
  convertFileSrc: () => convertFileSrc,
  invoke: () => invoke,
  isTauri: () => isTauri,
  requestPermissions: () => requestPermissions,
  transformCallback: () => transformCallback
});
function transformCallback(callback, once = false) {
  return window.__TAURI_INTERNALS__.transformCallback(callback, once);
}
async function addPluginListener(plugin, event, cb) {
  const handler = new Channel(cb);
  try {
    await invoke(`plugin:${plugin}|register_listener`, {
      event,
      handler
    });
    return new PluginListener(plugin, event, handler.id);
  } catch {
    await invoke(`plugin:${plugin}|registerListener`, { event, handler });
    return new PluginListener(plugin, event, handler.id);
  }
}
async function checkPermissions(plugin) {
  return invoke(`plugin:${plugin}|check_permissions`);
}
async function requestPermissions(plugin) {
  return invoke(`plugin:${plugin}|request_permissions`);
}
async function invoke(cmd, args = {}, options) {
  return window.__TAURI_INTERNALS__.invoke(cmd, args, options);
}
function convertFileSrc(filePath, protocol = "asset") {
  return window.__TAURI_INTERNALS__.convertFileSrc(filePath, protocol);
}
function isTauri() {
  return !!(globalThis || window).isTauri;
}
var _Channel_onmessage, _Channel_nextMessageIndex, _Channel_pendingMessages, _Channel_messageEndIndex, _Resource_rid, SERIALIZE_TO_IPC_FN, Channel, PluginListener, Resource;
var init_core = __esm({
  "node_modules/@tauri-apps/api/core.js"() {
    init_tslib_es6();
    SERIALIZE_TO_IPC_FN = "__TAURI_TO_IPC_KEY__";
    Channel = class {
      constructor(onmessage) {
        _Channel_onmessage.set(this, void 0);
        _Channel_nextMessageIndex.set(this, 0);
        _Channel_pendingMessages.set(this, []);
        _Channel_messageEndIndex.set(this, void 0);
        __classPrivateFieldSet(this, _Channel_onmessage, onmessage || (() => {
        }), "f");
        this.id = transformCallback((rawMessage) => {
          const index = rawMessage.index;
          if ("end" in rawMessage) {
            if (index == __classPrivateFieldGet(this, _Channel_nextMessageIndex, "f")) {
              this.cleanupCallback();
            } else {
              __classPrivateFieldSet(this, _Channel_messageEndIndex, index, "f");
            }
            return;
          }
          const message = rawMessage.message;
          if (index == __classPrivateFieldGet(this, _Channel_nextMessageIndex, "f")) {
            __classPrivateFieldGet(this, _Channel_onmessage, "f").call(this, message);
            __classPrivateFieldSet(this, _Channel_nextMessageIndex, __classPrivateFieldGet(this, _Channel_nextMessageIndex, "f") + 1, "f");
            while (__classPrivateFieldGet(this, _Channel_nextMessageIndex, "f") in __classPrivateFieldGet(this, _Channel_pendingMessages, "f")) {
              const message2 = __classPrivateFieldGet(this, _Channel_pendingMessages, "f")[__classPrivateFieldGet(this, _Channel_nextMessageIndex, "f")];
              __classPrivateFieldGet(this, _Channel_onmessage, "f").call(this, message2);
              delete __classPrivateFieldGet(this, _Channel_pendingMessages, "f")[__classPrivateFieldGet(this, _Channel_nextMessageIndex, "f")];
              __classPrivateFieldSet(this, _Channel_nextMessageIndex, __classPrivateFieldGet(this, _Channel_nextMessageIndex, "f") + 1, "f");
            }
            if (__classPrivateFieldGet(this, _Channel_nextMessageIndex, "f") === __classPrivateFieldGet(this, _Channel_messageEndIndex, "f")) {
              this.cleanupCallback();
            }
          } else {
            __classPrivateFieldGet(this, _Channel_pendingMessages, "f")[index] = message;
          }
        });
      }
      cleanupCallback() {
        window.__TAURI_INTERNALS__.unregisterCallback(this.id);
      }
      set onmessage(handler) {
        __classPrivateFieldSet(this, _Channel_onmessage, handler, "f");
      }
      get onmessage() {
        return __classPrivateFieldGet(this, _Channel_onmessage, "f");
      }
      [(_Channel_onmessage = /* @__PURE__ */ new WeakMap(), _Channel_nextMessageIndex = /* @__PURE__ */ new WeakMap(), _Channel_pendingMessages = /* @__PURE__ */ new WeakMap(), _Channel_messageEndIndex = /* @__PURE__ */ new WeakMap(), SERIALIZE_TO_IPC_FN)]() {
        return `__CHANNEL__:${this.id}`;
      }
      toJSON() {
        return this[SERIALIZE_TO_IPC_FN]();
      }
    };
    PluginListener = class {
      constructor(plugin, event, channelId) {
        this.plugin = plugin;
        this.event = event;
        this.channelId = channelId;
      }
      async unregister() {
        return invoke(`plugin:${this.plugin}|remove_listener`, {
          event: this.event,
          channelId: this.channelId
        });
      }
    };
    Resource = class {
      get rid() {
        return __classPrivateFieldGet(this, _Resource_rid, "f");
      }
      constructor(rid) {
        _Resource_rid.set(this, void 0);
        __classPrivateFieldSet(this, _Resource_rid, rid, "f");
      }
      /**
       * Destroys and cleans up this resource from memory.
       * **You should not call any method on this object anymore and should drop any reference to it.**
       */
      async close() {
        return invoke("plugin:resources|close", {
          rid: this.rid
        });
      }
    };
    _Resource_rid = /* @__PURE__ */ new WeakMap();
  }
});

// src/views/TelemedicineView.tsx
var TelemedicineView_exports = {};
__export(TelemedicineView_exports, {
  default: () => TelemedicineView
});
module.exports = __toCommonJS(TelemedicineView_exports);
var import_react6 = require("react");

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

// node_modules/lucide-react/dist/esm/icons/circle-check.js
var __iconNode = [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }]
];
var CircleCheck = createLucideIcon("CircleCheck", __iconNode);

// node_modules/lucide-react/dist/esm/icons/clipboard-check.js
var __iconNode2 = [
  ["rect", { width: "8", height: "4", x: "8", y: "2", rx: "1", ry: "1", key: "tgr4d6" }],
  [
    "path",
    {
      d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",
      key: "116196"
    }
  ],
  ["path", { d: "m9 14 2 2 4-4", key: "df797q" }]
];
var ClipboardCheck = createLucideIcon("ClipboardCheck", __iconNode2);

// node_modules/lucide-react/dist/esm/icons/copy.js
var __iconNode3 = [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
];
var Copy = createLucideIcon("Copy", __iconNode3);

// node_modules/lucide-react/dist/esm/icons/external-link.js
var __iconNode4 = [
  ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
  ["path", { d: "M10 14 21 3", key: "gplh6r" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
];
var ExternalLink = createLucideIcon("ExternalLink", __iconNode4);

// node_modules/lucide-react/dist/esm/icons/file-pen-line.js
var __iconNode5 = [
  [
    "path",
    {
      d: "m18 5-2.414-2.414A2 2 0 0 0 14.172 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2",
      key: "142zxg"
    }
  ],
  [
    "path",
    {
      d: "M21.378 12.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z",
      key: "2t3380"
    }
  ],
  ["path", { d: "M8 18h1", key: "13wk12" }]
];
var FilePenLine = createLucideIcon("FilePenLine", __iconNode5);

// node_modules/lucide-react/dist/esm/icons/link-2.js
var __iconNode6 = [
  ["path", { d: "M9 17H7A5 5 0 0 1 7 7h2", key: "8i5ue5" }],
  ["path", { d: "M15 7h2a5 5 0 1 1 0 10h-2", key: "1b9ql8" }],
  ["line", { x1: "8", x2: "16", y1: "12", y2: "12", key: "1jonct" }]
];
var Link2 = createLucideIcon("Link2", __iconNode6);

// node_modules/lucide-react/dist/esm/icons/maximize-2.js
var __iconNode7 = [
  ["polyline", { points: "15 3 21 3 21 9", key: "mznyad" }],
  ["polyline", { points: "9 21 3 21 3 15", key: "1avn1i" }],
  ["line", { x1: "21", x2: "14", y1: "3", y2: "10", key: "ota7mn" }],
  ["line", { x1: "3", x2: "10", y1: "21", y2: "14", key: "1atl0r" }]
];
var Maximize2 = createLucideIcon("Maximize2", __iconNode7);

// node_modules/lucide-react/dist/esm/icons/mic.js
var __iconNode8 = [
  ["path", { d: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z", key: "131961" }],
  ["path", { d: "M19 10v2a7 7 0 0 1-14 0v-2", key: "1vc78b" }],
  ["line", { x1: "12", x2: "12", y1: "19", y2: "22", key: "x3vr5v" }]
];
var Mic = createLucideIcon("Mic", __iconNode8);

// node_modules/lucide-react/dist/esm/icons/minimize-2.js
var __iconNode9 = [
  ["polyline", { points: "4 14 10 14 10 20", key: "11kfnr" }],
  ["polyline", { points: "20 10 14 10 14 4", key: "rlmsce" }],
  ["line", { x1: "14", x2: "21", y1: "10", y2: "3", key: "o5lafz" }],
  ["line", { x1: "3", x2: "10", y1: "21", y2: "14", key: "1atl0r" }]
];
var Minimize2 = createLucideIcon("Minimize2", __iconNode9);

// node_modules/lucide-react/dist/esm/icons/plus.js
var __iconNode10 = [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
];
var Plus = createLucideIcon("Plus", __iconNode10);

// node_modules/lucide-react/dist/esm/icons/refresh-cw.js
var __iconNode11 = [
  ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", key: "v9h5vc" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }],
  ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", key: "3uifl3" }],
  ["path", { d: "M8 16H3v5", key: "1cv678" }]
];
var RefreshCw = createLucideIcon("RefreshCw", __iconNode11);

// node_modules/lucide-react/dist/esm/icons/search.js
var __iconNode12 = [
  ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }],
  ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }]
];
var Search = createLucideIcon("Search", __iconNode12);

// node_modules/lucide-react/dist/esm/icons/shield-check.js
var __iconNode13 = [
  [
    "path",
    {
      d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
      key: "oel41y"
    }
  ],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }]
];
var ShieldCheck = createLucideIcon("ShieldCheck", __iconNode13);

// node_modules/lucide-react/dist/esm/icons/stethoscope.js
var __iconNode14 = [
  ["path", { d: "M11 2v2", key: "1539x4" }],
  ["path", { d: "M5 2v2", key: "1yf1q8" }],
  ["path", { d: "M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1", key: "rb5t3r" }],
  ["path", { d: "M8 15a6 6 0 0 0 12 0v-3", key: "x18d4x" }],
  ["circle", { cx: "20", cy: "10", r: "2", key: "ts1r5v" }]
];
var Stethoscope = createLucideIcon("Stethoscope", __iconNode14);

// node_modules/lucide-react/dist/esm/icons/video.js
var __iconNode15 = [
  [
    "path",
    {
      d: "m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",
      key: "ftymec"
    }
  ],
  ["rect", { x: "2", y: "6", width: "14", height: "12", rx: "2", key: "158x01" }]
];
var Video = createLucideIcon("Video", __iconNode15);

// node_modules/lucide-react/dist/esm/icons/x.js
var __iconNode16 = [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
];
var X = createLucideIcon("X", __iconNode16);

// src/modules/workflowFormsDirectory.ts
var GENERATED_WORKFLOW_FORMS_BY_ID = {
  "1": [
    {
      "id": "new_patient_registration",
      "title": "New Patient Registration Form",
      "purpose": "Capture and save new patient registration form data.",
      "fields": [
        {
          "key": "first_name",
          "label": "First name",
          "type": "text",
          "required": true,
          "note": "Legal first name as per national ID"
        },
        {
          "key": "middle_name",
          "label": "Middle name",
          "type": "text",
          "required": false,
          "note": "Middle name if applicable"
        },
        {
          "key": "last_name",
          "label": "Last name",
          "type": "text",
          "required": true,
          "note": "Surname / family name"
        },
        {
          "key": "date_of_birth",
          "label": "Date of birth",
          "type": "date",
          "required": true,
          "note": "Full DOB - used to calculate age"
        },
        {
          "key": "gender",
          "label": "Gender",
          "type": "select",
          "required": true,
          "options": [
            "Male",
            "Female",
            "Other"
          ],
          "note": "Male | Female | Other"
        },
        {
          "key": "marital_status",
          "label": "Marital status",
          "type": "select",
          "required": false,
          "options": [
            "Single",
            "Married",
            "Widowed",
            "Divorced"
          ],
          "note": "Single | Married | Widowed | Divorced"
        },
        {
          "key": "nationality",
          "label": "Nationality",
          "type": "text",
          "required": false,
          "note": "Country of citizenship"
        },
        {
          "key": "id_type",
          "label": "ID type",
          "type": "select",
          "required": true,
          "options": [
            "National ID",
            "Passport",
            "Birth cert",
            "Refugee",
            "Alien"
          ],
          "note": "National ID | Passport | Birth cert | Refugee | Alien"
        },
        {
          "key": "id_number",
          "label": "ID number",
          "type": "text",
          "required": true,
          "note": "Document identification number"
        },
        {
          "key": "sha_number",
          "label": "SHA number",
          "type": "text",
          "required": false,
          "note": "Social Health Authority number"
        },
        {
          "key": "primary_phone",
          "label": "Primary phone",
          "type": "tel",
          "required": true,
          "note": "Main contact mobile number"
        },
        {
          "key": "secondary_phone",
          "label": "Secondary phone",
          "type": "tel",
          "required": false,
          "note": "Alternate phone number"
        },
        {
          "key": "email_address",
          "label": "Email address",
          "type": "email",
          "required": false,
          "note": "For portal access and notifications"
        },
        {
          "key": "county",
          "label": "County",
          "type": "select",
          "required": true,
          "note": "Kenya county of residence"
        },
        {
          "key": "sub_county",
          "label": "Sub-county",
          "type": "select",
          "required": true,
          "note": "Sub-county within county"
        },
        {
          "key": "village_estate",
          "label": "Village / estate",
          "type": "text",
          "required": false,
          "note": "Village, estate or street name"
        },
        {
          "key": "address_line",
          "label": "Address line",
          "type": "text",
          "required": false,
          "note": "Physical or postal address"
        },
        {
          "key": "blood_group",
          "label": "Blood group",
          "type": "select",
          "required": false,
          "note": "ABO and Rh type if known"
        },
        {
          "key": "religion",
          "label": "Religion",
          "type": "select",
          "required": false,
          "note": "For dietary and pastoral care planning"
        },
        {
          "key": "occupation",
          "label": "Occupation",
          "type": "text",
          "required": false,
          "note": "Current occupation"
        },
        {
          "key": "education_level",
          "label": "Education level",
          "type": "select",
          "required": false,
          "options": [
            "None",
            "Primary",
            "Secondary",
            "Tertiary"
          ],
          "note": "None | Primary | Secondary | Tertiary"
        },
        {
          "key": "patient_photo",
          "label": "Patient photo",
          "type": "text",
          "required": false,
          "note": "Biometric photo for identity verification"
        }
      ]
    },
    {
      "id": "next_of_kin",
      "title": "Next of Kin Form",
      "purpose": "Capture and save next of kin form data.",
      "fields": [
        {
          "key": "full_name",
          "label": "Full name",
          "type": "text",
          "required": true,
          "note": "Complete name of next of kin"
        },
        {
          "key": "relationship",
          "label": "Relationship",
          "type": "select",
          "required": true,
          "options": [
            "Spouse",
            "Parent",
            "Child",
            "Sibling",
            "Guardian",
            "Other"
          ],
          "note": "Spouse | Parent | Child | Sibling | Guardian | Other"
        },
        {
          "key": "phone_number",
          "label": "Phone number",
          "type": "tel",
          "required": true,
          "note": "Primary contact number"
        },
        {
          "key": "email",
          "label": "Email",
          "type": "email",
          "required": false,
          "note": "Email address of next of kin"
        },
        {
          "key": "physical_address",
          "label": "Physical address",
          "type": "textarea",
          "required": false,
          "note": "Residential address"
        },
        {
          "key": "is_primary_contact",
          "label": "Is primary contact",
          "type": "checkbox",
          "required": true,
          "note": "Tick if this is the first emergency contact"
        },
        {
          "key": "has_consent_authority",
          "label": "Has consent authority",
          "type": "checkbox",
          "required": true,
          "note": "Tick if authorised to consent on behalf of patient"
        }
      ]
    },
    {
      "id": "insurance_registration",
      "title": "Insurance Registration Form",
      "purpose": "Capture and save insurance registration form data.",
      "fields": [
        {
          "key": "insurance_scheme",
          "label": "Insurance scheme",
          "type": "select",
          "required": true,
          "note": "Select insurer from approved scheme list"
        },
        {
          "key": "policy_number",
          "label": "Policy number",
          "type": "text",
          "required": true,
          "note": "Insurance policy or membership number"
        },
        {
          "key": "member_name_on_policy",
          "label": "Member name on policy",
          "type": "text",
          "required": true,
          "note": "Name as appearing on the insurance card"
        },
        {
          "key": "is_principal_member",
          "label": "Is principal member",
          "type": "select",
          "required": true,
          "options": [
            "Principal",
            "Dependent"
          ],
          "note": "Principal | Dependent"
        },
        {
          "key": "principal_id_number",
          "label": "Principal ID number",
          "type": "text",
          "required": false,
          "note": "If dependent: national ID of main member"
        },
        {
          "key": "policy_start_date",
          "label": "Policy start date",
          "type": "date",
          "required": false,
          "note": "Policy validity start"
        },
        {
          "key": "policy_expiry_date",
          "label": "Policy expiry date",
          "type": "date",
          "required": true,
          "note": "Policy expiry - system alerts if expired"
        },
        {
          "key": "annual_benefit_limit",
          "label": "Annual benefit limit",
          "type": "number",
          "required": false,
          "note": "Maximum coverage amount in KES"
        }
      ]
    }
  ],
  "2": [
    {
      "id": "admission",
      "title": "Admission Form",
      "purpose": "Capture and save admission form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "MRN - auto-fills demographics"
        },
        {
          "key": "admission_type",
          "label": "Admission type",
          "type": "select",
          "required": true,
          "options": [
            "Elective",
            "Emergency",
            "Transfer in",
            "Day case"
          ],
          "note": "Elective | Emergency | Transfer in | Day case"
        },
        {
          "key": "admission_source",
          "label": "Admission source",
          "type": "select",
          "required": true,
          "options": [
            "OPD",
            "Emergency",
            "Referral",
            "Theatre",
            "Direct"
          ],
          "note": "OPD | Emergency | Referral | Theatre | Direct"
        },
        {
          "key": "admitting_doctor",
          "label": "Admitting doctor",
          "type": "select",
          "required": true,
          "note": "Doctor requesting admission"
        },
        {
          "key": "admitting_diagnosis",
          "label": "Admitting diagnosis",
          "type": "text",
          "required": true,
          "note": "Working diagnosis at time of admission"
        },
        {
          "key": "ward",
          "label": "Ward",
          "type": "select",
          "required": true,
          "note": "Target ward"
        },
        {
          "key": "bed",
          "label": "Bed",
          "type": "select",
          "required": true,
          "note": "Available bed in selected ward"
        },
        {
          "key": "insurance_pre_authorisation",
          "label": "Insurance pre-authorisation",
          "type": "text",
          "required": false,
          "note": "Pre-auth reference number if insured"
        },
        {
          "key": "consent_obtained",
          "label": "Consent obtained",
          "type": "checkbox",
          "required": true,
          "note": "Confirm admission consent obtained"
        },
        {
          "key": "special_requirements",
          "label": "Special requirements",
          "type": "textarea",
          "required": false,
          "note": "Dietary, religious, or care requirements"
        }
      ]
    },
    {
      "id": "discharge",
      "title": "Discharge Form",
      "purpose": "Capture and save discharge form data.",
      "fields": [
        {
          "key": "discharge_type",
          "label": "Discharge type",
          "type": "select",
          "required": true,
          "options": [
            "Routine",
            "LAMA",
            "Transfer out",
            "Absconded",
            "Deceased",
            "Day case complete"
          ],
          "note": "Routine | LAMA | Transfer out | Absconded | Deceased | Day case complete"
        },
        {
          "key": "discharge_diagnosis",
          "label": "Discharge diagnosis",
          "type": "text",
          "required": true,
          "note": "Final confirmed diagnosis at discharge"
        },
        {
          "key": "summary_of_stay",
          "label": "Summary of stay",
          "type": "textarea",
          "required": true,
          "note": "Investigations done, procedures performed, treatment given"
        },
        {
          "key": "condition_at_discharge",
          "label": "Condition at discharge",
          "type": "select",
          "required": true,
          "options": [
            "Improved",
            "Stable",
            "Deteriorated",
            "Deceased"
          ],
          "note": "Improved | Stable | Deteriorated | Deceased"
        },
        {
          "key": "discharge_medications",
          "label": "Discharge medications",
          "type": "text",
          "required": true,
          "note": "All medications prescribed at discharge with dose, frequency, duration"
        },
        {
          "key": "follow_up_date",
          "label": "Follow-up date",
          "type": "date",
          "required": true,
          "note": "Date of next appointment"
        },
        {
          "key": "follow_up_doctor",
          "label": "Follow-up doctor",
          "type": "select",
          "required": false,
          "note": "Doctor to see at follow-up"
        },
        {
          "key": "follow_up_instructions",
          "label": "Follow-up instructions",
          "type": "textarea",
          "required": true,
          "note": "Warning signs to watch for, activity restrictions"
        },
        {
          "key": "wound_care_instructions",
          "label": "Wound care instructions",
          "type": "textarea",
          "required": false,
          "note": "For surgical or trauma patients"
        },
        {
          "key": "dietary_instructions",
          "label": "Dietary instructions",
          "type": "textarea",
          "required": false,
          "note": "Dietary modifications if needed"
        },
        {
          "key": "referring_back_to",
          "label": "Referring back to",
          "type": "text",
          "required": false,
          "note": "For transfer - facility receiving the patient"
        }
      ]
    },
    {
      "id": "ward_transfer",
      "title": "Ward Transfer Form",
      "purpose": "Capture and save ward transfer form data.",
      "fields": [
        {
          "key": "from_ward",
          "label": "From ward",
          "type": "text",
          "required": true,
          "note": "Current ward - auto-filled"
        },
        {
          "key": "from_bed",
          "label": "From bed",
          "type": "text",
          "required": true,
          "note": "Current bed - auto-filled"
        },
        {
          "key": "to_ward",
          "label": "To ward",
          "type": "select",
          "required": true,
          "note": "Destination ward"
        },
        {
          "key": "to_bed",
          "label": "To bed",
          "type": "select",
          "required": true,
          "note": "Available bed in destination ward"
        },
        {
          "key": "reason_for_transfer",
          "label": "Reason for transfer",
          "type": "textarea",
          "required": true,
          "note": "Clinical reason e.g. ICU escalation, step-down, bed availability"
        },
        {
          "key": "authorised_by",
          "label": "Authorised by",
          "type": "select",
          "required": true,
          "note": "Doctor approving the transfer"
        }
      ]
    }
  ],
  "4": [
    {
      "id": "appointment_booking",
      "title": "Appointment Booking Form",
      "purpose": "Capture and save appointment booking form data.",
      "fields": [
        {
          "key": "patient_search",
          "label": "Patient search",
          "type": "text",
          "required": true,
          "note": "Search by MRN, name, or ID number"
        },
        {
          "key": "appointment_type",
          "label": "Appointment type",
          "type": "select",
          "required": true,
          "options": [
            "New",
            "Follow-up",
            "Specialist",
            "Procedure",
            "Telemedicine"
          ],
          "note": "New | Follow-up | Specialist | Procedure | Telemedicine"
        },
        {
          "key": "preferred_doctor",
          "label": "Preferred doctor",
          "type": "select",
          "required": false,
          "note": "Select from available doctors"
        },
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Department or clinic"
        },
        {
          "key": "appointment_date",
          "label": "Appointment date",
          "type": "date",
          "required": true,
          "note": "Select from available slots calendar"
        },
        {
          "key": "appointment_time",
          "label": "Appointment time",
          "type": "time",
          "required": true,
          "note": "Available slot selected from calendar"
        },
        {
          "key": "chief_complaint",
          "label": "Chief complaint",
          "type": "text",
          "required": true,
          "note": "Patient's main reason for visit"
        },
        {
          "key": "booking_source",
          "label": "Booking source",
          "type": "select",
          "required": true,
          "options": [
            "Walk-in",
            "Phone",
            "Portal",
            "Referral"
          ],
          "note": "Walk-in | Phone | Portal | Referral"
        },
        {
          "key": "insurance_to_use",
          "label": "Insurance to use",
          "type": "select",
          "required": false,
          "note": "Active insurance scheme for this visit"
        },
        {
          "key": "notes",
          "label": "Notes",
          "type": "textarea",
          "required": false,
          "note": "Special scheduling instructions or requests"
        },
        {
          "key": "send_reminder",
          "label": "Send reminder",
          "type": "checkbox",
          "required": false,
          "note": "Tick to send SMS reminder to patient"
        }
      ]
    },
    {
      "id": "appointment_slot_configuration",
      "title": "Appointment Slot Configuration Form",
      "purpose": "Capture and save appointment slot configuration form data.",
      "fields": [
        {
          "key": "doctor",
          "label": "Doctor",
          "type": "select",
          "required": true,
          "note": "Doctor making their schedule available"
        },
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Clinic or consultation department"
        },
        {
          "key": "date",
          "label": "Date",
          "type": "date",
          "required": true,
          "note": "Date of availability"
        },
        {
          "key": "start_time",
          "label": "Start time",
          "type": "time",
          "required": true,
          "note": "Clinic start time"
        },
        {
          "key": "end_time",
          "label": "End time",
          "type": "time",
          "required": true,
          "note": "Clinic end time"
        },
        {
          "key": "slot_duration_minutes",
          "label": "Slot duration (minutes)",
          "type": "number",
          "required": true,
          "note": "Duration per appointment e.g. 15 | 20 | 30"
        },
        {
          "key": "slot_type",
          "label": "Slot type",
          "type": "select",
          "required": true,
          "options": [
            "OPD",
            "Telemedicine",
            "Procedure"
          ],
          "note": "OPD | Telemedicine | Procedure"
        },
        {
          "key": "maximum_patients",
          "label": "Maximum patients",
          "type": "number",
          "required": true,
          "note": "Maximum bookings for this session"
        }
      ]
    },
    {
      "id": "appointment_cancellation",
      "title": "Appointment Cancellation Form",
      "purpose": "Capture and save appointment cancellation form data.",
      "fields": [
        {
          "key": "cancellation_reason",
          "label": "Cancellation reason",
          "type": "select",
          "required": true,
          "options": [
            "Patient request",
            "Doctor unavailable",
            "Emergency",
            "Other"
          ],
          "note": "Patient request | Doctor unavailable | Emergency | Other"
        },
        {
          "key": "additional_notes",
          "label": "Additional notes",
          "type": "textarea",
          "required": false,
          "note": "Details about the cancellation"
        },
        {
          "key": "notify_patient",
          "label": "Notify patient",
          "type": "checkbox",
          "required": true,
          "note": "Send cancellation SMS/email to patient"
        },
        {
          "key": "reschedule_immediately",
          "label": "Reschedule immediately",
          "type": "checkbox",
          "required": false,
          "note": "Tick to open rebooking form immediately"
        }
      ]
    }
  ],
  "5": [
    {
      "id": "ward_configuration",
      "title": "Ward Configuration Form",
      "purpose": "Capture and save ward configuration form data.",
      "fields": [
        {
          "key": "ward_name",
          "label": "Ward name",
          "type": "text",
          "required": true,
          "note": "e.g. Male Medical Ward, Paediatric Ward"
        },
        {
          "key": "ward_type",
          "label": "Ward type",
          "type": "select",
          "required": true,
          "options": [
            "General",
            "Surgical",
            "Paediatric",
            "Maternity",
            "ICU",
            "NICU",
            "Isolation"
          ],
          "note": "General | Surgical | Paediatric | Maternity | ICU | NICU | Isolation"
        },
        {
          "key": "floor",
          "label": "Floor",
          "type": "text",
          "required": false,
          "note": "Building floor e.g. Ground, 1st, 2nd"
        },
        {
          "key": "total_beds",
          "label": "Total beds",
          "type": "number",
          "required": true,
          "note": "Total configured bed count"
        },
        {
          "key": "male_beds",
          "label": "Male beds",
          "type": "number",
          "required": false,
          "note": "Beds designated for male patients"
        },
        {
          "key": "female_beds",
          "label": "Female beds",
          "type": "number",
          "required": false,
          "note": "Beds designated for female patients"
        },
        {
          "key": "private_beds",
          "label": "Private beds",
          "type": "number",
          "required": false,
          "note": "Private room beds"
        },
        {
          "key": "ward_manager",
          "label": "Ward manager",
          "type": "select",
          "required": true,
          "note": "Staff member in charge of ward"
        }
      ]
    },
    {
      "id": "bed_status_update",
      "title": "Bed Status Update Form",
      "purpose": "Capture and save bed status update form data.",
      "fields": [
        {
          "key": "bed_number",
          "label": "Bed number",
          "type": "text",
          "required": true,
          "note": "Auto-filled from bed selection"
        },
        {
          "key": "status",
          "label": "Status",
          "type": "select",
          "required": true,
          "options": [
            "Available",
            "Occupied",
            "Cleaning",
            "Maintenance",
            "Reserved",
            "Closed"
          ],
          "note": "Available | Occupied | Cleaning | Maintenance | Reserved | Closed"
        },
        {
          "key": "housekeeping_notes",
          "label": "Housekeeping notes",
          "type": "text",
          "required": false,
          "note": "Special instructions for cleaning team"
        },
        {
          "key": "estimated_ready_time",
          "label": "Estimated ready time",
          "type": "time",
          "required": false,
          "note": "When bed will be ready for next patient"
        }
      ]
    }
  ],
  "6": [
    {
      "id": "clinical_encounter",
      "title": "Clinical Encounter Form",
      "purpose": "Capture and save clinical encounter form data.",
      "fields": [
        {
          "key": "chief_complaint",
          "label": "Chief complaint",
          "type": "text",
          "required": true,
          "note": "Reason for visit in patient's own words"
        },
        {
          "key": "history_of_presenting_illness",
          "label": "History of presenting illness",
          "type": "textarea",
          "required": true,
          "note": "Narrative: onset, duration, severity, progression, associated symptoms"
        },
        {
          "key": "past_medical_history",
          "label": "Past medical history",
          "type": "textarea",
          "required": false,
          "note": "Known conditions, hospitalisations, chronic diseases"
        },
        {
          "key": "past_surgical_history",
          "label": "Past surgical history",
          "type": "textarea",
          "required": false,
          "note": "Previous operations with dates"
        },
        {
          "key": "family_history",
          "label": "Family history",
          "type": "textarea",
          "required": false,
          "note": "Relevant family conditions - first-degree relatives"
        },
        {
          "key": "social_history",
          "label": "Social history",
          "type": "textarea",
          "required": false,
          "note": "Occupation, smoking, alcohol, substance use, living conditions"
        },
        {
          "key": "review_of_systems",
          "label": "Review of systems",
          "type": "checkbox",
          "required": false,
          "note": "Structured per-system enquiry"
        },
        {
          "key": "physical_examination",
          "label": "Physical examination",
          "type": "textarea",
          "required": true,
          "note": "Full examination findings per system"
        },
        {
          "key": "assessment_impression",
          "label": "Assessment / impression",
          "type": "textarea",
          "required": true,
          "note": "Clinical reasoning and differential diagnoses"
        },
        {
          "key": "plan",
          "label": "Plan",
          "type": "textarea",
          "required": true,
          "note": "Management plan - investigations, treatment, referrals"
        }
      ]
    },
    {
      "id": "diagnosis_entry",
      "title": "Diagnosis Entry Form",
      "purpose": "Capture and save diagnosis entry form data.",
      "fields": [
        {
          "key": "icd_10_code",
          "label": "ICD-10 code",
          "type": "text",
          "required": true,
          "note": "Searchable ICD-10 code and description"
        },
        {
          "key": "diagnosis_type",
          "label": "Diagnosis type",
          "type": "select",
          "required": true,
          "options": [
            "Principal",
            "Secondary",
            "Complication",
            "Comorbidity"
          ],
          "note": "Principal | Secondary | Complication | Comorbidity"
        },
        {
          "key": "status",
          "label": "Status",
          "type": "select",
          "required": true,
          "options": [
            "Provisional",
            "Confirmed",
            "Differential",
            "Ruled out"
          ],
          "note": "Provisional | Confirmed | Differential | Ruled out"
        },
        {
          "key": "onset_date",
          "label": "Onset date",
          "type": "date",
          "required": false,
          "note": "When condition began"
        },
        {
          "key": "is_chronic",
          "label": "Is chronic",
          "type": "checkbox",
          "required": false,
          "note": "Add to patient's problem list if chronic"
        },
        {
          "key": "notes",
          "label": "Notes",
          "type": "text",
          "required": false,
          "note": "Clinical notes on this diagnosis"
        }
      ]
    },
    {
      "id": "vital_signs",
      "title": "Vital Signs Form",
      "purpose": "Capture and save vital signs form data.",
      "fields": [
        {
          "key": "temperature_c",
          "label": "Temperature (\xB0C)",
          "type": "number",
          "required": false,
          "note": "Body temperature - normal 36.1-37.2"
        },
        {
          "key": "pulse_bpm",
          "label": "Pulse (bpm)",
          "type": "number",
          "required": false,
          "note": "Heart rate - normal 60-100"
        },
        {
          "key": "systolic_bp_mmhg",
          "label": "Systolic BP (mmHg)",
          "type": "number",
          "required": false,
          "note": "Systolic blood pressure"
        },
        {
          "key": "diastolic_bp_mmhg",
          "label": "Diastolic BP (mmHg)",
          "type": "number",
          "required": false,
          "note": "Diastolic blood pressure"
        },
        {
          "key": "respiratory_rate",
          "label": "Respiratory rate",
          "type": "number",
          "required": false,
          "note": "Breaths per minute - normal 12-20"
        },
        {
          "key": "spo2",
          "label": "SpO2 (%)",
          "type": "number",
          "required": false,
          "note": "Oxygen saturation - normal 95%"
        },
        {
          "key": "gcs_eye",
          "label": "GCS Eye",
          "type": "select",
          "required": false,
          "note": "1-4 component score"
        },
        {
          "key": "gcs_verbal",
          "label": "GCS Verbal",
          "type": "select",
          "required": false,
          "note": "1-5 component score"
        },
        {
          "key": "gcs_motor",
          "label": "GCS Motor",
          "type": "select",
          "required": false,
          "note": "1-6 component score"
        },
        {
          "key": "weight_kg",
          "label": "Weight (kg)",
          "type": "number",
          "required": false,
          "note": "Body weight"
        },
        {
          "key": "height_cm",
          "label": "Height (cm)",
          "type": "number",
          "required": false,
          "note": "Height for BMI calculation"
        },
        {
          "key": "pain_score_0_10",
          "label": "Pain score (0\u201310)",
          "type": "text",
          "required": false,
          "note": "Numeric pain rating scale"
        },
        {
          "key": "blood_glucose_mmol_l",
          "label": "Blood glucose (mmol/L)",
          "type": "number",
          "required": false,
          "note": "Bedside glucose reading"
        },
        {
          "key": "urine_output_ml",
          "label": "Urine output (mL)",
          "type": "number",
          "required": false,
          "note": "Urine output for period"
        }
      ]
    },
    {
      "id": "progress_note",
      "title": "Progress Note Form",
      "purpose": "Capture and save progress note form data.",
      "fields": [
        {
          "key": "note_date_time",
          "label": "Note date/time",
          "type": "datetime-local",
          "required": true,
          "note": "Auto-filled with current timestamp"
        },
        {
          "key": "soap_subjective",
          "label": "SOAP - Subjective",
          "type": "textarea",
          "required": true,
          "note": "Patient-reported changes since last review"
        },
        {
          "key": "soap_objective",
          "label": "SOAP - Objective",
          "type": "textarea",
          "required": true,
          "note": "Examination findings and observation data"
        },
        {
          "key": "soap_assessment",
          "label": "SOAP - Assessment",
          "type": "textarea",
          "required": true,
          "note": "Clinical interpretation - improving, stable, deteriorating"
        },
        {
          "key": "soap_plan",
          "label": "SOAP - Plan",
          "type": "textarea",
          "required": true,
          "note": "Changes to management plan"
        }
      ]
    },
    {
      "id": "clinical_order",
      "title": "Clinical Order Form",
      "purpose": "Capture and save clinical order form data.",
      "fields": [
        {
          "key": "order_type",
          "label": "Order type",
          "type": "select",
          "required": true,
          "options": [
            "Lab",
            "Radiology",
            "Referral",
            "Diet",
            "Procedure",
            "Nursing",
            "Physiotherapy"
          ],
          "note": "Lab | Radiology | Referral | Diet | Procedure | Nursing | Physiotherapy"
        },
        {
          "key": "priority",
          "label": "Priority",
          "type": "select",
          "required": true,
          "options": [
            "Routine",
            "Urgent",
            "STAT"
          ],
          "note": "Routine | Urgent | STAT"
        },
        {
          "key": "clinical_indication",
          "label": "Clinical indication",
          "type": "text",
          "required": true,
          "note": "Reason for the order"
        },
        {
          "key": "special_instructions",
          "label": "Special instructions",
          "type": "text",
          "required": false,
          "note": "Additional instructions for the receiving department"
        }
      ]
    }
  ],
  "7": [
    {
      "id": "nursing_assessment",
      "title": "Nursing Assessment Form",
      "purpose": "Capture and save nursing assessment form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from admission"
        },
        {
          "key": "assessment_date_time",
          "label": "Assessment date/time",
          "type": "datetime-local",
          "required": true,
          "note": "Current timestamp"
        },
        {
          "key": "nursing_history",
          "label": "Nursing history",
          "type": "textarea",
          "required": true,
          "note": "Nursing-focused history - hygiene, mobility, nutrition, elimination"
        },
        {
          "key": "current_medications",
          "label": "Current medications",
          "type": "text",
          "required": true,
          "note": "List of all current medications being taken"
        },
        {
          "key": "allergies",
          "label": "Allergies",
          "type": "text",
          "required": true,
          "note": "Pulled from patient allergy record"
        },
        {
          "key": "mobility_status",
          "label": "Mobility status",
          "type": "select",
          "required": true,
          "options": [
            "Independent",
            "Assisted",
            "Dependent",
            "Bedbound"
          ],
          "note": "Independent | Assisted | Dependent | Bedbound"
        },
        {
          "key": "self_care_ability",
          "label": "Self-care ability",
          "type": "select",
          "required": true,
          "options": [
            "Independent",
            "Needs help",
            "Fully dependent"
          ],
          "note": "Independent | Needs help | Fully dependent"
        },
        {
          "key": "nutritional_status",
          "label": "Nutritional status",
          "type": "text",
          "required": true,
          "options": [
            "Adequate",
            "At risk",
            "Malnourished"
          ],
          "note": "Adequate | At risk | Malnourished"
        },
        {
          "key": "skin_integrity",
          "label": "Skin integrity",
          "type": "select",
          "required": true,
          "options": [
            "Intact",
            "Redness",
            "Wound",
            "Pressure injury"
          ],
          "note": "Intact | Redness | Wound | Pressure injury"
        },
        {
          "key": "risk_assessments",
          "label": "Risk assessments",
          "type": "checkbox",
          "required": true,
          "note": "Falls risk | Pressure injury risk | DVT risk | Nutritional risk"
        },
        {
          "key": "psychological_status",
          "label": "Psychological status",
          "type": "text",
          "required": false,
          "note": "Mood, anxiety, orientation to time and place"
        }
      ]
    },
    {
      "id": "medication_administration_record_mar",
      "title": "Medication Administration Record (MAR)",
      "purpose": "Capture and save medication administration record (mar) data.",
      "fields": [
        {
          "key": "drug_name",
          "label": "Drug name",
          "type": "text",
          "required": true,
          "note": "Auto-filled from prescription"
        },
        {
          "key": "dose",
          "label": "Dose",
          "type": "text",
          "required": true,
          "note": "Prescribed dose"
        },
        {
          "key": "route",
          "label": "Route",
          "type": "text",
          "required": true,
          "note": "Prescribed route"
        },
        {
          "key": "scheduled_time",
          "label": "Scheduled time",
          "type": "text",
          "required": true,
          "note": "Time drug is due"
        },
        {
          "key": "administration_time",
          "label": "Administration time",
          "type": "time",
          "required": true,
          "note": "Actual time drug was given"
        },
        {
          "key": "administered_by",
          "label": "Administered by",
          "type": "text",
          "required": true,
          "note": "Logged-in nurse - auto-filled"
        },
        {
          "key": "status",
          "label": "Status",
          "type": "select",
          "required": true,
          "options": [
            "Given",
            "Withheld",
            "Not given",
            "Patient refused"
          ],
          "note": "Given | Withheld | Not given | Patient refused"
        },
        {
          "key": "dose_given",
          "label": "Dose given",
          "type": "text",
          "required": false,
          "note": "If different from prescribed dose - state reason"
        },
        {
          "key": "administration_site",
          "label": "Administration site",
          "type": "text",
          "required": false,
          "note": "Injection site e.g. Left deltoid"
        },
        {
          "key": "withhold_reason",
          "label": "Withhold reason",
          "type": "text",
          "required": false,
          "note": "Mandatory if dose was withheld"
        }
      ]
    },
    {
      "id": "nursing_handover",
      "title": "Nursing Handover Form",
      "purpose": "Capture and save nursing handover form data.",
      "fields": [
        {
          "key": "ward",
          "label": "Ward",
          "type": "text",
          "required": true,
          "note": "Current ward - auto-filled"
        },
        {
          "key": "shift_handover_time",
          "label": "Shift handover time",
          "type": "datetime-local",
          "required": true,
          "note": "Time of handover"
        },
        {
          "key": "outgoing_nurse",
          "label": "Outgoing nurse",
          "type": "text",
          "required": true,
          "note": "Auto-filled from login"
        },
        {
          "key": "incoming_nurse",
          "label": "Incoming nurse",
          "type": "select",
          "required": true,
          "note": "Nurse receiving the handover"
        },
        {
          "key": "patient_summaries",
          "label": "Patient summaries",
          "type": "text",
          "required": true,
          "note": "Per-patient: current status, concerns, pending tasks"
        },
        {
          "key": "general_ward_notes",
          "label": "General ward notes",
          "type": "textarea",
          "required": false,
          "note": "Equipment issues, staffing concerns, incidents"
        },
        {
          "key": "incoming_nurse_acknowledgement",
          "label": "Incoming nurse acknowledgement",
          "type": "text",
          "required": true,
          "note": "Digital sign-off by incoming nurse"
        }
      ]
    },
    {
      "id": "fluid_balance_chart",
      "title": "Fluid Balance Chart",
      "purpose": "Capture and save fluid balance chart data.",
      "fields": [
        {
          "key": "recording_time",
          "label": "Recording time",
          "type": "datetime-local",
          "required": true,
          "note": "Hourly for ICU, 4-hourly for wards"
        },
        {
          "key": "oral_intake_ml",
          "label": "Oral intake (mL)",
          "type": "number",
          "required": false,
          "note": "Fluids taken by mouth"
        },
        {
          "key": "iv_fluids_ml",
          "label": "IV fluids (mL)",
          "type": "number",
          "required": false,
          "note": "Intravenous fluids infused"
        },
        {
          "key": "ng_feed_ml",
          "label": "NG feed (mL)",
          "type": "number",
          "required": false,
          "note": "Nasogastric feed volume"
        },
        {
          "key": "blood_products_ml",
          "label": "Blood products (mL)",
          "type": "number",
          "required": false,
          "note": "Blood or blood products given"
        },
        {
          "key": "urine_output_ml",
          "label": "Urine output (mL)",
          "type": "number",
          "required": false,
          "note": "Urine measured in catheter bag or urinal"
        },
        {
          "key": "drain_output_ml",
          "label": "Drain output (mL)",
          "type": "number",
          "required": false,
          "note": "Surgical drain drainage"
        },
        {
          "key": "vomit_ml",
          "label": "Vomit (mL)",
          "type": "number",
          "required": false,
          "note": "Vomit or NG aspirate"
        },
        {
          "key": "stool_ml",
          "label": "Stool (mL)",
          "type": "number",
          "required": false,
          "note": "Estimated stool output"
        }
      ]
    },
    {
      "id": "pressure_injury_braden_scale",
      "title": "Pressure Injury Braden Scale Form",
      "purpose": "Capture and save pressure injury braden scale form data.",
      "fields": [
        {
          "key": "sensory_perception",
          "label": "Sensory perception",
          "type": "select",
          "required": true,
          "note": "1-Completely limited to 4-No impairment"
        },
        {
          "key": "moisture",
          "label": "Moisture",
          "type": "select",
          "required": true,
          "note": "1-Constantly moist to 4-Rarely moist"
        },
        {
          "key": "activity",
          "label": "Activity",
          "type": "select",
          "required": true,
          "note": "1-Bedfast to 4-Walks frequently"
        },
        {
          "key": "mobility",
          "label": "Mobility",
          "type": "select",
          "required": true,
          "note": "1-Completely immobile to 4-No limitations"
        },
        {
          "key": "nutrition",
          "label": "Nutrition",
          "type": "select",
          "required": true,
          "note": "1-Very poor to 4-Excellent"
        },
        {
          "key": "friction_and_shear",
          "label": "Friction & shear",
          "type": "select",
          "required": true,
          "note": "1-Problem to 3-No apparent problem"
        },
        {
          "key": "existing_pressure_injuries",
          "label": "Existing pressure injuries",
          "type": "text",
          "required": false,
          "note": "Site, stage, size, description of current wounds"
        },
        {
          "key": "prevention_plan",
          "label": "Prevention plan",
          "type": "checkbox",
          "required": true,
          "note": "Repositioning | Heel offloading | Special mattress | Skin care"
        }
      ]
    }
  ],
  "8": [
    {
      "id": "lab_order",
      "title": "Lab Order Form",
      "purpose": "Capture and save lab order form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from encounter"
        },
        {
          "key": "ordering_doctor",
          "label": "Ordering doctor",
          "type": "text",
          "required": true,
          "note": "Auto-filled from encounter"
        },
        {
          "key": "tests_requested",
          "label": "Tests requested",
          "type": "text",
          "required": true,
          "note": "Multi-select from test catalogue with category and sample type"
        },
        {
          "key": "priority",
          "label": "Priority",
          "type": "select",
          "required": true,
          "options": [
            "Routine",
            "Urgent",
            "STAT"
          ],
          "note": "Routine | Urgent | STAT"
        },
        {
          "key": "clinical_indication",
          "label": "Clinical indication",
          "type": "text",
          "required": true,
          "note": "Why these tests are being ordered"
        },
        {
          "key": "special_instructions",
          "label": "Special instructions",
          "type": "text",
          "required": false,
          "note": "e.g. Fasting, timed specimen, specific time"
        }
      ]
    },
    {
      "id": "specimen_collection",
      "title": "Specimen Collection Form",
      "purpose": "Capture and save specimen collection form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from lab order"
        },
        {
          "key": "test_s_ordered",
          "label": "Test(s) ordered",
          "type": "text",
          "required": true,
          "note": "List of ordered tests"
        },
        {
          "key": "specimen_type",
          "label": "Specimen type",
          "type": "text",
          "required": true,
          "note": "Auto-filled based on test - blood, urine, swab"
        },
        {
          "key": "tube_type",
          "label": "Tube type",
          "type": "text",
          "required": true,
          "note": "Colour-coded tube e.g. EDTA purple, SST gold"
        },
        {
          "key": "volume_collected_ml",
          "label": "Volume collected (mL)",
          "type": "number",
          "required": true,
          "note": "Actual volume collected"
        },
        {
          "key": "collection_time",
          "label": "Collection time",
          "type": "datetime-local",
          "required": true,
          "note": "Exact time of collection"
        },
        {
          "key": "collected_by",
          "label": "Collected by",
          "type": "text",
          "required": true,
          "note": "Auto-filled - logged in phlebotomist"
        },
        {
          "key": "specimen_condition",
          "label": "Specimen condition",
          "type": "select",
          "required": true,
          "options": [
            "Adequate",
            "Haemolysed",
            "Clotted",
            "Insufficient",
            "Wrong tube"
          ],
          "note": "Adequate | Haemolysed | Clotted | Insufficient | Wrong tube"
        },
        {
          "key": "print_barcode_label",
          "label": "Print barcode label",
          "type": "text",
          "required": true,
          "note": "Auto-generates barcode label for tube"
        }
      ]
    },
    {
      "id": "result_entry",
      "title": "Result Entry Form",
      "purpose": "Capture and save result entry form data.",
      "fields": [
        {
          "key": "specimen_barcode",
          "label": "Specimen barcode",
          "type": "text",
          "required": true,
          "note": "Scan or type specimen barcode"
        },
        {
          "key": "analyte_name",
          "label": "Analyte name",
          "type": "text",
          "required": true,
          "note": "Auto-filled from test definition"
        },
        {
          "key": "result_value",
          "label": "Result value",
          "type": "text",
          "required": true,
          "note": "Numeric or text result"
        },
        {
          "key": "result_unit",
          "label": "Result unit",
          "type": "text",
          "required": true,
          "note": "Auto-filled from test definition"
        },
        {
          "key": "reference_range",
          "label": "Reference range",
          "type": "text",
          "required": true,
          "note": "Auto-calculated from patient age and gender"
        },
        {
          "key": "interpretation",
          "label": "Interpretation",
          "type": "select",
          "required": true,
          "options": [
            "Auto-flagged: Normal",
            "Low",
            "High",
            "Critical - editable"
          ],
          "note": "Auto-flagged: Normal | Low | High | Critical - editable"
        },
        {
          "key": "analyser_id",
          "label": "Analyser ID",
          "type": "select",
          "required": false,
          "note": "Instrument that produced the result"
        },
        {
          "key": "technician_notes",
          "label": "Technician notes",
          "type": "text",
          "required": false,
          "note": "Comments on result quality or methodology"
        },
        {
          "key": "critical_value_alert",
          "label": "Critical value alert",
          "type": "text",
          "required": true,
          "note": "Auto-triggers alert if critical threshold crossed"
        }
      ]
    },
    {
      "id": "quality_control",
      "title": "Quality Control Form",
      "purpose": "Capture and save quality control form data.",
      "fields": [
        {
          "key": "instrument",
          "label": "Instrument",
          "type": "select",
          "required": true,
          "note": "Analyser being quality controlled"
        },
        {
          "key": "test_analyte",
          "label": "Test / analyte",
          "type": "select",
          "required": true,
          "note": "Test being QC'd"
        },
        {
          "key": "qc_level",
          "label": "QC level",
          "type": "select",
          "required": true,
          "options": [
            "Level 1 (low)",
            "Level 2 (normal)",
            "Level 3 (high)"
          ],
          "note": "Level 1 (low) | Level 2 (normal) | Level 3 (high)"
        },
        {
          "key": "expected_value",
          "label": "Expected value",
          "type": "text",
          "required": true,
          "note": "Target value from QC lot insert"
        },
        {
          "key": "measured_value",
          "label": "Measured value",
          "type": "number",
          "required": true,
          "note": "Result obtained on QC material"
        },
        {
          "key": "westgard_rule_violated",
          "label": "Westgard rule violated",
          "type": "text",
          "required": true,
          "note": "Auto-checked against Westgard rules"
        },
        {
          "key": "qc_result",
          "label": "QC result",
          "type": "select",
          "required": true,
          "options": [
            "Pass",
            "Fail - auto-determined"
          ],
          "note": "Pass | Fail - auto-determined"
        },
        {
          "key": "action_taken",
          "label": "Action taken",
          "type": "textarea",
          "required": false,
          "note": "Required if QC fails - recalibration, repeat, engineer call"
        }
      ]
    }
  ],
  "9": [
    {
      "id": "radiology_request",
      "title": "Radiology Request Form",
      "purpose": "Capture and save radiology request form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from encounter"
        },
        {
          "key": "modality",
          "label": "Modality",
          "type": "select",
          "required": true,
          "options": [
            "X-Ray",
            "CT",
            "MRI",
            "Ultrasound",
            "Mammography",
            "Fluoroscopy"
          ],
          "note": "X-Ray | CT | MRI | Ultrasound | Mammography | Fluoroscopy"
        },
        {
          "key": "body_part_examination",
          "label": "Body part / examination",
          "type": "text",
          "required": true,
          "note": "Specific examination e.g. Chest PA view, CT abdomen with contrast"
        },
        {
          "key": "laterality",
          "label": "Laterality",
          "type": "select",
          "required": false,
          "options": [
            "Left",
            "Right",
            "Bilateral",
            "Not applicable"
          ],
          "note": "Left | Right | Bilateral | Not applicable"
        },
        {
          "key": "contrast_required",
          "label": "Contrast required",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "priority",
          "label": "Priority",
          "type": "select",
          "required": true,
          "options": [
            "Routine",
            "Urgent",
            "STAT"
          ],
          "note": "Routine | Urgent | STAT"
        },
        {
          "key": "clinical_indication",
          "label": "Clinical indication",
          "type": "textarea",
          "required": true,
          "note": "Reason for imaging - shown to radiographer"
        },
        {
          "key": "relevant_history",
          "label": "Relevant history",
          "type": "text",
          "required": false,
          "note": "Previous imaging, allergies, renal function for contrast"
        },
        {
          "key": "referring_doctor",
          "label": "Referring doctor",
          "type": "text",
          "required": true,
          "note": "Auto-filled from encounter"
        }
      ]
    },
    {
      "id": "radiography_technique",
      "title": "Radiography Technique Form",
      "purpose": "Capture and save radiography technique form data.",
      "fields": [
        {
          "key": "patient_id_check",
          "label": "Patient ID check",
          "type": "checkbox",
          "required": true,
          "note": "Confirm patient identity before imaging"
        },
        {
          "key": "modality_used",
          "label": "Modality used",
          "type": "text",
          "required": true,
          "note": "Auto-filled from order"
        },
        {
          "key": "patient_position",
          "label": "Patient position",
          "type": "text",
          "required": true,
          "note": "Position used e.g. PA erect, Left lateral decubitus"
        },
        {
          "key": "exposure_parameters",
          "label": "Exposure parameters",
          "type": "text",
          "required": false,
          "note": "kVp, mAs - for X-Ray"
        },
        {
          "key": "contrast_details",
          "label": "Contrast details",
          "type": "text",
          "required": false,
          "note": "Contrast agent, volume, route, batch number"
        },
        {
          "key": "scan_protocol",
          "label": "Scan protocol",
          "type": "text",
          "required": false,
          "note": "Protocol used for CT/MRI"
        },
        {
          "key": "radiographer_notes",
          "label": "Radiographer notes",
          "type": "text",
          "required": false,
          "note": "Technical notes on image acquisition"
        },
        {
          "key": "accession_number",
          "label": "Accession number",
          "type": "text",
          "required": true,
          "note": "Auto-generated RIS accession number"
        },
        {
          "key": "images_sent_to_pacs",
          "label": "Images sent to PACS",
          "type": "checkbox",
          "required": true,
          "note": "Confirm images transmitted to PACS viewer"
        }
      ]
    },
    {
      "id": "radiology_report",
      "title": "Radiology Report Form",
      "purpose": "Capture and save radiology report form data.",
      "fields": [
        {
          "key": "examination",
          "label": "Examination",
          "type": "text",
          "required": true,
          "note": "Auto-filled from order"
        },
        {
          "key": "technique",
          "label": "Technique",
          "type": "textarea",
          "required": true,
          "note": "Imaging technique, projections, contrast used"
        },
        {
          "key": "findings",
          "label": "Findings",
          "type": "textarea",
          "required": true,
          "note": "Detailed radiological findings - systematic description"
        },
        {
          "key": "impression",
          "label": "Impression",
          "type": "textarea",
          "required": true,
          "note": "Summary conclusion and diagnostic impression"
        },
        {
          "key": "recommendations",
          "label": "Recommendations",
          "type": "text",
          "required": false,
          "note": "Suggested follow-up imaging or clinical action"
        },
        {
          "key": "is_critical_finding",
          "label": "Is critical finding",
          "type": "checkbox",
          "required": true,
          "note": "Tick for critical findings requiring urgent communication"
        },
        {
          "key": "radiologist_signature",
          "label": "Radiologist signature",
          "type": "text",
          "required": true,
          "note": "Authorisation sign-off"
        }
      ]
    }
  ],
  "10": [
    {
      "id": "prescription_dispensing",
      "title": "Prescription Dispensing Form",
      "purpose": "Capture and save prescription dispensing form data.",
      "fields": [
        {
          "key": "prescription",
          "label": "Prescription",
          "type": "text",
          "required": true,
          "note": "Auto-filled from EMR prescription"
        },
        {
          "key": "drug_name",
          "label": "Drug name",
          "type": "text",
          "required": true,
          "note": "Generic name from formulary"
        },
        {
          "key": "dose_and_route",
          "label": "Dose and route",
          "type": "text",
          "required": true,
          "note": "Auto-filled from prescription"
        },
        {
          "key": "quantity_to_dispense",
          "label": "Quantity to dispense",
          "type": "number",
          "required": true,
          "note": "Units to give to patient"
        },
        {
          "key": "batch_number",
          "label": "Batch number",
          "type": "text",
          "required": true,
          "note": "Batch number from the dispensed pack"
        },
        {
          "key": "expiry_date",
          "label": "Expiry date",
          "type": "date",
          "required": true,
          "note": "Expiry date of dispensed batch"
        },
        {
          "key": "drug_interaction_check",
          "label": "Drug interaction check",
          "type": "text",
          "required": true,
          "note": "Auto-run at dispensing - alert displayed if interaction"
        },
        {
          "key": "interaction_override_reason",
          "label": "Interaction override reason",
          "type": "text",
          "required": false,
          "note": "Required if overriding a drug interaction alert"
        },
        {
          "key": "patient_counselled",
          "label": "Patient counselled",
          "type": "checkbox",
          "required": true,
          "note": "Confirm patient was counselled on drug use"
        },
        {
          "key": "dispensed_by",
          "label": "Dispensed by",
          "type": "text",
          "required": true,
          "note": "Auto-filled - logged in pharmacist"
        }
      ]
    },
    {
      "id": "drug_formulary_entry",
      "title": "Drug Formulary Entry Form",
      "purpose": "Capture and save drug formulary entry form data.",
      "fields": [
        {
          "key": "generic_name",
          "label": "Generic name",
          "type": "text",
          "required": true,
          "note": "WHO INN generic name"
        },
        {
          "key": "brand_names",
          "label": "Brand names",
          "type": "text",
          "required": false,
          "note": "Known brand names for this drug"
        },
        {
          "key": "drug_class",
          "label": "Drug class",
          "type": "select",
          "required": true,
          "note": "Pharmacological class e.g. PENICILLIN, SSRI, NSAID"
        },
        {
          "key": "therapeutic_category",
          "label": "Therapeutic category",
          "type": "select",
          "required": true,
          "options": [
            "Antibiotic",
            "Analgesic",
            "Antihypertensive",
            "etc."
          ],
          "note": "Antibiotic | Analgesic | Antihypertensive | etc."
        },
        {
          "key": "formulation",
          "label": "Formulation",
          "type": "select",
          "required": true,
          "options": [
            "Tablet",
            "Capsule",
            "Syrup",
            "Injection",
            "Cream",
            "Inhaler"
          ],
          "note": "Tablet | Capsule | Syrup | Injection | Cream | Inhaler"
        },
        {
          "key": "strength",
          "label": "Strength",
          "type": "text",
          "required": true,
          "note": "e.g. 500mg, 5mg/5mL"
        },
        {
          "key": "atc_code",
          "label": "ATC code",
          "type": "text",
          "required": false,
          "note": "WHO ATC classification code"
        },
        {
          "key": "is_controlled_substance",
          "label": "Is controlled substance",
          "type": "checkbox",
          "required": true,
          "note": "Tick for narcotics and psychotropics"
        },
        {
          "key": "is_on_essential_medicines_list",
          "label": "Is on essential medicines list",
          "type": "checkbox",
          "required": true,
          "note": "Kenya EML status"
        },
        {
          "key": "requires_prescription",
          "label": "Requires prescription",
          "type": "checkbox",
          "required": true,
          "note": "Untick for OTC drugs"
        },
        {
          "key": "minimum_stock_level",
          "label": "Minimum stock level",
          "type": "number",
          "required": true,
          "note": "Reorder trigger quantity"
        },
        {
          "key": "unit_cost_kes",
          "label": "Unit cost (KES)",
          "type": "number",
          "required": true,
          "note": "Cost to hospital per unit"
        },
        {
          "key": "selling_price_kes",
          "label": "Selling price (KES)",
          "type": "number",
          "required": true,
          "note": "Patient charge per unit"
        }
      ]
    },
    {
      "id": "pharmacy_return",
      "title": "Pharmacy Return Form",
      "purpose": "Capture and save pharmacy return form data.",
      "fields": [
        {
          "key": "return_type",
          "label": "Return type",
          "type": "select",
          "required": true,
          "options": [
            "Ward to pharmacy",
            "Patient return",
            "Expired",
            "Damaged",
            "Recall"
          ],
          "note": "Ward to pharmacy | Patient return | Expired | Damaged | Recall"
        },
        {
          "key": "drug",
          "label": "Drug",
          "type": "select",
          "required": true,
          "note": "Drug being returned"
        },
        {
          "key": "quantity_returned",
          "label": "Quantity returned",
          "type": "number",
          "required": true,
          "note": "Number of units returned"
        },
        {
          "key": "batch_number",
          "label": "Batch number",
          "type": "text",
          "required": true,
          "note": "Batch of returned drugs"
        },
        {
          "key": "reason_for_return",
          "label": "Reason for return",
          "type": "textarea",
          "required": true,
          "note": "Clinical or administrative reason"
        },
        {
          "key": "condition_on_return",
          "label": "Condition on return",
          "type": "select",
          "required": true,
          "options": [
            "Resaleable",
            "Destroyed",
            "Quarantined"
          ],
          "note": "Resaleable | Destroyed | Quarantined"
        }
      ]
    }
  ],
  "11": [
    {
      "id": "surgical_booking",
      "title": "Surgical Booking Form",
      "purpose": "Capture and save surgical booking form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from admission"
        },
        {
          "key": "procedure_name",
          "label": "Procedure name",
          "type": "text",
          "required": true,
          "note": "Name of procedure to be performed"
        },
        {
          "key": "procedure_codes",
          "label": "Procedure codes",
          "type": "text",
          "required": false,
          "note": "CPT or local procedure codes"
        },
        {
          "key": "lead_surgeon",
          "label": "Lead surgeon",
          "type": "select",
          "required": true,
          "note": "Primary operating surgeon"
        },
        {
          "key": "anaesthetist",
          "label": "Anaesthetist",
          "type": "select",
          "required": true,
          "note": "Assigned anaesthetist"
        },
        {
          "key": "theatre",
          "label": "Theatre",
          "type": "select",
          "required": true,
          "note": "Available operating theatre"
        },
        {
          "key": "surgery_date",
          "label": "Surgery date",
          "type": "date",
          "required": true,
          "note": "Planned date of surgery"
        },
        {
          "key": "start_time",
          "label": "Start time",
          "type": "time",
          "required": true,
          "note": "Planned start time"
        },
        {
          "key": "estimated_duration_min",
          "label": "Estimated duration (min)",
          "type": "number",
          "required": true,
          "note": "Expected duration in minutes"
        },
        {
          "key": "case_type",
          "label": "Case type",
          "type": "select",
          "required": true,
          "options": [
            "Elective",
            "Emergency",
            "Urgent"
          ],
          "note": "Elective | Emergency | Urgent"
        },
        {
          "key": "anaesthesia_type",
          "label": "Anaesthesia type",
          "type": "select",
          "required": true,
          "options": [
            "General",
            "Spinal",
            "Epidural",
            "Local",
            "Sedation",
            "Regional"
          ],
          "note": "General | Spinal | Epidural | Local | Sedation | Regional"
        },
        {
          "key": "asa_grade",
          "label": "ASA grade",
          "type": "select",
          "required": true,
          "options": [
            "ASA I",
            "II",
            "III",
            "IV",
            "V",
            "VI"
          ],
          "note": "ASA I | II | III | IV | V | VI"
        },
        {
          "key": "blood_required",
          "label": "Blood required",
          "type": "checkbox",
          "required": false,
          "note": "Tick if blood products may be needed"
        },
        {
          "key": "units_requested",
          "label": "Units requested",
          "type": "number",
          "required": false,
          "note": "Blood units to prepare"
        }
      ]
    },
    {
      "id": "pre_operative_checklist",
      "title": "Pre-operative Checklist",
      "purpose": "Capture and save pre-operative checklist data.",
      "fields": [
        {
          "key": "consent_signed",
          "label": "Consent signed",
          "type": "checkbox",
          "required": true,
          "note": "Surgical consent form obtained"
        },
        {
          "key": "anaesthetic_consent",
          "label": "Anaesthetic consent",
          "type": "checkbox",
          "required": true,
          "note": "Anaesthetic consent obtained"
        },
        {
          "key": "site_marked",
          "label": "Site marked",
          "type": "checkbox",
          "required": false,
          "note": "Surgical site marked if laterality applies"
        },
        {
          "key": "site_marking_confirmed",
          "label": "Site marking confirmed",
          "type": "checkbox",
          "required": false,
          "note": "Surgeon confirmed marking"
        },
        {
          "key": "allergies_checked",
          "label": "Allergies checked",
          "type": "checkbox",
          "required": true,
          "note": "Known allergies reviewed"
        },
        {
          "key": "fasting_confirmed",
          "label": "Fasting confirmed",
          "type": "checkbox",
          "required": true,
          "note": "Patient has fasted as required"
        },
        {
          "key": "fasting_duration_hours",
          "label": "Fasting duration (hours)",
          "type": "number",
          "required": true,
          "note": "Hours fasted - minimum 6h for solids, 2h for clear fluids"
        },
        {
          "key": "implants_removed",
          "label": "Implants removed",
          "type": "checkbox",
          "required": false,
          "note": "Dentures, hearing aids, jewellery, prosthetics removed"
        },
        {
          "key": "blood_results_available",
          "label": "Blood results available",
          "type": "checkbox",
          "required": true,
          "note": "Required pre-op bloods checked and available"
        },
        {
          "key": "imaging_available",
          "label": "Imaging available",
          "type": "checkbox",
          "required": false,
          "note": "Relevant imaging available for viewing in theatre"
        },
        {
          "key": "iv_access_secured",
          "label": "IV access secured",
          "type": "checkbox",
          "required": true,
          "note": "Intravenous cannula in situ"
        },
        {
          "key": "pre_medication_given",
          "label": "Pre-medication given",
          "type": "text",
          "required": false,
          "note": "Pre-med drugs given with time"
        },
        {
          "key": "patient_identity_confirmed",
          "label": "Patient identity confirmed",
          "type": "checkbox",
          "required": true,
          "note": "Patient name and DOB confirmed at gate"
        }
      ]
    },
    {
      "id": "anaesthesia_record",
      "title": "Anaesthesia Record Form",
      "purpose": "Capture and save anaesthesia record form data.",
      "fields": [
        {
          "key": "pre_op_assessment",
          "label": "Pre-op assessment",
          "type": "textarea",
          "required": true,
          "note": "Airway assessment, co-morbidities, anaesthetic plan"
        },
        {
          "key": "pre_medication",
          "label": "Pre-medication",
          "type": "text",
          "required": false,
          "note": "Pre-med drugs given"
        },
        {
          "key": "induction_agent",
          "label": "Induction agent",
          "type": "text",
          "required": true,
          "note": "Drug used for anaesthesia induction e.g. Propofol 2mg/kg"
        },
        {
          "key": "airway_management",
          "label": "Airway management",
          "type": "select",
          "required": true,
          "options": [
            "ETT",
            "LMA",
            "Mask",
            "Awake fibre-optic"
          ],
          "note": "ETT | LMA | Mask | Awake fibre-optic"
        },
        {
          "key": "ett_size",
          "label": "ETT size",
          "type": "text",
          "required": false,
          "note": "Tube size if intubated e.g. 7.5mm"
        },
        {
          "key": "maintenance_agent",
          "label": "Maintenance agent",
          "type": "text",
          "required": true,
          "note": "Drug/gas for maintenance e.g. Sevoflurane 2%, Propofol infusion"
        },
        {
          "key": "intraoperative_monitoring",
          "label": "Intraoperative monitoring",
          "type": "time",
          "required": true,
          "note": "BP, HR, SpO2, EtCO2, Temp - recorded every 5 minutes"
        },
        {
          "key": "total_fluid_input_ml",
          "label": "Total fluid input (mL)",
          "type": "number",
          "required": true,
          "note": "Total IV fluids given intraoperatively"
        },
        {
          "key": "estimated_blood_loss_ml",
          "label": "Estimated blood loss (mL)",
          "type": "number",
          "required": true,
          "note": "Estimated intraoperative blood loss"
        },
        {
          "key": "urine_output_ml",
          "label": "Urine output (mL)",
          "type": "number",
          "required": false,
          "note": "Intraoperative urine output if catheterised"
        },
        {
          "key": "reversal_agents",
          "label": "Reversal agents",
          "type": "text",
          "required": false,
          "note": "Reversal drugs given e.g. Neostigmine, Sugammadex"
        },
        {
          "key": "extubation_time",
          "label": "Extubation time",
          "type": "time",
          "required": false,
          "note": "If intubated - time of extubation"
        },
        {
          "key": "complications",
          "label": "Complications",
          "type": "textarea",
          "required": false,
          "note": "Any anaesthetic complications"
        },
        {
          "key": "recovery_notes",
          "label": "Recovery notes",
          "type": "textarea",
          "required": true,
          "note": "Post-anaesthesia recovery documentation"
        }
      ]
    },
    {
      "id": "swab_and_instrument_count",
      "title": "Swab & Instrument Count Form",
      "purpose": "Capture and save swab & instrument count form data.",
      "fields": [
        {
          "key": "count_type",
          "label": "Count type",
          "type": "select",
          "required": true,
          "options": [
            "Opening",
            "Pre-closure",
            "Closing",
            "Additional"
          ],
          "note": "Opening | Pre-closure | Closing | Additional"
        },
        {
          "key": "swab_count",
          "label": "Swab count",
          "type": "number",
          "required": true,
          "note": "Total swabs in field"
        },
        {
          "key": "instrument_count",
          "label": "Instrument count",
          "type": "number",
          "required": true,
          "note": "Total instruments accounted for"
        },
        {
          "key": "needle_count",
          "label": "Needle count",
          "type": "number",
          "required": true,
          "note": "Needles and sharps"
        },
        {
          "key": "count_correct",
          "label": "Count correct",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No - surgery must not close if No"
          ],
          "note": "Yes | No - surgery must not close if No"
        },
        {
          "key": "discrepancy_action",
          "label": "Discrepancy action",
          "type": "textarea",
          "required": false,
          "note": "Action taken if count incorrect"
        },
        {
          "key": "scrub_nurse",
          "label": "Scrub nurse",
          "type": "text",
          "required": true,
          "note": "Auto-filled"
        },
        {
          "key": "circulating_nurse",
          "label": "Circulating nurse",
          "type": "select",
          "required": true,
          "note": "Second nurse verifying the count"
        }
      ]
    },
    {
      "id": "operative_note",
      "title": "Operative Note Form",
      "purpose": "Capture and save operative note form data.",
      "fields": [
        {
          "key": "procedure_performed",
          "label": "Procedure performed",
          "type": "text",
          "required": true,
          "note": "Exact procedure(s) as performed"
        },
        {
          "key": "incision_type",
          "label": "Incision type",
          "type": "text",
          "required": true,
          "note": "Type and location of incision"
        },
        {
          "key": "intraoperative_findings",
          "label": "Intraoperative findings",
          "type": "textarea",
          "required": true,
          "note": "What was found on exploration"
        },
        {
          "key": "technique",
          "label": "Technique",
          "type": "textarea",
          "required": true,
          "note": "Step-by-step surgical technique"
        },
        {
          "key": "specimens_sent",
          "label": "Specimens sent",
          "type": "text",
          "required": false,
          "note": "Specimen type, site, destination laboratory"
        },
        {
          "key": "implants_used",
          "label": "Implants used",
          "type": "text",
          "required": false,
          "note": "Device name, serial number, lot number"
        },
        {
          "key": "drains_placed",
          "label": "Drains placed",
          "type": "text",
          "required": false,
          "note": "Type, site, and size of drain"
        },
        {
          "key": "closure_method",
          "label": "Closure method",
          "type": "text",
          "required": true,
          "note": "Wound closure layers and suture materials"
        },
        {
          "key": "complications",
          "label": "Complications",
          "type": "text",
          "required": false,
          "note": "Any intraoperative complications"
        },
        {
          "key": "post_op_instructions",
          "label": "Post-op instructions",
          "type": "textarea",
          "required": true,
          "note": "Instructions for nursing team - analgesia, monitoring, diet"
        }
      ]
    }
  ],
  "12": [
    {
      "id": "donor_registration",
      "title": "Donor Registration Form",
      "purpose": "Capture and save donor registration form data.",
      "fields": [
        {
          "key": "first_name",
          "label": "First name",
          "type": "text",
          "required": true,
          "note": "Donor first name"
        },
        {
          "key": "last_name",
          "label": "Last name",
          "type": "text",
          "required": true,
          "note": "Donor surname"
        },
        {
          "key": "date_of_birth",
          "label": "Date of birth",
          "type": "date",
          "required": true,
          "note": "Must be 16-65 years to donate"
        },
        {
          "key": "gender",
          "label": "Gender",
          "type": "select",
          "required": true,
          "options": [
            "Male",
            "Female"
          ],
          "note": "Male | Female"
        },
        {
          "key": "national_id",
          "label": "National ID",
          "type": "text",
          "required": true,
          "note": "National ID number"
        },
        {
          "key": "phone",
          "label": "Phone",
          "type": "tel",
          "required": true,
          "note": "Contact phone for donation recall"
        },
        {
          "key": "donor_type",
          "label": "Donor type",
          "type": "select",
          "required": true,
          "options": [
            "Voluntary",
            "Replacement",
            "Directed",
            "Autologous"
          ],
          "note": "Voluntary | Replacement | Directed | Autologous"
        },
        {
          "key": "previous_donations",
          "label": "Previous donations",
          "type": "number",
          "required": false,
          "note": "Number of previous donations at any facility"
        },
        {
          "key": "known_medical_conditions",
          "label": "Known medical conditions",
          "type": "textarea",
          "required": false,
          "note": "Any conditions that may affect eligibility"
        }
      ]
    },
    {
      "id": "pre_donation_screening",
      "title": "Pre-Donation Screening Form",
      "purpose": "Capture and save pre-donation screening form data.",
      "fields": [
        {
          "key": "donor",
          "label": "Donor",
          "type": "text",
          "required": true,
          "note": "Auto-filled from donor registration"
        },
        {
          "key": "haemoglobin_g_dl",
          "label": "Haemoglobin (g/dL)",
          "type": "number",
          "required": true,
          "note": "Must be 12.5 g/dL to donate"
        },
        {
          "key": "blood_pressure",
          "label": "Blood pressure",
          "type": "text",
          "required": true,
          "note": "Must be within normal limits"
        },
        {
          "key": "weight_kg",
          "label": "Weight (kg)",
          "type": "number",
          "required": true,
          "note": "Must be 50 kg to donate"
        },
        {
          "key": "temperature_c",
          "label": "Temperature (\xB0C)",
          "type": "number",
          "required": true,
          "note": "Must be normal"
        },
        {
          "key": "medication_history",
          "label": "Medication history",
          "type": "textarea",
          "required": true,
          "note": "Any medications taken in last 7-14 days"
        },
        {
          "key": "recent_illness",
          "label": "Recent illness",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No - any illness in last 2 weeks"
          ],
          "note": "Yes | No - any illness in last 2 weeks"
        },
        {
          "key": "travel_history",
          "label": "Travel history",
          "type": "text",
          "required": false,
          "note": "Travel to malaria-endemic areas"
        },
        {
          "key": "risk_behaviour_screening",
          "label": "Risk behaviour screening",
          "type": "text",
          "required": true,
          "note": "Confidential lifestyle questions per KNBTS protocol"
        },
        {
          "key": "eligible_to_donate",
          "label": "Eligible to donate",
          "type": "text",
          "required": true,
          "note": "System determines eligibility - donor told outcome"
        }
      ]
    },
    {
      "id": "blood_unit_collection",
      "title": "Blood Unit Collection Form",
      "purpose": "Capture and save blood unit collection form data.",
      "fields": [
        {
          "key": "donor",
          "label": "Donor",
          "type": "text",
          "required": true,
          "note": "Auto-filled"
        },
        {
          "key": "bag_number",
          "label": "Bag number",
          "type": "text",
          "required": true,
          "note": "Blood bag barcode"
        },
        {
          "key": "volume_collected_ml",
          "label": "Volume collected (mL)",
          "type": "number",
          "required": true,
          "note": "Typically 450 mL"
        },
        {
          "key": "collection_time",
          "label": "Collection time",
          "type": "datetime-local",
          "required": true,
          "note": "Start and end time of collection"
        },
        {
          "key": "phlebotomist",
          "label": "Phlebotomist",
          "type": "text",
          "required": true,
          "note": "Auto-filled - logged in technician"
        },
        {
          "key": "adverse_reaction_during_donation",
          "label": "Adverse reaction during donation",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "reaction_details",
          "label": "Reaction details",
          "type": "text",
          "required": false,
          "note": "Description if adverse reaction occurred"
        }
      ]
    },
    {
      "id": "blood_request",
      "title": "Blood Request Form",
      "purpose": "Capture and save blood request form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from encounter"
        },
        {
          "key": "product_type",
          "label": "Product type",
          "type": "select",
          "required": true,
          "options": [
            "Packed RBC",
            "FFP",
            "Platelets",
            "Whole blood",
            "Cryoprecipitate"
          ],
          "note": "Packed RBC | FFP | Platelets | Whole blood | Cryoprecipitate"
        },
        {
          "key": "units_requested",
          "label": "Units requested",
          "type": "number",
          "required": true,
          "note": "Number of units needed"
        },
        {
          "key": "indication",
          "label": "Indication",
          "type": "textarea",
          "required": true,
          "note": "Clinical reason for transfusion"
        },
        {
          "key": "pre_transfusion_hb",
          "label": "Pre-transfusion Hb",
          "type": "number",
          "required": true,
          "note": "Current haemoglobin level"
        },
        {
          "key": "urgency",
          "label": "Urgency",
          "type": "select",
          "required": true,
          "options": [
            "Elective",
            "Urgent",
            "Emergency",
            "Massive transfusion protocol"
          ],
          "note": "Elective | Urgent | Emergency | Massive transfusion protocol"
        },
        {
          "key": "required_by",
          "label": "Required by",
          "type": "datetime-local",
          "required": true,
          "note": "When blood products are needed"
        },
        {
          "key": "consent_for_transfusion",
          "label": "Consent for transfusion",
          "type": "checkbox",
          "required": true,
          "note": "Confirm consent obtained"
        }
      ]
    },
    {
      "id": "crossmatch",
      "title": "Crossmatch Form",
      "purpose": "Capture and save crossmatch form data.",
      "fields": [
        {
          "key": "patient_blood_group",
          "label": "Patient blood group",
          "type": "text",
          "required": true,
          "note": "From patient records"
        },
        {
          "key": "blood_unit_number",
          "label": "Blood unit number",
          "type": "text",
          "required": true,
          "note": "Scan unit barcode"
        },
        {
          "key": "unit_blood_group",
          "label": "Unit blood group",
          "type": "text",
          "required": true,
          "note": "Auto-filled from unit record"
        },
        {
          "key": "technique_used",
          "label": "Technique used",
          "type": "select",
          "required": true,
          "options": [
            "Immediate spin",
            "Indirect Coombs",
            "Electronic",
            "Emergency"
          ],
          "note": "Immediate spin | Indirect Coombs | Electronic | Emergency"
        },
        {
          "key": "major_crossmatch_result",
          "label": "Major crossmatch result",
          "type": "select",
          "required": true,
          "options": [
            "Compatible",
            "Incompatible",
            "Pending"
          ],
          "note": "Compatible | Incompatible | Pending"
        },
        {
          "key": "antibody_screen",
          "label": "Antibody screen",
          "type": "select",
          "required": true,
          "options": [
            "Negative",
            "Positive"
          ],
          "note": "Negative | Positive"
        },
        {
          "key": "overall_result",
          "label": "Overall result",
          "type": "select",
          "required": true,
          "options": [
            "Compatible",
            "Incompatible",
            "Further testing required"
          ],
          "note": "Compatible | Incompatible | Further testing required"
        }
      ]
    },
    {
      "id": "transfusion_reaction_report",
      "title": "Transfusion Reaction Report",
      "purpose": "Capture and save transfusion reaction report data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from admission"
        },
        {
          "key": "blood_unit_transfused",
          "label": "Blood unit transfused",
          "type": "text",
          "required": true,
          "note": "Auto-filled from transfusion record"
        },
        {
          "key": "reaction_type",
          "label": "Reaction type",
          "type": "select",
          "required": true,
          "options": [
            "Febrile",
            "Allergic",
            "Haemolytic",
            "TACO",
            "TRALI",
            "Septic",
            "Anaphylaxis"
          ],
          "note": "Febrile | Allergic | Haemolytic | TACO | TRALI | Septic | Anaphylaxis"
        },
        {
          "key": "reaction_onset_time",
          "label": "Reaction onset time",
          "type": "datetime-local",
          "required": true,
          "note": "When symptoms started"
        },
        {
          "key": "symptoms",
          "label": "Symptoms",
          "type": "checkbox",
          "required": true,
          "note": "Fever | Rigors | Rash | Dyspnoea | Hypotension | Back pain | Haemoglobinuria"
        },
        {
          "key": "vital_signs_at_reaction",
          "label": "Vital signs at reaction",
          "type": "text",
          "required": true,
          "note": "BP, HR, Temp, SpO2"
        },
        {
          "key": "transfusion_stopped",
          "label": "Transfusion stopped",
          "type": "checkbox",
          "required": true,
          "note": "Confirm transfusion was stopped"
        },
        {
          "key": "treatment_given",
          "label": "Treatment given",
          "type": "text",
          "required": true,
          "note": "Emergency management steps"
        },
        {
          "key": "outcome",
          "label": "Outcome",
          "type": "select",
          "required": true,
          "options": [
            "Resolved",
            "Ongoing",
            "Death"
          ],
          "note": "Resolved | Ongoing | Death"
        }
      ]
    }
  ],
  "13": [
    {
      "id": "invoice_review_and_finalise",
      "title": "Invoice Review & Finalise Form",
      "purpose": "Capture and save invoice review & finalise form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from encounter"
        },
        {
          "key": "invoice_number",
          "label": "Invoice number",
          "type": "text",
          "required": true,
          "note": "System-generated invoice number"
        },
        {
          "key": "billing_period",
          "label": "Billing period",
          "type": "text",
          "required": true,
          "note": "Dates of service covered"
        },
        {
          "key": "line_items",
          "label": "Line items",
          "type": "text",
          "required": true,
          "note": "Auto-populated from all clinical events - doctor to verify"
        },
        {
          "key": "manual_charge_addition",
          "label": "Manual charge addition",
          "type": "text",
          "required": false,
          "note": "Add missed charge from charge master"
        },
        {
          "key": "discount_type",
          "label": "Discount type",
          "type": "select",
          "required": false,
          "options": [
            "Staff",
            "Charity",
            "Management",
            "SHA top-up",
            "Other"
          ],
          "note": "Staff | Charity | Management | SHA top-up | Other"
        },
        {
          "key": "discount_amount",
          "label": "Discount amount",
          "type": "number",
          "required": false,
          "note": "Discount in KES - requires approval above threshold"
        },
        {
          "key": "discount_authorised_by",
          "label": "Discount authorised by",
          "type": "select",
          "required": false,
          "note": "Manager who approved the discount"
        },
        {
          "key": "insurance_scheme",
          "label": "Insurance scheme",
          "type": "text",
          "required": false,
          "note": "Active scheme for this visit - auto-filled"
        },
        {
          "key": "insurance_coverage_amount",
          "label": "Insurance coverage amount",
          "type": "number",
          "required": false,
          "note": "Amount covered by insurance"
        },
        {
          "key": "patient_liability",
          "label": "Patient liability",
          "type": "text",
          "required": true,
          "note": "Total minus insurance coverage"
        }
      ]
    },
    {
      "id": "payment_receipt",
      "title": "Payment Receipt Form",
      "purpose": "Capture and save payment receipt form data.",
      "fields": [
        {
          "key": "invoice",
          "label": "Invoice",
          "type": "text",
          "required": true,
          "note": "Invoice being paid"
        },
        {
          "key": "amount_received",
          "label": "Amount received",
          "type": "number",
          "required": true,
          "note": "Amount of this payment"
        },
        {
          "key": "payment_method",
          "label": "Payment method",
          "type": "select",
          "required": true,
          "options": [
            "Cash",
            "MPESA",
            "Card",
            "Bank transfer",
            "Cheque",
            "Insurance",
            "Waiver"
          ],
          "note": "Cash | MPESA | Card | Bank transfer | Cheque | Insurance | Waiver"
        },
        {
          "key": "mpesa_reference",
          "label": "MPESA reference",
          "type": "text",
          "required": false,
          "note": "M-Pesa transaction confirmation code"
        },
        {
          "key": "card_last_4_digits",
          "label": "Card last 4 digits",
          "type": "text",
          "required": false,
          "note": "Last 4 digits of card used"
        },
        {
          "key": "bank_reference",
          "label": "Bank reference",
          "type": "text",
          "required": false,
          "note": "Bank transfer reference number"
        },
        {
          "key": "print_receipt",
          "label": "Print receipt",
          "type": "checkbox",
          "required": true,
          "note": "Auto-generates receipt on confirmation"
        }
      ]
    },
    {
      "id": "charge_master_entry",
      "title": "Charge Master Entry Form",
      "purpose": "Capture and save charge master entry form data.",
      "fields": [
        {
          "key": "charge_code",
          "label": "Charge code",
          "type": "text",
          "required": true,
          "note": "Internal charge code e.g. CONSULT-OPD-GP"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "text",
          "required": true,
          "note": "Description shown on patient invoice"
        },
        {
          "key": "category",
          "label": "Category",
          "type": "select",
          "required": true,
          "options": [
            "Consultation",
            "Procedure",
            "Lab",
            "Radiology",
            "Drug",
            "Accommodation",
            "Theatre",
            "Blood",
            "Ambulance"
          ],
          "note": "Consultation | Procedure | Lab | Radiology | Drug | Accommodation | Theatre | Blood | Ambulance"
        },
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Department that provides this service"
        },
        {
          "key": "unit_price_kes",
          "label": "Unit price (KES)",
          "type": "number",
          "required": true,
          "note": "Standard price"
        },
        {
          "key": "sha_code",
          "label": "SHA code",
          "type": "text",
          "required": false,
          "note": "SHA benefit code for claim submission"
        },
        {
          "key": "sha_rate_kes",
          "label": "SHA rate (KES)",
          "type": "number",
          "required": false,
          "note": "SHA reimbursement rate"
        },
        {
          "key": "is_taxable",
          "label": "Is taxable",
          "type": "checkbox",
          "required": true,
          "note": "Tick if VAT applies"
        },
        {
          "key": "tax_rate",
          "label": "Tax rate (%)",
          "type": "number",
          "required": false,
          "note": "VAT percentage if taxable"
        },
        {
          "key": "effective_from",
          "label": "Effective from",
          "type": "date",
          "required": true,
          "note": "Date price becomes active"
        }
      ]
    },
    {
      "id": "bill_adjustment",
      "title": "Bill Adjustment Form",
      "purpose": "Capture and save bill adjustment form data.",
      "fields": [
        {
          "key": "invoice",
          "label": "Invoice",
          "type": "text",
          "required": true,
          "note": "Invoice being adjusted"
        },
        {
          "key": "adjustment_type",
          "label": "Adjustment type",
          "type": "select",
          "required": true,
          "options": [
            "Discount",
            "Write-off",
            "Correction",
            "Reversal"
          ],
          "note": "Discount | Write-off | Correction | Reversal"
        },
        {
          "key": "amount_adjusted",
          "label": "Amount adjusted",
          "type": "number",
          "required": true,
          "note": "Amount being adjusted"
        },
        {
          "key": "reason",
          "label": "Reason",
          "type": "textarea",
          "required": true,
          "note": "Detailed reason for adjustment"
        },
        {
          "key": "authorised_by",
          "label": "Authorised by",
          "type": "select",
          "required": true,
          "note": "Manager approving the adjustment"
        }
      ]
    }
  ],
  "14": [
    {
      "id": "insurance_scheme_setup",
      "title": "Insurance Scheme Setup Form",
      "purpose": "Capture and save insurance scheme setup form data.",
      "fields": [
        {
          "key": "scheme_name",
          "label": "Scheme name",
          "type": "text",
          "required": true,
          "note": "Full insurance scheme name"
        },
        {
          "key": "scheme_type",
          "label": "Scheme type",
          "type": "select",
          "required": true,
          "options": [
            "SHA",
            "SHA",
            "Private",
            "Corporate",
            "Government",
            "NGO"
          ],
          "note": "SHA | SHA | Private | Corporate | Government | NGO"
        },
        {
          "key": "insurer_contact",
          "label": "Insurer contact",
          "type": "text",
          "required": false,
          "note": "Claims desk contact name"
        },
        {
          "key": "claims_phone",
          "label": "Claims phone",
          "type": "tel",
          "required": false,
          "note": "Claims desk phone number"
        },
        {
          "key": "claims_email",
          "label": "Claims email",
          "type": "email",
          "required": false,
          "note": "Claims submission email"
        },
        {
          "key": "claims_api_url",
          "label": "Claims API URL",
          "type": "text",
          "required": false,
          "note": "Electronic claims API endpoint"
        },
        {
          "key": "pre_auth_required",
          "label": "Pre-auth required",
          "type": "checkbox",
          "required": true,
          "note": "Tick if pre-authorisation is needed"
        },
        {
          "key": "pre_auth_threshold_kes",
          "label": "Pre-auth threshold (KES)",
          "type": "number",
          "required": false,
          "note": "Cost above which pre-auth is required"
        },
        {
          "key": "claims_format",
          "label": "Claims format",
          "type": "select",
          "required": false,
          "options": [
            "EDI",
            "HL7",
            "FHIR",
            "Proprietary"
          ],
          "note": "EDI | HL7 | FHIR | Proprietary"
        }
      ]
    },
    {
      "id": "pre_authorisation_request",
      "title": "Pre-Authorisation Request Form",
      "purpose": "Capture and save pre-authorisation request form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from registration"
        },
        {
          "key": "insurance_scheme",
          "label": "Insurance scheme",
          "type": "text",
          "required": true,
          "note": "Patient's active insurance"
        },
        {
          "key": "admission_diagnosis",
          "label": "Admission diagnosis",
          "type": "text",
          "required": true,
          "note": "ICD-10 coded diagnosis"
        },
        {
          "key": "admission_type",
          "label": "Admission type",
          "type": "select",
          "required": true,
          "options": [
            "Elective",
            "Emergency"
          ],
          "note": "Elective | Emergency"
        },
        {
          "key": "requested_services",
          "label": "Requested services",
          "type": "textarea",
          "required": true,
          "note": "List of services requiring pre-auth"
        },
        {
          "key": "estimated_cost_kes",
          "label": "Estimated cost (KES)",
          "type": "number",
          "required": true,
          "note": "Estimated total cost of admission"
        },
        {
          "key": "expected_admission_date",
          "label": "Expected admission date",
          "type": "date",
          "required": true,
          "note": "Planned date of admission"
        },
        {
          "key": "clinical_justification",
          "label": "Clinical justification",
          "type": "textarea",
          "required": true,
          "note": "Medical necessity statement for the insurer"
        },
        {
          "key": "attending_doctor",
          "label": "Attending doctor",
          "type": "text",
          "required": true,
          "note": "Requesting clinician"
        }
      ]
    },
    {
      "id": "claim_submission",
      "title": "Claim Submission Form",
      "purpose": "Capture and save claim submission form data.",
      "fields": [
        {
          "key": "invoice",
          "label": "Invoice",
          "type": "text",
          "required": true,
          "note": "Invoice being claimed"
        },
        {
          "key": "insurance_scheme",
          "label": "Insurance scheme",
          "type": "text",
          "required": true,
          "note": "Target insurer"
        },
        {
          "key": "pre_auth_reference",
          "label": "Pre-auth reference",
          "type": "text",
          "required": false,
          "note": "Pre-authorisation number if applicable"
        },
        {
          "key": "diagnosis_codes",
          "label": "Diagnosis codes",
          "type": "text",
          "required": true,
          "note": "ICD-10 codes from encounter"
        },
        {
          "key": "procedure_codes",
          "label": "Procedure codes",
          "type": "text",
          "required": true,
          "note": "Procedure codes from billing"
        },
        {
          "key": "claim_amount_kes",
          "label": "Claim amount (KES)",
          "type": "text",
          "required": true,
          "note": "Total amount being claimed"
        },
        {
          "key": "supporting_documents",
          "label": "Supporting documents",
          "type": "file",
          "required": false,
          "note": "Discharge summary, lab results, imaging reports"
        }
      ]
    },
    {
      "id": "denial_response",
      "title": "Denial Response Form",
      "purpose": "Capture and save denial response form data.",
      "fields": [
        {
          "key": "denied_claim",
          "label": "Denied claim",
          "type": "text",
          "required": true,
          "note": "Reference to original claim"
        },
        {
          "key": "denial_code",
          "label": "Denial code",
          "type": "text",
          "required": true,
          "note": "Insurer's denial code"
        },
        {
          "key": "denial_reason",
          "label": "Denial reason",
          "type": "text",
          "required": true,
          "note": "Insurer's denial reason"
        },
        {
          "key": "appeal_decision",
          "label": "Appeal decision",
          "type": "select",
          "required": true,
          "options": [
            "Will appeal",
            "No appeal"
          ],
          "note": "Will appeal | No appeal"
        },
        {
          "key": "appeal_grounds",
          "label": "Appeal grounds",
          "type": "textarea",
          "required": true,
          "note": "Clinical and administrative basis for appeal"
        },
        {
          "key": "supporting_documents",
          "label": "Supporting documents",
          "type": "file",
          "required": false,
          "note": "Additional documentation to support appeal"
        }
      ]
    }
  ],
  "15": [
    {
      "id": "stock_item_registration",
      "title": "Stock Item Registration Form",
      "purpose": "Capture and save stock item registration form data.",
      "fields": [
        {
          "key": "item_code",
          "label": "Item code",
          "type": "text",
          "required": true,
          "note": "Internal stock code"
        },
        {
          "key": "item_name",
          "label": "Item name",
          "type": "text",
          "required": true,
          "note": "Full item name"
        },
        {
          "key": "category",
          "label": "Category",
          "type": "select",
          "required": true,
          "options": [
            "Drug",
            "Consumable",
            "Equipment",
            "Linen",
            "Food",
            "Stationery"
          ],
          "note": "Drug | Consumable | Equipment | Linen | Food | Stationery"
        },
        {
          "key": "unit_of_measure",
          "label": "Unit of measure",
          "type": "select",
          "required": true,
          "options": [
            "Tablet",
            "Box",
            "Vial",
            "Piece",
            "Kg",
            "Litre"
          ],
          "note": "Tablet | Box | Vial | Piece | Kg | Litre"
        },
        {
          "key": "reorder_level",
          "label": "Reorder level",
          "type": "number",
          "required": true,
          "note": "Minimum quantity before reorder triggered"
        },
        {
          "key": "reorder_quantity",
          "label": "Reorder quantity",
          "type": "number",
          "required": true,
          "note": "Standard quantity to order"
        },
        {
          "key": "unit_cost_kes",
          "label": "Unit cost (KES)",
          "type": "number",
          "required": true,
          "note": "Cost to hospital per unit"
        },
        {
          "key": "selling_price_kes",
          "label": "Selling price (KES)",
          "type": "number",
          "required": false,
          "note": "Patient charge if applicable"
        },
        {
          "key": "storage_location",
          "label": "Storage location",
          "type": "text",
          "required": false,
          "note": "Store, shelf, or refrigerator location"
        },
        {
          "key": "is_controlled",
          "label": "Is controlled",
          "type": "checkbox",
          "required": true,
          "note": "Tick for narcotics and restricted items"
        }
      ]
    },
    {
      "id": "purchase_requisition",
      "title": "Purchase Requisition Form",
      "purpose": "Capture and save purchase requisition form data.",
      "fields": [
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Department requesting items"
        },
        {
          "key": "urgency",
          "label": "Urgency",
          "type": "select",
          "required": true,
          "options": [
            "Routine",
            "Urgent",
            "Critical"
          ],
          "note": "Routine | Urgent | Critical"
        },
        {
          "key": "required_by_date",
          "label": "Required by date",
          "type": "date",
          "required": false,
          "note": "When items are needed"
        },
        {
          "key": "items_requested",
          "label": "Items requested",
          "type": "text",
          "required": true,
          "note": "Item, quantity, and justification per line"
        },
        {
          "key": "justification",
          "label": "Justification",
          "type": "textarea",
          "required": true,
          "note": "Reason for the requisition"
        }
      ]
    },
    {
      "id": "purchase_order",
      "title": "Purchase Order Form",
      "purpose": "Capture and save purchase order form data.",
      "fields": [
        {
          "key": "supplier",
          "label": "Supplier",
          "type": "select",
          "required": true,
          "note": "Selected supplier from directory"
        },
        {
          "key": "items",
          "label": "Items",
          "type": "text",
          "required": true,
          "note": "Item, quantity, unit price per line"
        },
        {
          "key": "expected_delivery_date",
          "label": "Expected delivery date",
          "type": "date",
          "required": true,
          "note": "Agreed delivery date"
        },
        {
          "key": "delivery_instructions",
          "label": "Delivery instructions",
          "type": "text",
          "required": false,
          "note": "Special delivery or packing instructions"
        },
        {
          "key": "total_value_kes",
          "label": "Total value (KES)",
          "type": "text",
          "required": true,
          "note": "Sum of all line items"
        }
      ]
    },
    {
      "id": "goods_received_note_grn",
      "title": "Goods Received Note (GRN)",
      "purpose": "Capture and save goods received note (grn) data.",
      "fields": [
        {
          "key": "purchase_order",
          "label": "Purchase order",
          "type": "select",
          "required": true,
          "note": "PO being received against"
        },
        {
          "key": "supplier_delivery_note_number",
          "label": "Supplier delivery note number",
          "type": "text",
          "required": false,
          "note": "Supplier's delivery note reference"
        },
        {
          "key": "delivery_date",
          "label": "Delivery date",
          "type": "date",
          "required": true,
          "note": "Date goods physically received"
        },
        {
          "key": "items_received",
          "label": "Items received",
          "type": "text",
          "required": true,
          "note": "Item, ordered qty, received qty, batch, expiry, condition"
        },
        {
          "key": "items_rejected",
          "label": "Items rejected",
          "type": "text",
          "required": false,
          "note": "Items rejected - reason per item"
        },
        {
          "key": "received_by",
          "label": "Received by",
          "type": "text",
          "required": true,
          "note": "Store keeper - auto-filled from login"
        }
      ]
    },
    {
      "id": "stock_count",
      "title": "Stock Count Form",
      "purpose": "Capture and save stock count form data.",
      "fields": [
        {
          "key": "count_type",
          "label": "Count type",
          "type": "select",
          "required": true,
          "options": [
            "Full",
            "Cycle count",
            "Spot check"
          ],
          "note": "Full | Cycle count | Spot check"
        },
        {
          "key": "location",
          "label": "Location",
          "type": "select",
          "required": true,
          "note": "Store or area being counted"
        },
        {
          "key": "item",
          "label": "Item",
          "type": "select",
          "required": true,
          "note": "Item being counted"
        },
        {
          "key": "batch_number",
          "label": "Batch number",
          "type": "text",
          "required": false,
          "note": "Specific batch being counted"
        },
        {
          "key": "system_quantity",
          "label": "System quantity",
          "type": "text",
          "required": true,
          "note": "Auto-filled from inventory"
        },
        {
          "key": "physical_quantity",
          "label": "Physical quantity",
          "type": "number",
          "required": true,
          "note": "Actually counted quantity"
        },
        {
          "key": "variance_reason",
          "label": "Variance reason",
          "type": "text",
          "required": false,
          "note": "Explanation if variance exists"
        }
      ]
    }
  ],
  "16": [
    {
      "id": "employee_registration",
      "title": "Employee Registration Form",
      "purpose": "Capture and save employee registration form data.",
      "fields": [
        {
          "key": "first_name",
          "label": "First name",
          "type": "text",
          "required": true,
          "note": "Employee first name"
        },
        {
          "key": "last_name",
          "label": "Last name",
          "type": "text",
          "required": true,
          "note": "Employee surname"
        },
        {
          "key": "date_of_birth",
          "label": "Date of birth",
          "type": "date",
          "required": true,
          "note": "Date of birth"
        },
        {
          "key": "gender",
          "label": "Gender",
          "type": "select",
          "required": true,
          "options": [
            "Male",
            "Female",
            "Other"
          ],
          "note": "Male | Female | Other"
        },
        {
          "key": "national_id",
          "label": "National ID",
          "type": "text",
          "required": true,
          "note": "National ID number"
        },
        {
          "key": "kra_pin",
          "label": "KRA PIN",
          "type": "text",
          "required": true,
          "note": "For payroll PAYE processing"
        },
        {
          "key": "nssf_number",
          "label": "NSSF number",
          "type": "text",
          "required": true,
          "note": "NSSF membership number"
        },
        {
          "key": "sha_number",
          "label": "SHA number",
          "type": "text",
          "required": true,
          "note": "SHA membership number"
        },
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Department where employee works"
        },
        {
          "key": "job_title",
          "label": "Job title",
          "type": "text",
          "required": true,
          "note": "Position title"
        },
        {
          "key": "cadre",
          "label": "Cadre",
          "type": "select",
          "required": false,
          "options": [
            "Kenya health cadre - Physician",
            "Nurse",
            "Pharmacist",
            "etc."
          ],
          "note": "Kenya health cadre - Physician | Nurse | Pharmacist | etc."
        },
        {
          "key": "professional_registration_number",
          "label": "Professional registration number",
          "type": "text",
          "required": false,
          "note": "Board registration e.g. KMPDB, NCK, PPB"
        },
        {
          "key": "reg_expiry_date",
          "label": "Reg expiry date",
          "type": "date",
          "required": false,
          "note": "Registration expiry - system sends renewal alerts"
        },
        {
          "key": "hire_date",
          "label": "Hire date",
          "type": "date",
          "required": true,
          "note": "Employment start date"
        },
        {
          "key": "contract_type",
          "label": "Contract type",
          "type": "select",
          "required": true,
          "options": [
            "Permanent",
            "Contract",
            "Locum",
            "Intern",
            "Volunteer"
          ],
          "note": "Permanent | Contract | Locum | Intern | Volunteer"
        },
        {
          "key": "basic_salary_kes",
          "label": "Basic salary (KES)",
          "type": "number",
          "required": true,
          "note": "Monthly basic salary"
        },
        {
          "key": "bank_name",
          "label": "Bank name",
          "type": "select",
          "required": true,
          "note": "Bank for salary payment"
        },
        {
          "key": "bank_account_number",
          "label": "Bank account number",
          "type": "text",
          "required": true,
          "note": "Salary account number - encrypted"
        },
        {
          "key": "staff_photo",
          "label": "Staff photo",
          "type": "text",
          "required": false,
          "note": "Employee photo"
        }
      ]
    },
    {
      "id": "leave_application",
      "title": "Leave Application Form",
      "purpose": "Capture and save leave application form data.",
      "fields": [
        {
          "key": "employee",
          "label": "Employee",
          "type": "text",
          "required": true,
          "note": "Auto-filled from login"
        },
        {
          "key": "leave_type",
          "label": "Leave type",
          "type": "select",
          "required": true,
          "options": [
            "Annual",
            "Sick",
            "Maternity",
            "Paternity",
            "Compassionate",
            "Study",
            "Unpaid"
          ],
          "note": "Annual | Sick | Maternity | Paternity | Compassionate | Study | Unpaid"
        },
        {
          "key": "start_date",
          "label": "Start date",
          "type": "date",
          "required": true,
          "note": "Leave start date"
        },
        {
          "key": "end_date",
          "label": "End date",
          "type": "date",
          "required": true,
          "note": "Leave end date"
        },
        {
          "key": "number_of_days",
          "label": "Number of days",
          "type": "text",
          "required": true,
          "note": "Calculated excluding weekends and public holidays"
        },
        {
          "key": "reason",
          "label": "Reason",
          "type": "textarea",
          "required": false,
          "note": "Reason for leave request"
        },
        {
          "key": "attach_supporting_document",
          "label": "Attach supporting document",
          "type": "file",
          "required": false,
          "note": "Medical certificate if sick leave"
        }
      ]
    },
    {
      "id": "payroll_processing",
      "title": "Payroll Processing Form",
      "purpose": "Capture and save payroll processing form data.",
      "fields": [
        {
          "key": "payroll_month",
          "label": "Payroll month",
          "type": "text",
          "required": true,
          "note": "Month being processed"
        },
        {
          "key": "basic_salary",
          "label": "Basic salary",
          "type": "text",
          "required": true,
          "note": "From employment contract"
        },
        {
          "key": "allowances",
          "label": "Allowances",
          "type": "text",
          "required": false,
          "note": "House, transport, call, hardship - per contract"
        },
        {
          "key": "gross_pay",
          "label": "Gross pay",
          "type": "text",
          "required": true,
          "note": "Basic + all allowances"
        },
        {
          "key": "paye_tax",
          "label": "PAYE tax",
          "type": "text",
          "required": true,
          "note": "Auto-calculated per KRA tax bands"
        },
        {
          "key": "nssf_deduction",
          "label": "NSSF deduction",
          "type": "text",
          "required": true,
          "note": "Statutory NSSF contribution"
        },
        {
          "key": "sha_deduction",
          "label": "SHA deduction",
          "type": "text",
          "required": true,
          "note": "Statutory SHA/SHA contribution"
        },
        {
          "key": "other_deductions",
          "label": "Other deductions",
          "type": "text",
          "required": false,
          "note": "Salary advance, loan repayment, fines"
        },
        {
          "key": "net_pay",
          "label": "Net pay",
          "type": "text",
          "required": true,
          "note": "Gross minus all deductions"
        }
      ]
    },
    {
      "id": "performance_review",
      "title": "Performance Review Form",
      "purpose": "Capture and save performance review form data.",
      "fields": [
        {
          "key": "employee",
          "label": "Employee",
          "type": "select",
          "required": true,
          "note": "Employee being reviewed"
        },
        {
          "key": "review_period",
          "label": "Review period",
          "type": "select",
          "required": true,
          "options": [
            "H1",
            "H2",
            "Annual - half-year or annual"
          ],
          "note": "H1 | H2 | Annual - half-year or annual"
        },
        {
          "key": "kpi_scores",
          "label": "KPI scores",
          "type": "text",
          "required": true,
          "note": "Per KPI: name, target, achieved, score"
        },
        {
          "key": "overall_rating",
          "label": "Overall rating",
          "type": "select",
          "required": true,
          "options": [
            "Outstanding",
            "Exceeds expectations",
            "Meets",
            "Below",
            "Unsatisfactory"
          ],
          "note": "Outstanding | Exceeds expectations | Meets | Below | Unsatisfactory"
        },
        {
          "key": "strengths",
          "label": "Strengths",
          "type": "textarea",
          "required": true,
          "note": "Key achievements and strengths"
        },
        {
          "key": "areas_for_improvement",
          "label": "Areas for improvement",
          "type": "textarea",
          "required": true,
          "note": "Development areas identified"
        },
        {
          "key": "development_plan",
          "label": "Development plan",
          "type": "textarea",
          "required": true,
          "note": "Agreed training and development actions"
        },
        {
          "key": "employee_comments",
          "label": "Employee comments",
          "type": "textarea",
          "required": false,
          "note": "Employee response to the review"
        }
      ]
    },
    {
      "id": "disciplinary",
      "title": "Disciplinary Form",
      "purpose": "Capture and save disciplinary form data.",
      "fields": [
        {
          "key": "employee",
          "label": "Employee",
          "type": "select",
          "required": true,
          "note": "Subject of disciplinary action"
        },
        {
          "key": "incident_date",
          "label": "Incident date",
          "type": "date",
          "required": true,
          "note": "Date misconduct occurred"
        },
        {
          "key": "category",
          "label": "Category",
          "type": "select",
          "required": true,
          "options": [
            "Misconduct",
            "Gross misconduct",
            "Absenteeism",
            "Negligence",
            "Substance abuse"
          ],
          "note": "Misconduct | Gross misconduct | Absenteeism | Negligence | Substance abuse"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea",
          "required": true,
          "note": "Detailed account of the misconduct"
        },
        {
          "key": "witnesses",
          "label": "Witnesses",
          "type": "text",
          "required": false,
          "note": "Names of witnesses to the incident"
        },
        {
          "key": "hearing_date",
          "label": "Hearing date",
          "type": "date",
          "required": false,
          "note": "Date of disciplinary hearing"
        },
        {
          "key": "hearing_outcome",
          "label": "Hearing outcome",
          "type": "textarea",
          "required": false,
          "note": "Findings and decision"
        },
        {
          "key": "sanction",
          "label": "Sanction",
          "type": "select",
          "required": false,
          "options": [
            "Verbal warning",
            "Written warning",
            "Final warning",
            "Suspension",
            "Dismissal"
          ],
          "note": "Verbal warning | Written warning | Final warning | Suspension | Dismissal"
        }
      ]
    }
  ],
  "17": [
    {
      "id": "doctor_profile",
      "title": "Doctor Profile Form",
      "purpose": "Capture and save doctor profile form data.",
      "fields": [
        {
          "key": "staff_member",
          "label": "Staff member",
          "type": "text",
          "required": true,
          "note": "Linked from HR staff record"
        },
        {
          "key": "specialisation",
          "label": "Specialisation",
          "type": "select",
          "required": true,
          "note": "Primary and secondary specialties"
        },
        {
          "key": "kmpdb_licence_number",
          "label": "KMPDB licence number",
          "type": "text",
          "required": true,
          "note": "Kenya Medical Practitioners Board registration"
        },
        {
          "key": "licence_expiry_date",
          "label": "Licence expiry date",
          "type": "date",
          "required": true,
          "note": "Sends alert 90 and 30 days before expiry"
        },
        {
          "key": "sub_specialties",
          "label": "Sub-specialties",
          "type": "text",
          "required": false,
          "note": "Additional sub-specialty qualifications"
        },
        {
          "key": "consultation_types",
          "label": "Consultation types",
          "type": "checkbox",
          "required": true,
          "note": "OPD | Inpatient | Emergency | Telemedicine | Procedure"
        },
        {
          "key": "department_assignment",
          "label": "Department assignment",
          "type": "select",
          "required": true,
          "note": "Primary department"
        },
        {
          "key": "on_call_eligible",
          "label": "On-call eligible",
          "type": "checkbox",
          "required": true,
          "note": "Tick if doctor does on-call duties"
        }
      ]
    },
    {
      "id": "on_call_schedule",
      "title": "On-Call Schedule Form",
      "purpose": "Capture and save on-call schedule form data.",
      "fields": [
        {
          "key": "doctor",
          "label": "Doctor",
          "type": "select",
          "required": true,
          "note": "Doctor being scheduled"
        },
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Specialty on-call"
        },
        {
          "key": "call_date",
          "label": "Call date",
          "type": "date",
          "required": true,
          "note": "Date of on-call duty"
        },
        {
          "key": "call_type",
          "label": "Call type",
          "type": "select",
          "required": true,
          "options": [
            "Primary",
            "Backup",
            "Consultant"
          ],
          "note": "Primary | Backup | Consultant"
        },
        {
          "key": "start_time",
          "label": "Start time",
          "type": "time",
          "required": true,
          "note": "On-call start time"
        },
        {
          "key": "end_time",
          "label": "End time",
          "type": "time",
          "required": true,
          "note": "On-call end time"
        },
        {
          "key": "contact_phone",
          "label": "Contact phone",
          "type": "tel",
          "required": true,
          "note": "Phone number to call during this period"
        }
      ]
    }
  ],
  "18": [
    {
      "id": "asset_registration",
      "title": "Asset Registration Form",
      "purpose": "Capture and save asset registration form data.",
      "fields": [
        {
          "key": "asset_name",
          "label": "Asset name",
          "type": "text",
          "required": true,
          "note": "Equipment or furniture name"
        },
        {
          "key": "asset_category",
          "label": "Asset category",
          "type": "select",
          "required": true,
          "options": [
            "Biomedical",
            "Furniture",
            "IT",
            "Vehicle",
            "Linen",
            "Other"
          ],
          "note": "Biomedical | Furniture | IT | Vehicle | Linen | Other"
        },
        {
          "key": "manufacturer",
          "label": "Manufacturer",
          "type": "text",
          "required": false,
          "note": "Manufacturer name"
        },
        {
          "key": "model",
          "label": "Model",
          "type": "text",
          "required": false,
          "note": "Model number or name"
        },
        {
          "key": "serial_number",
          "label": "Serial number",
          "type": "text",
          "required": false,
          "note": "Manufacturer serial number"
        },
        {
          "key": "year_purchased",
          "label": "Year purchased",
          "type": "number",
          "required": true,
          "note": "Year of purchase"
        },
        {
          "key": "purchase_cost_kes",
          "label": "Purchase cost (KES)",
          "type": "number",
          "required": true,
          "note": "Purchase price"
        },
        {
          "key": "department_location",
          "label": "Department location",
          "type": "select",
          "required": true,
          "note": "Department where asset is located"
        },
        {
          "key": "room",
          "label": "Room",
          "type": "text",
          "required": false,
          "note": "Specific room or bay"
        },
        {
          "key": "warranty_expiry",
          "label": "Warranty expiry",
          "type": "date",
          "required": false,
          "note": "Warranty expiry date"
        },
        {
          "key": "service_interval_months",
          "label": "Service interval (months)",
          "type": "number",
          "required": true,
          "note": "Frequency of preventive maintenance"
        }
      ]
    },
    {
      "id": "maintenance_request",
      "title": "Maintenance Request Form",
      "purpose": "Capture and save maintenance request form data.",
      "fields": [
        {
          "key": "asset",
          "label": "Asset",
          "type": "select",
          "required": false,
          "note": "Asset needing maintenance - or describe if not in system"
        },
        {
          "key": "issue_description",
          "label": "Issue description",
          "type": "textarea",
          "required": true,
          "note": "Detailed description of the problem"
        },
        {
          "key": "priority",
          "label": "Priority",
          "type": "select",
          "required": true,
          "options": [
            "Low",
            "Medium",
            "High",
            "Critical"
          ],
          "note": "Low | Medium | High | Critical"
        },
        {
          "key": "requested_by",
          "label": "Requested by",
          "type": "text",
          "required": true,
          "note": "Auto-filled - logged in staff member"
        },
        {
          "key": "department",
          "label": "Department",
          "type": "text",
          "required": true,
          "note": "Auto-filled from user profile"
        }
      ]
    },
    {
      "id": "maintenance_record",
      "title": "Maintenance Record Form",
      "purpose": "Capture and save maintenance record form data.",
      "fields": [
        {
          "key": "asset",
          "label": "Asset",
          "type": "text",
          "required": true,
          "note": "Asset serviced"
        },
        {
          "key": "maintenance_type",
          "label": "Maintenance type",
          "type": "select",
          "required": true,
          "options": [
            "Preventive",
            "Corrective",
            "Calibration",
            "Inspection"
          ],
          "note": "Preventive | Corrective | Calibration | Inspection"
        },
        {
          "key": "work_performed",
          "label": "Work performed",
          "type": "textarea",
          "required": true,
          "note": "Detailed description of work done"
        },
        {
          "key": "parts_replaced",
          "label": "Parts replaced",
          "type": "text",
          "required": false,
          "note": "Parts or consumables replaced with cost"
        },
        {
          "key": "service_provider",
          "label": "Service provider",
          "type": "text",
          "required": true,
          "note": "Internal team or external company"
        },
        {
          "key": "downtime_hours",
          "label": "Downtime (hours)",
          "type": "number",
          "required": false,
          "note": "How long asset was out of service"
        },
        {
          "key": "cost_kes",
          "label": "Cost (KES)",
          "type": "number",
          "required": false,
          "note": "Total maintenance cost"
        },
        {
          "key": "next_service_date",
          "label": "Next service date",
          "type": "date",
          "required": true,
          "note": "Next scheduled maintenance"
        }
      ]
    }
  ],
  "19": [
    {
      "id": "custom_report_builder",
      "title": "Custom Report Builder Form",
      "purpose": "Capture and save custom report builder form data.",
      "fields": [
        {
          "key": "report_name",
          "label": "Report name",
          "type": "text",
          "required": true,
          "note": "Name for this report template"
        },
        {
          "key": "report_category",
          "label": "Report category",
          "type": "select",
          "required": true,
          "options": [
            "Clinical",
            "Financial",
            "HR",
            "Quality",
            "MOH Statutory",
            "Management"
          ],
          "note": "Clinical | Financial | HR | Quality | MOH Statutory | Management"
        },
        {
          "key": "data_source_modules",
          "label": "Data source modules",
          "type": "select",
          "required": true,
          "note": "Select modules to pull data from"
        },
        {
          "key": "fields_to_include",
          "label": "Fields to include",
          "type": "text",
          "required": true,
          "note": "Select specific fields from chosen modules"
        },
        {
          "key": "filter_criteria",
          "label": "Filter criteria",
          "type": "text",
          "required": false,
          "note": "Date range, department, doctor, diagnosis code etc."
        },
        {
          "key": "grouping",
          "label": "Grouping",
          "type": "select",
          "required": false,
          "options": [
            "Group results by: Department",
            "Doctor",
            "Date",
            "Diagnosis"
          ],
          "note": "Group results by: Department | Doctor | Date | Diagnosis"
        },
        {
          "key": "aggregations",
          "label": "Aggregations",
          "type": "checkbox",
          "required": false,
          "note": "Count | Sum | Average | Min | Max"
        },
        {
          "key": "output_format",
          "label": "Output format",
          "type": "select",
          "required": true,
          "options": [
            "PDF",
            "Excel",
            "CSV",
            "Chart"
          ],
          "note": "PDF | Excel | CSV | Chart"
        },
        {
          "key": "schedule",
          "label": "Schedule",
          "type": "select",
          "required": false,
          "options": [
            "One-time",
            "Daily",
            "Weekly",
            "Monthly"
          ],
          "note": "One-time | Daily | Weekly | Monthly"
        }
      ]
    },
    {
      "id": "report_run_parameters",
      "title": "Report Run Parameters Form",
      "purpose": "Capture and save report run parameters form data.",
      "fields": [
        {
          "key": "report_template",
          "label": "Report template",
          "type": "text",
          "required": true,
          "note": "Selected report"
        },
        {
          "key": "date_from",
          "label": "Date from",
          "type": "date",
          "required": true,
          "note": "Start date for report data"
        },
        {
          "key": "date_to",
          "label": "Date to",
          "type": "date",
          "required": true,
          "note": "End date for report data"
        },
        {
          "key": "department_filter",
          "label": "Department filter",
          "type": "select",
          "required": false,
          "note": "Filter to specific department - blank for all"
        },
        {
          "key": "doctor_filter",
          "label": "Doctor filter",
          "type": "select",
          "required": false,
          "note": "Filter to specific doctor - blank for all"
        },
        {
          "key": "output_format",
          "label": "Output format",
          "type": "select",
          "required": true,
          "options": [
            "PDF",
            "Excel",
            "CSV"
          ],
          "note": "PDF | Excel | CSV"
        }
      ]
    }
  ],
  "20": [
    {
      "id": "user_account_creation",
      "title": "User Account Creation Form",
      "purpose": "Capture and save user account creation form data.",
      "fields": [
        {
          "key": "staff_member",
          "label": "Staff member",
          "type": "select",
          "required": true,
          "note": "Link to HR staff record"
        },
        {
          "key": "username",
          "label": "Username",
          "type": "text",
          "required": true,
          "note": "Unique login username - auto-suggested from name"
        },
        {
          "key": "email",
          "label": "Email",
          "type": "email",
          "required": true,
          "note": "Work email for notifications and MFA"
        },
        {
          "key": "primary_role",
          "label": "Primary role",
          "type": "select",
          "required": true,
          "note": "Select from defined roles"
        },
        {
          "key": "additional_roles",
          "label": "Additional roles",
          "type": "select",
          "required": false,
          "note": "Supplementary module-level permissions"
        },
        {
          "key": "mfa_required",
          "label": "MFA required",
          "type": "checkbox",
          "required": true,
          "note": "Tick to enforce MFA - mandatory for clinical roles"
        },
        {
          "key": "shift_start",
          "label": "Shift start",
          "type": "time",
          "required": false,
          "note": "For time-based access control"
        },
        {
          "key": "shift_end",
          "label": "Shift end",
          "type": "time",
          "required": false,
          "note": "System denies login outside shift hours"
        }
      ]
    },
    {
      "id": "role_configuration",
      "title": "Role Configuration Form",
      "purpose": "Capture and save role configuration form data.",
      "fields": [
        {
          "key": "role_name",
          "label": "Role name",
          "type": "text",
          "required": true,
          "note": "Role identifier e.g. PHARMACIST, BILLING_OFFICER"
        },
        {
          "key": "display_name",
          "label": "Display name",
          "type": "text",
          "required": true,
          "note": "Human-readable label"
        },
        {
          "key": "is_clinical",
          "label": "Is clinical",
          "type": "checkbox",
          "required": true,
          "note": "Tick if role accesses clinical data"
        },
        {
          "key": "module_permissions",
          "label": "Module permissions",
          "type": "select",
          "required": true,
          "options": [
            "Per module: Read",
            "Create",
            "Update",
            "Delete",
            "Approve",
            "Export"
          ],
          "note": "Per module: Read | Create | Update | Delete | Approve | Export"
        }
      ]
    },
    {
      "id": "break_glass_access",
      "title": "Break-Glass Access Form",
      "purpose": "Capture and save break-glass access form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Patient whose records need emergency access"
        },
        {
          "key": "reason",
          "label": "Reason",
          "type": "select",
          "required": true,
          "options": [
            "Emergency treatment",
            "Life-threatening situation",
            "Legal requirement"
          ],
          "note": "Emergency treatment | Life-threatening situation | Legal requirement"
        },
        {
          "key": "justification",
          "label": "Justification",
          "type": "textarea",
          "required": true,
          "note": "Detailed clinical justification - mandatory"
        },
        {
          "key": "supervisor_notification",
          "label": "Supervisor notification",
          "type": "checkbox",
          "required": true,
          "note": "Tick to automatically notify supervisor of break-glass access"
        }
      ]
    }
  ],
  "21": [
    {
      "id": "telemedicine_session_booking",
      "title": "Telemedicine Session Booking Form",
      "purpose": "Capture and save telemedicine session booking form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Patient MRN or search by name"
        },
        {
          "key": "doctor",
          "label": "Doctor",
          "type": "select",
          "required": true,
          "note": "Doctor for the telemedicine session"
        },
        {
          "key": "session_type",
          "label": "Session type",
          "type": "select",
          "required": true,
          "options": [
            "New consultation",
            "Follow-up",
            "Specialist referral"
          ],
          "note": "New consultation | Follow-up | Specialist referral"
        },
        {
          "key": "date_and_time",
          "label": "Date and time",
          "type": "datetime-local",
          "required": true,
          "note": "From available telemedicine slots"
        },
        {
          "key": "chief_complaint",
          "label": "Chief complaint",
          "type": "text",
          "required": true,
          "note": "Reason for virtual consultation"
        },
        {
          "key": "patient_device",
          "label": "Patient device",
          "type": "select",
          "required": false,
          "options": [
            "Web",
            "iOS",
            "Android - for technical support"
          ],
          "note": "Web | iOS | Android - for technical support"
        },
        {
          "key": "consent_for_telemedicine",
          "label": "Consent for telemedicine",
          "type": "checkbox",
          "required": true,
          "note": "Patient consents to virtual consultation and recording policy"
        }
      ]
    },
    {
      "id": "telemedicine_consultation",
      "title": "Telemedicine Consultation Form",
      "purpose": "Capture and save telemedicine consultation form data.",
      "fields": [
        {
          "key": "technical_check",
          "label": "Technical check",
          "type": "checkbox",
          "required": true,
          "note": "Audio OK | Video OK | Patient identity confirmed"
        },
        {
          "key": "session_notes",
          "label": "Session notes",
          "type": "textarea",
          "required": true,
          "note": "Consultation notes - same fields as OPD consultation"
        },
        {
          "key": "diagnosis",
          "label": "Diagnosis",
          "type": "text",
          "required": true,
          "note": "ICD-10 coded diagnosis"
        },
        {
          "key": "management_plan",
          "label": "Management plan",
          "type": "textarea",
          "required": true,
          "note": "Treatment plan including virtual prescriptions"
        },
        {
          "key": "prescription_issued",
          "label": "Prescription issued",
          "type": "checkbox",
          "required": false,
          "note": "Tick to open digital prescription form"
        },
        {
          "key": "investigations_ordered",
          "label": "Investigations ordered",
          "type": "checkbox",
          "required": false,
          "note": "Tests to be done at nearest facility"
        },
        {
          "key": "follow_up",
          "label": "Follow-up",
          "type": "select",
          "required": true,
          "options": [
            "Telemedicine",
            "Physical visit",
            "No follow-up needed"
          ],
          "note": "Telemedicine | Physical visit | No follow-up needed"
        },
        {
          "key": "referral_to_physical",
          "label": "Referral to physical",
          "type": "checkbox",
          "required": false,
          "note": "Tick if physical attendance is needed"
        }
      ]
    }
  ],
  "22": [
    {
      "id": "audit_query",
      "title": "Audit Query Form",
      "purpose": "Capture and save audit query form data.",
      "fields": [
        {
          "key": "date_range",
          "label": "Date range",
          "type": "date",
          "required": true,
          "note": "Period to search audit trail"
        },
        {
          "key": "user",
          "label": "User",
          "type": "select",
          "required": false,
          "note": "Filter by specific user"
        },
        {
          "key": "module",
          "label": "Module",
          "type": "select",
          "required": false,
          "note": "Filter by module"
        },
        {
          "key": "action_type",
          "label": "Action type",
          "type": "select",
          "required": false,
          "options": [
            "Insert",
            "Update",
            "Delete",
            "Login",
            "Export"
          ],
          "note": "Insert | Update | Delete | Login | Export"
        },
        {
          "key": "record_id",
          "label": "Record ID",
          "type": "text",
          "required": false,
          "note": "Specific record to trace all changes"
        },
        {
          "key": "patient_mrn",
          "label": "Patient MRN",
          "type": "text",
          "required": false,
          "note": "All actions on this patient's records"
        }
      ]
    },
    {
      "id": "chain_integrity_verification",
      "title": "Chain Integrity Verification Form",
      "purpose": "Capture and save chain integrity verification form data.",
      "fields": [
        {
          "key": "from_entry_id",
          "label": "From entry ID",
          "type": "number",
          "required": true,
          "note": "Start of chain to verify"
        },
        {
          "key": "to_entry_id",
          "label": "To entry ID",
          "type": "number",
          "required": true,
          "note": "End of chain to verify"
        },
        {
          "key": "verification_result",
          "label": "Verification result",
          "type": "select",
          "required": true,
          "options": [
            "Pass - chain intact",
            "Fail - tampering detected"
          ],
          "note": "Pass - chain intact | Fail - tampering detected"
        }
      ]
    }
  ],
  "24": [
    {
      "id": "portal_account_registration",
      "title": "Portal Account Registration Form",
      "purpose": "Capture and save portal account registration form data.",
      "fields": [
        {
          "key": "mrn",
          "label": "MRN",
          "type": "text",
          "required": true,
          "note": "Medical record number from facility registration"
        },
        {
          "key": "date_of_birth",
          "label": "Date of birth",
          "type": "date",
          "required": true,
          "note": "Verified against hospital records"
        },
        {
          "key": "phone_number",
          "label": "Phone number",
          "type": "tel",
          "required": true,
          "note": "Registered phone for OTP verification"
        },
        {
          "key": "email_address",
          "label": "Email address",
          "type": "email",
          "required": true,
          "note": "Login email"
        },
        {
          "key": "create_password",
          "label": "Create password",
          "type": "text",
          "required": true,
          "note": "Minimum 8 characters with complexity requirements"
        },
        {
          "key": "confirm_password",
          "label": "Confirm password",
          "type": "text",
          "required": true,
          "note": "Must match password field"
        },
        {
          "key": "notification_preferences",
          "label": "Notification preferences",
          "type": "checkbox",
          "required": false,
          "note": "SMS | Email | WhatsApp - what to receive"
        }
      ]
    },
    {
      "id": "appointment_booking_portal",
      "title": "Appointment Booking (Portal)",
      "purpose": "Capture and save appointment booking (portal) data.",
      "fields": [
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Clinic or specialty"
        },
        {
          "key": "appointment_type",
          "label": "Appointment type",
          "type": "select",
          "required": true,
          "options": [
            "New",
            "Follow-up",
            "Telemedicine"
          ],
          "note": "New | Follow-up | Telemedicine"
        },
        {
          "key": "preferred_date",
          "label": "Preferred date",
          "type": "date",
          "required": true,
          "note": "Select from available calendar"
        },
        {
          "key": "available_slot",
          "label": "Available slot",
          "type": "select",
          "required": true,
          "note": "Choose from doctor's available times"
        },
        {
          "key": "chief_complaint",
          "label": "Chief complaint",
          "type": "text",
          "required": true,
          "note": "Reason for appointment"
        },
        {
          "key": "insurance_to_use",
          "label": "Insurance to use",
          "type": "select",
          "required": false,
          "note": "Active insurance scheme for this visit"
        }
      ]
    },
    {
      "id": "patient_feedback_form_portal",
      "title": "Patient Feedback Form (Portal)",
      "purpose": "Capture and save patient feedback form (portal) data.",
      "fields": [
        {
          "key": "visit_date",
          "label": "Visit date",
          "type": "date",
          "required": true,
          "note": "Date of the visit being rated"
        },
        {
          "key": "overall_satisfaction",
          "label": "Overall satisfaction",
          "type": "text",
          "required": true,
          "note": "1-5 star rating"
        },
        {
          "key": "staff_attitude",
          "label": "Staff attitude",
          "type": "text",
          "required": false,
          "note": "1-5 rating"
        },
        {
          "key": "cleanliness",
          "label": "Cleanliness",
          "type": "text",
          "required": false,
          "note": "1-5 rating"
        },
        {
          "key": "wait_time",
          "label": "Wait time",
          "type": "text",
          "required": false,
          "note": "1-5 rating"
        },
        {
          "key": "would_recommend",
          "label": "Would recommend",
          "type": "text",
          "required": true,
          "note": "Net Promoter Score 0-10"
        },
        {
          "key": "comments",
          "label": "Comments",
          "type": "textarea",
          "required": false,
          "note": "Free-text feedback"
        }
      ]
    }
  ],
  "25": [
    {
      "id": "emergency_triage",
      "title": "Emergency Triage Form",
      "purpose": "Capture and save emergency triage form data.",
      "fields": [
        {
          "key": "patient_name",
          "label": "Patient name",
          "type": "text",
          "required": true,
          "note": "Full name - MRN auto-searched or created"
        },
        {
          "key": "arrival_mode",
          "label": "Arrival mode",
          "type": "select",
          "required": true,
          "options": [
            "Walk-in",
            "Ambulance",
            "Police",
            "Referred",
            "Air"
          ],
          "note": "Walk-in | Ambulance | Police | Referred | Air"
        },
        {
          "key": "triage_category",
          "label": "Triage category",
          "type": "select",
          "required": true,
          "options": [
            "P1 Immediate",
            "P2 Urgent",
            "P3 Semi-urgent",
            "P4 Non-urgent",
            "P5 Dead"
          ],
          "note": "P1 Immediate | P2 Urgent | P3 Semi-urgent | P4 Non-urgent | P5 Dead"
        },
        {
          "key": "triage_system",
          "label": "Triage system",
          "type": "select",
          "required": true,
          "options": [
            "MTS",
            "SATS",
            "ESI",
            "START"
          ],
          "note": "MTS | SATS | ESI | START"
        },
        {
          "key": "chief_complaint",
          "label": "Chief complaint",
          "type": "text",
          "required": true,
          "note": "Primary emergency complaint"
        },
        {
          "key": "mechanism_of_injury",
          "label": "Mechanism of injury",
          "type": "text",
          "required": false,
          "note": "For trauma: how injury occurred"
        },
        {
          "key": "airway",
          "label": "Airway",
          "type": "select",
          "required": true,
          "options": [
            "Patent",
            "Compromised",
            "Obstructed"
          ],
          "note": "Patent | Compromised | Obstructed"
        },
        {
          "key": "breathing",
          "label": "Breathing",
          "type": "select",
          "required": true,
          "options": [
            "Adequate",
            "Inadequate",
            "Absent"
          ],
          "note": "Adequate | Inadequate | Absent"
        },
        {
          "key": "circulation",
          "label": "Circulation",
          "type": "select",
          "required": true,
          "options": [
            "Normal",
            "Compromised",
            "Absent"
          ],
          "note": "Normal | Compromised | Absent"
        },
        {
          "key": "disability_avpu",
          "label": "Disability (AVPU)",
          "type": "select",
          "required": true,
          "options": [
            "Alert",
            "Voice",
            "Pain",
            "Unresponsive"
          ],
          "note": "Alert | Voice | Pain | Unresponsive"
        },
        {
          "key": "temperature_c",
          "label": "Temperature (\xB0C)",
          "type": "number",
          "required": true,
          "note": "Body temperature"
        },
        {
          "key": "pulse_bpm",
          "label": "Pulse (bpm)",
          "type": "number",
          "required": true,
          "note": "Heart rate"
        },
        {
          "key": "blood_pressure",
          "label": "Blood pressure",
          "type": "text",
          "required": true,
          "note": "Systolic/Diastolic"
        },
        {
          "key": "respiratory_rate",
          "label": "Respiratory rate",
          "type": "number",
          "required": true,
          "note": "Breaths per minute"
        },
        {
          "key": "spo2",
          "label": "SpO2 (%)",
          "type": "number",
          "required": true,
          "note": "Oxygen saturation"
        },
        {
          "key": "gcs_total",
          "label": "GCS total",
          "type": "number",
          "required": true,
          "note": "Glasgow Coma Scale 3-15"
        },
        {
          "key": "pain_score",
          "label": "Pain score",
          "type": "text",
          "required": true,
          "note": "0-10 scale"
        },
        {
          "key": "blood_glucose",
          "label": "Blood glucose",
          "type": "number",
          "required": false,
          "note": "Bedside glucose mmol/L"
        },
        {
          "key": "pregnancy_status",
          "label": "Pregnancy status",
          "type": "select",
          "required": false,
          "note": "If applicable - female of reproductive age"
        },
        {
          "key": "allergies",
          "label": "Allergies",
          "type": "checkbox",
          "required": true,
          "note": "Confirm allergy status checked"
        },
        {
          "key": "resuscitation_bay_needed",
          "label": "Resuscitation bay needed",
          "type": "checkbox",
          "required": false,
          "note": "Tick to activate resuscitation bay"
        },
        {
          "key": "pre_arrival_notification",
          "label": "Pre-arrival notification",
          "type": "checkbox",
          "required": false,
          "note": "Tick if ambulance pre-notified"
        }
      ]
    },
    {
      "id": "emergency_encounter",
      "title": "Emergency Encounter Form",
      "purpose": "Capture and save emergency encounter form data.",
      "fields": [
        {
          "key": "clinical_assessment",
          "label": "Clinical assessment",
          "type": "textarea",
          "required": true,
          "note": "Full clinical assessment by emergency doctor"
        },
        {
          "key": "working_diagnosis",
          "label": "Working diagnosis",
          "type": "text",
          "required": true,
          "note": "Emergency diagnosis - ICD-10 coded"
        },
        {
          "key": "investigations_ordered",
          "label": "Investigations ordered",
          "type": "checkbox",
          "required": false,
          "note": "Labs, imaging, ECG, blood cultures"
        },
        {
          "key": "resuscitation_actions",
          "label": "Resuscitation actions",
          "type": "textarea",
          "required": false,
          "note": "Detailed resuscitation steps performed"
        },
        {
          "key": "treatments_given",
          "label": "Treatments given",
          "type": "text",
          "required": false,
          "note": "Drugs and interventions in emergency department"
        },
        {
          "key": "disposition",
          "label": "Disposition",
          "type": "select",
          "required": true,
          "options": [
            "Admitted",
            "ICU",
            "Theatre",
            "Discharged",
            "Transferred",
            "Deceased"
          ],
          "note": "Admitted | ICU | Theatre | Discharged | Transferred | Deceased"
        },
        {
          "key": "disposition_time",
          "label": "Disposition time",
          "type": "datetime-local",
          "required": true,
          "note": "Time disposition decision was made"
        },
        {
          "key": "trauma_team_activated",
          "label": "Trauma team activated",
          "type": "checkbox",
          "required": false,
          "note": "Tick if trauma team was paged"
        }
      ]
    },
    {
      "id": "trauma_documentation",
      "title": "Trauma Documentation Form",
      "purpose": "Capture and save trauma documentation form data.",
      "fields": [
        {
          "key": "time_of_injury",
          "label": "Time of injury",
          "type": "datetime-local",
          "required": true,
          "note": "When injury occurred"
        },
        {
          "key": "injury_mechanism",
          "label": "Injury mechanism",
          "type": "select",
          "required": true,
          "options": [
            "MVA",
            "Fall",
            "Assault",
            "Gunshot",
            "Stab",
            "Burns",
            "Drowning",
            "Other"
          ],
          "note": "MVA | Fall | Assault | Gunshot | Stab | Burns | Drowning | Other"
        },
        {
          "key": "body_regions_injured",
          "label": "Body regions injured",
          "type": "checkbox",
          "required": true,
          "note": "Head | Neck | Chest | Abdomen | Pelvis | Spine | Upper limb | Lower limb"
        },
        {
          "key": "injury_severity_score",
          "label": "Injury severity score",
          "type": "number",
          "required": false,
          "note": "ISS - calculated from AIS scores per region"
        },
        {
          "key": "police_case_number",
          "label": "Police case number",
          "type": "text",
          "required": false,
          "note": "P3 form or OB number if police case"
        },
        {
          "key": "tetanus_status",
          "label": "Tetanus status",
          "type": "select",
          "required": false,
          "options": [
            "Up to date",
            "Not up to date",
            "Unknown"
          ],
          "note": "Up to date | Not up to date | Unknown"
        },
        {
          "key": "tetanus_given",
          "label": "Tetanus given",
          "type": "checkbox",
          "required": false,
          "note": "Tick if tetanus prophylaxis administered"
        }
      ]
    }
  ],
  "28": [
    {
      "id": "token_issuance",
      "title": "Token Issuance Form",
      "purpose": "Capture and save token issuance form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Patient MRN or name - auto-filled from registration"
        },
        {
          "key": "service_type",
          "label": "Service type",
          "type": "select",
          "required": true,
          "options": [
            "OPD",
            "Lab",
            "Pharmacy",
            "Billing",
            "Radiology",
            "Triage"
          ],
          "note": "OPD | Lab | Pharmacy | Billing | Radiology | Triage"
        },
        {
          "key": "priority_level",
          "label": "Priority level",
          "type": "select",
          "required": true,
          "options": [
            "Normal",
            "Urgent",
            "Emergency - affects queue position"
          ],
          "note": "Normal | Urgent | Emergency - affects queue position"
        },
        {
          "key": "linked_appointment",
          "label": "Linked appointment",
          "type": "select",
          "required": false,
          "note": "Appointment number if pre-booked"
        },
        {
          "key": "counter_assignment",
          "label": "Counter assignment",
          "type": "select",
          "required": false,
          "note": "Specific counter if directed"
        }
      ]
    },
    {
      "id": "counter_configuration",
      "title": "Counter Configuration Form",
      "purpose": "Capture and save counter configuration form data.",
      "fields": [
        {
          "key": "counter_name",
          "label": "Counter name",
          "type": "text",
          "required": true,
          "note": "e.g. OPD Room 3, Lab Counter 1"
        },
        {
          "key": "service_type",
          "label": "Service type",
          "type": "select",
          "required": true,
          "note": "Service this counter handles"
        },
        {
          "key": "assigned_staff",
          "label": "Assigned staff",
          "type": "select",
          "required": true,
          "note": "User currently operating this counter"
        },
        {
          "key": "is_open",
          "label": "Is open",
          "type": "text",
          "required": true,
          "note": "Open or closed status for the day"
        }
      ]
    }
  ],
  "31": [
    {
      "id": "patient_satisfaction_survey",
      "title": "Patient Satisfaction Survey Form",
      "purpose": "Capture and save patient satisfaction survey form data.",
      "fields": [
        {
          "key": "visit_type",
          "label": "Visit type",
          "type": "select",
          "required": true,
          "options": [
            "OPD",
            "Inpatient",
            "Emergency",
            "Telemedicine"
          ],
          "note": "OPD | Inpatient | Emergency | Telemedicine"
        },
        {
          "key": "overall_satisfaction",
          "label": "Overall satisfaction",
          "type": "text",
          "required": true,
          "note": "1 (Very poor) to 5 (Excellent)"
        },
        {
          "key": "staff_attitude",
          "label": "Staff attitude",
          "type": "text",
          "required": false,
          "note": "How staff treated you"
        },
        {
          "key": "cleanliness",
          "label": "Cleanliness",
          "type": "text",
          "required": false,
          "note": "Cleanliness of facility"
        },
        {
          "key": "wait_time",
          "label": "Wait time",
          "type": "text",
          "required": false,
          "note": "How long you waited"
        },
        {
          "key": "explanation_of_condition",
          "label": "Explanation of condition",
          "type": "text",
          "required": false,
          "note": "How well your condition was explained"
        },
        {
          "key": "would_recommend_facility",
          "label": "Would recommend facility",
          "type": "text",
          "required": true,
          "note": "0-10 Net Promoter Score"
        },
        {
          "key": "best_aspect",
          "label": "Best aspect",
          "type": "text",
          "required": false,
          "note": "What you liked most"
        },
        {
          "key": "improvement_suggestion",
          "label": "Improvement suggestion",
          "type": "textarea",
          "required": false,
          "note": "What could be better"
        }
      ]
    },
    {
      "id": "complaint_compliment",
      "title": "Complaint / Compliment Form",
      "purpose": "Capture and save complaint / compliment form data.",
      "fields": [
        {
          "key": "type",
          "label": "Type",
          "type": "select",
          "required": true,
          "options": [
            "Complaint",
            "Compliment",
            "Suggestion"
          ],
          "note": "Complaint | Compliment | Suggestion"
        },
        {
          "key": "department_involved",
          "label": "Department involved",
          "type": "select",
          "required": true,
          "note": "Department the feedback is about"
        },
        {
          "key": "date_of_incident",
          "label": "Date of incident",
          "type": "date",
          "required": false,
          "note": "When the incident occurred if complaint"
        },
        {
          "key": "staff_involved",
          "label": "Staff involved",
          "type": "text",
          "required": false,
          "note": "Name of staff if known - anonymous to them"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea",
          "required": true,
          "note": "Detailed description of the compliment or complaint"
        },
        {
          "key": "preferred_resolution",
          "label": "Preferred resolution",
          "type": "text",
          "required": false,
          "note": "What outcome patient would like if complaint"
        },
        {
          "key": "contact_for_follow_up",
          "label": "Contact for follow-up",
          "type": "select",
          "required": false,
          "options": [
            "Yes - contact me",
            "No - anonymous"
          ],
          "note": "Yes - contact me | No - anonymous"
        }
      ]
    }
  ],
  "34": [
    {
      "id": "integration_configuration",
      "title": "Integration Configuration Form",
      "purpose": "Capture and save integration configuration form data.",
      "fields": [
        {
          "key": "integration_name",
          "label": "Integration name",
          "type": "select",
          "required": true,
          "options": [
            "SHA",
            "KHIS",
            "MPESA",
            "KEMSA",
            "Lab analyser",
            "PACS"
          ],
          "note": "SHA | KHIS | MPESA | KEMSA | Lab analyser | PACS"
        },
        {
          "key": "base_url",
          "label": "Base URL",
          "type": "text",
          "required": true,
          "note": "API base endpoint"
        },
        {
          "key": "authentication_type",
          "label": "Authentication type",
          "type": "select",
          "required": true,
          "options": [
            "Basic",
            "OAuth2",
            "API key",
            "JWT",
            "Certificate"
          ],
          "note": "Basic | OAuth2 | API key | JWT | Certificate"
        },
        {
          "key": "client_id_username",
          "label": "Client ID / Username",
          "type": "text",
          "required": false,
          "note": "Authentication credential"
        },
        {
          "key": "client_secret_password",
          "label": "Client secret / Password",
          "type": "text",
          "required": false,
          "note": "Stored encrypted - never shown after save"
        },
        {
          "key": "message_format",
          "label": "Message format",
          "type": "select",
          "required": true,
          "options": [
            "JSON",
            "XML",
            "HL7 v2",
            "FHIR R4",
            "EDI"
          ],
          "note": "JSON | XML | HL7 v2 | FHIR R4 | EDI"
        },
        {
          "key": "timeout_seconds",
          "label": "Timeout (seconds)",
          "type": "number",
          "required": true,
          "note": "Request timeout"
        },
        {
          "key": "retry_attempts",
          "label": "Retry attempts",
          "type": "number",
          "required": true,
          "note": "Retries on failure"
        }
      ]
    },
    {
      "id": "integration_test",
      "title": "Integration Test Form",
      "purpose": "Capture and save integration test form data.",
      "fields": [
        {
          "key": "integration",
          "label": "Integration",
          "type": "text",
          "required": true,
          "note": "Integration being tested"
        },
        {
          "key": "test_type",
          "label": "Test type",
          "type": "select",
          "required": true,
          "options": [
            "Connectivity ping",
            "Authentication test",
            "Sample transaction"
          ],
          "note": "Connectivity ping | Authentication test | Sample transaction"
        },
        {
          "key": "test_result",
          "label": "Test result",
          "type": "select",
          "required": true,
          "options": [
            "Success",
            "Failed",
            "Timeout - with response time"
          ],
          "note": "Success | Failed | Timeout - with response time"
        }
      ]
    }
  ],
  "36": [
    {
      "id": "triage_assessment",
      "title": "Triage Assessment Form",
      "purpose": "Capture and save triage assessment form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Patient MRN"
        },
        {
          "key": "triage_level",
          "label": "Triage level",
          "type": "select",
          "required": true,
          "options": [
            "1-Immediate",
            "2-Urgent",
            "3-Semi-urgent",
            "4-Non-urgent"
          ],
          "note": "1-Immediate | 2-Urgent | 3-Semi-urgent | 4-Non-urgent"
        },
        {
          "key": "chief_complaint",
          "label": "Chief complaint",
          "type": "text",
          "required": true,
          "note": "Primary presenting complaint"
        },
        {
          "key": "temperature_c",
          "label": "Temperature (\xB0C)",
          "type": "number",
          "required": true,
          "note": "Axillary or oral temperature"
        },
        {
          "key": "pulse_bpm",
          "label": "Pulse (bpm)",
          "type": "number",
          "required": true,
          "note": "Heart rate in beats per minute"
        },
        {
          "key": "blood_pressure",
          "label": "Blood pressure",
          "type": "text",
          "required": true,
          "note": "Systolic/Diastolic e.g. 120/80"
        },
        {
          "key": "respiratory_rate",
          "label": "Respiratory rate",
          "type": "number",
          "required": true,
          "note": "Breaths per minute"
        },
        {
          "key": "spo2",
          "label": "SpO2 (%)",
          "type": "number",
          "required": true,
          "note": "Oxygen saturation"
        },
        {
          "key": "weight_kg",
          "label": "Weight (kg)",
          "type": "number",
          "required": false,
          "note": "Current body weight"
        },
        {
          "key": "height_cm",
          "label": "Height (cm)",
          "type": "number",
          "required": false,
          "note": "Current height for BMI"
        },
        {
          "key": "pain_score",
          "label": "Pain score",
          "type": "text",
          "required": true,
          "note": "0-10 numeric pain rating scale"
        },
        {
          "key": "blood_glucose_mmol_l",
          "label": "Blood glucose (mmol/L)",
          "type": "number",
          "required": false,
          "note": "Bedside glucose if indicated"
        },
        {
          "key": "pregnancy_status",
          "label": "Pregnancy status",
          "type": "select",
          "required": false,
          "note": "For females of reproductive age"
        },
        {
          "key": "weeks_gestation",
          "label": "Weeks gestation",
          "type": "number",
          "required": false,
          "note": "If pregnant - gestation in weeks"
        },
        {
          "key": "allergies_confirmed",
          "label": "Allergies confirmed",
          "type": "checkbox",
          "required": true,
          "note": "Tick to confirm allergy status checked"
        }
      ]
    },
    {
      "id": "opd_consultation",
      "title": "OPD Consultation Form",
      "purpose": "Capture and save opd consultation form data.",
      "fields": [
        {
          "key": "chief_complaint",
          "label": "Chief complaint",
          "type": "text",
          "required": true,
          "note": "Main reason for visit in patient's words"
        },
        {
          "key": "history_of_presenting_illness",
          "label": "History of presenting illness",
          "type": "textarea",
          "required": true,
          "note": "Detailed narrative - onset, duration, character, severity"
        },
        {
          "key": "past_medical_history",
          "label": "Past medical history",
          "type": "textarea",
          "required": false,
          "note": "Previous diagnoses and hospitalisations"
        },
        {
          "key": "past_surgical_history",
          "label": "Past surgical history",
          "type": "textarea",
          "required": false,
          "note": "Previous operations"
        },
        {
          "key": "family_history",
          "label": "Family history",
          "type": "textarea",
          "required": false,
          "note": "Relevant family medical conditions"
        },
        {
          "key": "social_history",
          "label": "Social history",
          "type": "textarea",
          "required": false,
          "note": "Smoking, alcohol, occupation, living situation"
        },
        {
          "key": "review_of_systems",
          "label": "Review of systems",
          "type": "checkbox",
          "required": false,
          "note": "Systematic inquiry per body system"
        },
        {
          "key": "general_examination",
          "label": "General examination",
          "type": "textarea",
          "required": true,
          "note": "General appearance and overall impression"
        },
        {
          "key": "systemic_examination",
          "label": "Systemic examination",
          "type": "textarea",
          "required": true,
          "note": "Per-system examination findings"
        },
        {
          "key": "working_diagnosis",
          "label": "Working diagnosis",
          "type": "text",
          "required": true,
          "note": "ICD-10 coded diagnosis - searchable"
        },
        {
          "key": "additional_diagnoses",
          "label": "Additional diagnoses",
          "type": "text",
          "required": false,
          "note": "Secondary or differential diagnoses"
        },
        {
          "key": "management_plan",
          "label": "Management plan",
          "type": "textarea",
          "required": true,
          "note": "Treatment decisions and clinical instructions"
        },
        {
          "key": "follow_up_instructions",
          "label": "Follow-up instructions",
          "type": "text",
          "required": false,
          "note": "When and where to return"
        },
        {
          "key": "referral_needed",
          "label": "Referral needed",
          "type": "checkbox",
          "required": false,
          "note": "Tick to open referral form"
        }
      ]
    },
    {
      "id": "opd_referral",
      "title": "OPD Referral Form",
      "purpose": "Capture and save opd referral form data.",
      "fields": [
        {
          "key": "referred_to_department",
          "label": "Referred to department",
          "type": "select",
          "required": true,
          "note": "Internal specialist department"
        },
        {
          "key": "referred_to_doctor",
          "label": "Referred to doctor",
          "type": "select",
          "required": false,
          "note": "Specific doctor if known"
        },
        {
          "key": "reason_for_referral",
          "label": "Reason for referral",
          "type": "textarea",
          "required": true,
          "note": "Clinical justification and specific questions"
        },
        {
          "key": "urgency",
          "label": "Urgency",
          "type": "select",
          "required": true,
          "options": [
            "Routine",
            "Urgent",
            "Emergency"
          ],
          "note": "Routine | Urgent | Emergency"
        },
        {
          "key": "clinical_summary",
          "label": "Clinical summary",
          "type": "textarea",
          "required": true,
          "note": "Relevant history, findings, and treatment to date"
        }
      ]
    }
  ],
  "37": [
    {
      "id": "pregnancy_registration",
      "title": "Pregnancy Registration Form",
      "purpose": "Capture and save pregnancy registration form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from patient registration"
        },
        {
          "key": "last_menstrual_period_lmp",
          "label": "Last menstrual period (LMP)",
          "type": "date",
          "required": true,
          "note": "First day of last normal period"
        },
        {
          "key": "edd_by_lmp",
          "label": "EDD by LMP",
          "type": "text",
          "required": true,
          "note": "Auto-calculated using Naegele's rule"
        },
        {
          "key": "gravida",
          "label": "Gravida",
          "type": "number",
          "required": true,
          "note": "Total number of pregnancies including current"
        },
        {
          "key": "para",
          "label": "Para",
          "type": "number",
          "required": true,
          "note": "Previous deliveries at or after 20 weeks"
        },
        {
          "key": "previous_caesarean_sections",
          "label": "Previous Caesarean sections",
          "type": "number",
          "required": false,
          "note": "Number of previous CS"
        },
        {
          "key": "previous_losses",
          "label": "Previous losses",
          "type": "number",
          "required": false,
          "note": "Miscarriages, stillbirths, ectopic pregnancies"
        },
        {
          "key": "blood_group",
          "label": "Blood group",
          "type": "select",
          "required": false,
          "note": "ABO and Rh - confirm in this pregnancy"
        },
        {
          "key": "high_risk_factors",
          "label": "High risk factors",
          "type": "checkbox",
          "required": false,
          "note": "Hypertension | Diabetes | Multiple pregnancy | Previous CS | Others"
        }
      ]
    },
    {
      "id": "anc_visit",
      "title": "ANC Visit Form",
      "purpose": "Capture and save anc visit form data.",
      "fields": [
        {
          "key": "visit_number",
          "label": "Visit number",
          "type": "text",
          "required": true,
          "note": "Sequential ANC visit count"
        },
        {
          "key": "gestation_weeks",
          "label": "Gestation (weeks)",
          "type": "number",
          "required": true,
          "note": "Gestational age at this visit"
        },
        {
          "key": "weight_kg",
          "label": "Weight (kg)",
          "type": "number",
          "required": true,
          "note": "Maternal weight"
        },
        {
          "key": "blood_pressure",
          "label": "Blood pressure",
          "type": "text",
          "required": true,
          "note": "Systolic/Diastolic"
        },
        {
          "key": "fundal_height_cm",
          "label": "Fundal height (cm)",
          "type": "number",
          "required": true,
          "note": "Symphysis-fundus measurement"
        },
        {
          "key": "fetal_heart_rate_bpm",
          "label": "Fetal heart rate (bpm)",
          "type": "number",
          "required": true,
          "note": "Fetal heart rate"
        },
        {
          "key": "fetal_presentation",
          "label": "Fetal presentation",
          "type": "select",
          "required": true,
          "options": [
            "Cephalic",
            "Breech",
            "Transverse",
            "Oblique"
          ],
          "note": "Cephalic | Breech | Transverse | Oblique"
        },
        {
          "key": "fetal_movements",
          "label": "Fetal movements",
          "type": "select",
          "required": true,
          "options": [
            "Present",
            "Absent",
            "Reduced"
          ],
          "note": "Present | Absent | Reduced"
        },
        {
          "key": "oedema",
          "label": "Oedema",
          "type": "select",
          "required": true,
          "options": [
            "None",
            "Mild",
            "Moderate",
            "Severe"
          ],
          "note": "None | Mild | Moderate | Severe"
        },
        {
          "key": "urine_protein",
          "label": "Urine protein",
          "type": "select",
          "required": true,
          "options": [
            "Nil",
            "Trace",
            "1+",
            "2+",
            "3+"
          ],
          "note": "Nil | Trace | 1+ | 2+ | 3+"
        },
        {
          "key": "haemoglobin_g_dl",
          "label": "Haemoglobin (g/dL)",
          "type": "number",
          "required": true,
          "note": "Haemoglobin level"
        },
        {
          "key": "hiv_status",
          "label": "HIV status",
          "type": "select",
          "required": true,
          "options": [
            "Positive",
            "Negative",
            "Unknown",
            "Declined"
          ],
          "note": "Positive | Negative | Unknown | Declined"
        },
        {
          "key": "malaria_test",
          "label": "Malaria test",
          "type": "select",
          "required": false,
          "options": [
            "Positive",
            "Negative"
          ],
          "note": "Positive | Negative"
        },
        {
          "key": "syphilis_test",
          "label": "Syphilis test",
          "type": "select",
          "required": false,
          "options": [
            "Reactive",
            "Non-reactive"
          ],
          "note": "Reactive | Non-reactive"
        },
        {
          "key": "tetanus_dose_given",
          "label": "Tetanus dose given",
          "type": "select",
          "required": false,
          "note": "TT dose number 1-5"
        },
        {
          "key": "iron_folate_given",
          "label": "Iron-folate given",
          "type": "checkbox",
          "required": false,
          "note": "Tick if iron-folate tablets dispensed"
        },
        {
          "key": "ipt_given",
          "label": "IPT given",
          "type": "checkbox",
          "required": false,
          "note": "Intermittent preventive treatment for malaria"
        },
        {
          "key": "llin_given",
          "label": "LLIN given",
          "type": "checkbox",
          "required": false,
          "note": "Long-lasting insecticide net issued"
        },
        {
          "key": "counselling_topics",
          "label": "Counselling topics",
          "type": "checkbox",
          "required": false,
          "note": "Birth plan | Danger signs | Breastfeeding | FP"
        },
        {
          "key": "next_visit_date",
          "label": "Next visit date",
          "type": "date",
          "required": true,
          "note": "Date of next scheduled ANC"
        }
      ]
    },
    {
      "id": "delivery_birth_record",
      "title": "Delivery / Birth Record Form",
      "purpose": "Capture and save delivery / birth record form data.",
      "fields": [
        {
          "key": "gestation_at_delivery",
          "label": "Gestation at delivery",
          "type": "number",
          "required": true,
          "note": "Weeks at time of delivery"
        },
        {
          "key": "onset_of_labour",
          "label": "Onset of labour",
          "type": "select",
          "required": true,
          "options": [
            "Spontaneous",
            "Induced",
            "Elective CS",
            "Emergency CS"
          ],
          "note": "Spontaneous | Induced | Elective CS | Emergency CS"
        },
        {
          "key": "labour_duration_hours",
          "label": "Labour duration (hours)",
          "type": "number",
          "required": true,
          "note": "Total duration of active labour"
        },
        {
          "key": "delivery_mode",
          "label": "Delivery mode",
          "type": "select",
          "required": true,
          "options": [
            "SVD",
            "Assisted vaginal",
            "CS emergency",
            "CS elective"
          ],
          "note": "SVD | Assisted vaginal | CS emergency | CS elective"
        },
        {
          "key": "cs_indication",
          "label": "CS indication",
          "type": "text",
          "required": false,
          "note": "Mandatory if caesarean section"
        },
        {
          "key": "anaesthesia_type",
          "label": "Anaesthesia type",
          "type": "select",
          "required": false,
          "options": [
            "General",
            "Spinal",
            "Epidural - for operative deliveries"
          ],
          "note": "General | Spinal | Epidural - for operative deliveries"
        },
        {
          "key": "estimated_blood_loss_ml",
          "label": "Estimated blood loss (mL)",
          "type": "number",
          "required": true,
          "note": "Blood loss during delivery"
        },
        {
          "key": "oxytocin_given",
          "label": "Oxytocin given",
          "type": "checkbox",
          "required": true,
          "note": "Active management of third stage"
        },
        {
          "key": "perineal_trauma",
          "label": "Perineal trauma",
          "type": "select",
          "required": true,
          "options": [
            "Intact",
            "Abrasion",
            "Degree 1-4",
            "Episiotomy"
          ],
          "note": "Intact | Abrasion | Degree 1-4 | Episiotomy"
        },
        {
          "key": "placenta_delivery",
          "label": "Placenta delivery",
          "type": "select",
          "required": true,
          "options": [
            "Spontaneous",
            "Manual",
            "Retained"
          ],
          "note": "Spontaneous | Manual | Retained"
        },
        {
          "key": "placenta_complete",
          "label": "Placenta complete",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No - checked on examination"
          ],
          "note": "Yes | No - checked on examination"
        },
        {
          "key": "complications",
          "label": "Complications",
          "type": "textarea",
          "required": false,
          "note": "PPH, cord prolapse, shoulder dystocia, other"
        },
        {
          "key": "delivered_by",
          "label": "Delivered by",
          "type": "text",
          "required": true,
          "note": "Auto-filled - logged in midwife/doctor"
        }
      ]
    },
    {
      "id": "newborn_assessment",
      "title": "Newborn Assessment Form",
      "purpose": "Capture and save newborn assessment form data.",
      "fields": [
        {
          "key": "birth_order",
          "label": "Birth order",
          "type": "number",
          "required": true,
          "note": "1 for singleton, 1 or 2 for twins"
        },
        {
          "key": "sex",
          "label": "Sex",
          "type": "select",
          "required": true,
          "options": [
            "Male",
            "Female",
            "Indeterminate"
          ],
          "note": "Male | Female | Indeterminate"
        },
        {
          "key": "birth_weight_grams",
          "label": "Birth weight (grams)",
          "type": "number",
          "required": true,
          "note": "Weight immediately after delivery"
        },
        {
          "key": "birth_length_cm",
          "label": "Birth length (cm)",
          "type": "number",
          "required": false,
          "note": "Crown-heel length"
        },
        {
          "key": "head_circumference_cm",
          "label": "Head circumference (cm)",
          "type": "number",
          "required": false,
          "note": "Occipitofrontal circumference"
        },
        {
          "key": "apgar_at_1_minute",
          "label": "APGAR at 1 minute",
          "type": "number",
          "required": true,
          "note": "APGAR score 0-10"
        },
        {
          "key": "apgar_at_5_minutes",
          "label": "APGAR at 5 minutes",
          "type": "number",
          "required": true,
          "note": "APGAR score 0-10"
        },
        {
          "key": "apgar_at_10_minutes",
          "label": "APGAR at 10 minutes",
          "type": "number",
          "required": false,
          "note": "If 6 at 5 minutes"
        },
        {
          "key": "resuscitation_needed",
          "label": "Resuscitation needed",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "resuscitation_type",
          "label": "Resuscitation type",
          "type": "select",
          "required": false,
          "options": [
            "Stimulation",
            "Bag-mask",
            "Intubation",
            "CPR"
          ],
          "note": "Stimulation | Bag-mask | Intubation | CPR"
        },
        {
          "key": "birth_outcome",
          "label": "Birth outcome",
          "type": "select",
          "required": true,
          "options": [
            "Alive",
            "Fresh stillbirth",
            "Macerated stillbirth"
          ],
          "note": "Alive | Fresh stillbirth | Macerated stillbirth"
        },
        {
          "key": "birth_defects",
          "label": "Birth defects",
          "type": "textarea",
          "required": false,
          "note": "Congenital abnormalities if any"
        },
        {
          "key": "vitamin_k_given",
          "label": "Vitamin K given",
          "type": "checkbox",
          "required": true,
          "note": "IM Vitamin K 1mg given"
        },
        {
          "key": "eye_prophylaxis",
          "label": "Eye prophylaxis",
          "type": "checkbox",
          "required": true,
          "note": "Tetracycline eye ointment applied"
        },
        {
          "key": "bcg_given",
          "label": "BCG given",
          "type": "checkbox",
          "required": true,
          "note": "BCG vaccine administered at birth"
        },
        {
          "key": "opv0_given",
          "label": "OPV0 given",
          "type": "checkbox",
          "required": true,
          "note": "Oral polio vaccine birth dose"
        },
        {
          "key": "admitted_to_nicu",
          "label": "Admitted to NICU",
          "type": "checkbox",
          "required": false,
          "note": "Tick if baby needs NICU admission"
        }
      ]
    },
    {
      "id": "partograph",
      "title": "Partograph Form",
      "purpose": "Capture and save partograph form data.",
      "fields": [
        {
          "key": "labour_start_time",
          "label": "Labour start time",
          "type": "datetime-local",
          "required": true,
          "note": "Time active labour began"
        },
        {
          "key": "membranes_status",
          "label": "Membranes status",
          "type": "select",
          "required": true,
          "options": [
            "Intact",
            "Ruptured spontaneous",
            "Ruptured artificial"
          ],
          "note": "Intact | Ruptured spontaneous | Ruptured artificial"
        },
        {
          "key": "time_of_rom",
          "label": "Time of ROM",
          "type": "datetime-local",
          "required": false,
          "note": "Time of rupture of membranes"
        },
        {
          "key": "liquor_colour",
          "label": "Liquor colour",
          "type": "select",
          "required": false,
          "options": [
            "Clear",
            "Thin meconium",
            "Thick meconium",
            "Blood-stained"
          ],
          "note": "Clear | Thin meconium | Thick meconium | Blood-stained"
        },
        {
          "key": "cervical_dilation_cm",
          "label": "Cervical dilation (cm)",
          "type": "number",
          "required": true,
          "note": "Plotted every 4 hours - 0-10 cm"
        },
        {
          "key": "fetal_head_station",
          "label": "Fetal head station",
          "type": "select",
          "required": true,
          "options": [
            "-3",
            "-2",
            "-1",
            "0",
            "+1",
            "+2",
            "+3"
          ],
          "note": "-3 | -2 | -1 | 0 | +1 | +2 | +3"
        },
        {
          "key": "fetal_heart_rate",
          "label": "Fetal heart rate",
          "type": "number",
          "required": true,
          "note": "Every 30 minutes - normal 110-160 bpm"
        },
        {
          "key": "contractions_per_10_min",
          "label": "Contractions per 10 min",
          "type": "number",
          "required": true,
          "note": "Frequency of uterine contractions"
        },
        {
          "key": "contraction_duration_sec",
          "label": "Contraction duration (sec)",
          "type": "number",
          "required": true,
          "note": "Duration of each contraction"
        },
        {
          "key": "alert_line_crossed",
          "label": "Alert line crossed",
          "type": "text",
          "required": true,
          "note": "System flags if progress crosses alert line"
        },
        {
          "key": "action_line_crossed",
          "label": "Action line crossed",
          "type": "text",
          "required": true,
          "note": "System flags if progress crosses action line"
        }
      ]
    }
  ],
  "38": [
    {
      "id": "icu_admission_assessment",
      "title": "ICU Admission Assessment Form",
      "purpose": "Capture and save icu admission assessment form data.",
      "fields": [
        {
          "key": "admission_diagnosis",
          "label": "Admission diagnosis",
          "type": "text",
          "required": true,
          "note": "Primary reason for ICU admission"
        },
        {
          "key": "apache_ii_score",
          "label": "APACHE II score",
          "type": "text",
          "required": true,
          "note": "Calculated from vitals and labs - predictive mortality score"
        },
        {
          "key": "sofa_score",
          "label": "SOFA score",
          "type": "text",
          "required": true,
          "note": "Sequential Organ Failure Assessment score"
        },
        {
          "key": "admission_source",
          "label": "Admission source",
          "type": "select",
          "required": true,
          "options": [
            "Ward",
            "Emergency",
            "Theatre",
            "Direct",
            "Transfer"
          ],
          "note": "Ward | Emergency | Theatre | Direct | Transfer"
        },
        {
          "key": "code_status",
          "label": "Code status",
          "type": "select",
          "required": true,
          "options": [
            "Full resuscitation",
            "DNR - must be documented"
          ],
          "note": "Full resuscitation | DNR - must be documented"
        },
        {
          "key": "ventilated",
          "label": "Ventilated",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "vasopressors",
          "label": "Vasopressors",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "renal_replacement",
          "label": "Renal replacement",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "current_medications",
          "label": "Current medications",
          "type": "text",
          "required": true,
          "note": "All current medications"
        },
        {
          "key": "allergies",
          "label": "Allergies",
          "type": "text",
          "required": true,
          "note": "From patient allergy record"
        },
        {
          "key": "informed_consent_for_icu",
          "label": "Informed consent for ICU",
          "type": "checkbox",
          "required": true,
          "note": "Family/guardian consent for ICU admission"
        }
      ]
    },
    {
      "id": "icu_daily_assessment",
      "title": "ICU Daily Assessment Form",
      "purpose": "Capture and save icu daily assessment form data.",
      "fields": [
        {
          "key": "assessment_date",
          "label": "Assessment date",
          "type": "date",
          "required": true,
          "note": "Date of daily ICU round"
        },
        {
          "key": "rass_score",
          "label": "RASS score",
          "type": "select",
          "required": true,
          "note": "-5 Unarousable to +4 Combative"
        },
        {
          "key": "cam_icu",
          "label": "CAM-ICU",
          "type": "select",
          "required": true,
          "options": [
            "Positive",
            "Negative - delirium screen"
          ],
          "note": "Positive | Negative - delirium screen"
        },
        {
          "key": "pain_score_cpot",
          "label": "Pain score (CPOT)",
          "type": "text",
          "required": true,
          "note": "Critical Care Pain Observation Tool 0-8"
        },
        {
          "key": "ventilator_mode",
          "label": "Ventilator mode",
          "type": "select",
          "required": false,
          "options": [
            "VC-AC",
            "PC-AC",
            "SIMV",
            "CPAP",
            "SPONT"
          ],
          "note": "VC-AC | PC-AC | SIMV | CPAP | SPONT"
        },
        {
          "key": "fio2",
          "label": "FiO2 (%)",
          "type": "number",
          "required": false,
          "note": "Fraction of inspired oxygen"
        },
        {
          "key": "peep_cmh2o",
          "label": "PEEP (cmH2O)",
          "type": "number",
          "required": false,
          "note": "Positive end-expiratory pressure"
        },
        {
          "key": "vasopressors",
          "label": "Vasopressors",
          "type": "text",
          "required": false,
          "note": "Vasopressor drugs and infusion rates"
        },
        {
          "key": "fluid_balance_ml",
          "label": "Fluid balance (mL)",
          "type": "text",
          "required": true,
          "note": "Calculated from fluid balance chart"
        },
        {
          "key": "nutrition_route",
          "label": "Nutrition route",
          "type": "select",
          "required": true,
          "options": [
            "Oral",
            "NG tube",
            "PEG",
            "TPN",
            "Nil"
          ],
          "note": "Oral | NG tube | PEG | TPN | Nil"
        },
        {
          "key": "daily_icu_goals",
          "label": "Daily ICU goals",
          "type": "textarea",
          "required": true,
          "note": "Goals set by consultant for the day"
        },
        {
          "key": "sat_performed",
          "label": "SAT performed",
          "type": "checkbox",
          "required": false,
          "note": "Spontaneous awakening trial done"
        },
        {
          "key": "sbt_performed",
          "label": "SBT performed",
          "type": "checkbox",
          "required": false,
          "note": "Spontaneous breathing trial done"
        }
      ]
    },
    {
      "id": "ventilator_record",
      "title": "Ventilator Record Form",
      "purpose": "Capture and save ventilator record form data.",
      "fields": [
        {
          "key": "recording_time",
          "label": "Recording time",
          "type": "datetime-local",
          "required": true,
          "note": "Hourly recording"
        },
        {
          "key": "mode",
          "label": "Mode",
          "type": "select",
          "required": true,
          "options": [
            "VC-AC",
            "PC-AC",
            "SIMV",
            "PRVC",
            "CPAP",
            "HFNC",
            "BiPAP"
          ],
          "note": "VC-AC | PC-AC | SIMV | PRVC | CPAP | HFNC | BiPAP"
        },
        {
          "key": "fio2",
          "label": "FiO2 (%)",
          "type": "number",
          "required": true,
          "note": "21-100%"
        },
        {
          "key": "tidal_volume_ml",
          "label": "Tidal volume (mL)",
          "type": "number",
          "required": false,
          "note": "Set tidal volume"
        },
        {
          "key": "set_rate_bpm",
          "label": "Set rate (bpm)",
          "type": "number",
          "required": false,
          "note": "Set respiratory rate"
        },
        {
          "key": "total_rate_bpm",
          "label": "Total rate (bpm)",
          "type": "number",
          "required": true,
          "note": "Total rate including spontaneous breaths"
        },
        {
          "key": "peep_cmh2o",
          "label": "PEEP (cmH2O)",
          "type": "number",
          "required": true,
          "note": "Set PEEP"
        },
        {
          "key": "peak_inspiratory_pressure",
          "label": "Peak inspiratory pressure",
          "type": "number",
          "required": true,
          "note": "PIP in cmH2O"
        },
        {
          "key": "plateau_pressure",
          "label": "Plateau pressure",
          "type": "number",
          "required": false,
          "note": "Pplat - must remain below 30 cmH2O"
        },
        {
          "key": "spo2",
          "label": "SpO2 (%)",
          "type": "number",
          "required": true,
          "note": "Oxygen saturation"
        },
        {
          "key": "etco2_mmhg",
          "label": "EtCO2 (mmHg)",
          "type": "number",
          "required": false,
          "note": "End-tidal CO2"
        }
      ]
    }
  ],
  "39": [
    {
      "id": "journal_entry",
      "title": "Journal Entry Form",
      "purpose": "Capture and save journal entry form data.",
      "fields": [
        {
          "key": "entry_date",
          "label": "Entry date",
          "type": "date",
          "required": true,
          "note": "Accounting date - must be within open period"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "text",
          "required": true,
          "note": "What this journal records"
        },
        {
          "key": "source_module",
          "label": "Source module",
          "type": "select",
          "required": true,
          "options": [
            "Billing",
            "Payroll",
            "Inventory",
            "Manual"
          ],
          "note": "Billing | Payroll | Inventory | Manual"
        },
        {
          "key": "debit_account",
          "label": "Debit account",
          "type": "text",
          "required": true,
          "note": "Account being debited"
        },
        {
          "key": "debit_amount_kes",
          "label": "Debit amount (KES)",
          "type": "number",
          "required": true,
          "note": "Debit amount"
        },
        {
          "key": "credit_account",
          "label": "Credit account",
          "type": "text",
          "required": true,
          "note": "Account being credited"
        },
        {
          "key": "credit_amount_kes",
          "label": "Credit amount (KES)",
          "type": "number",
          "required": true,
          "note": "Credit amount - must equal debit"
        },
        {
          "key": "cost_centre",
          "label": "Cost centre",
          "type": "select",
          "required": false,
          "note": "Departmental cost centre for allocation"
        }
      ]
    },
    {
      "id": "chart_of_accounts",
      "title": "Chart of Accounts Form",
      "purpose": "Capture and save chart of accounts form data.",
      "fields": [
        {
          "key": "account_code",
          "label": "Account code",
          "type": "text",
          "required": true,
          "note": "Unique account code e.g. 1100, 4200"
        },
        {
          "key": "account_name",
          "label": "Account name",
          "type": "text",
          "required": true,
          "note": "Descriptive account name"
        },
        {
          "key": "account_type",
          "label": "Account type",
          "type": "select",
          "required": true,
          "options": [
            "Asset",
            "Liability",
            "Equity",
            "Revenue",
            "Expense"
          ],
          "note": "Asset | Liability | Equity | Revenue | Expense"
        },
        {
          "key": "sub_type",
          "label": "Sub-type",
          "type": "select",
          "required": false,
          "options": [
            "Current asset",
            "Fixed asset",
            "Current liability",
            "etc."
          ],
          "note": "Current asset | Fixed asset | Current liability | etc."
        },
        {
          "key": "parent_account",
          "label": "Parent account",
          "type": "select",
          "required": false,
          "note": "Parent account for hierarchical reporting"
        },
        {
          "key": "normal_balance",
          "label": "Normal balance",
          "type": "select",
          "required": true,
          "options": [
            "Debit",
            "Credit"
          ],
          "note": "Debit | Credit"
        }
      ]
    },
    {
      "id": "bank_reconciliation",
      "title": "Bank Reconciliation Form",
      "purpose": "Capture and save bank reconciliation form data.",
      "fields": [
        {
          "key": "bank_account",
          "label": "Bank account",
          "type": "select",
          "required": true,
          "note": "Account being reconciled"
        },
        {
          "key": "statement_date",
          "label": "Statement date",
          "type": "date",
          "required": true,
          "note": "Date of bank statement"
        },
        {
          "key": "statement_closing_balance_kes",
          "label": "Statement closing balance (KES)",
          "type": "number",
          "required": true,
          "note": "Balance per bank statement"
        },
        {
          "key": "book_closing_balance_kes",
          "label": "Book closing balance (KES)",
          "type": "text",
          "required": true,
          "note": "Balance per general ledger"
        },
        {
          "key": "outstanding_deposits",
          "label": "Outstanding deposits",
          "type": "number",
          "required": true,
          "note": "Deposits recorded in books but not on statement"
        },
        {
          "key": "outstanding_cheques",
          "label": "Outstanding cheques",
          "type": "number",
          "required": true,
          "note": "Cheques issued but not yet cleared"
        },
        {
          "key": "bank_errors",
          "label": "Bank errors",
          "type": "number",
          "required": false,
          "note": "Errors on bank statement"
        },
        {
          "key": "book_errors",
          "label": "Book errors",
          "type": "number",
          "required": false,
          "note": "Errors in books requiring correction"
        }
      ]
    }
  ],
  "40": [
    {
      "id": "staffing_forecast",
      "title": "Staffing Forecast Form",
      "purpose": "Capture and save staffing forecast form data.",
      "fields": [
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Department being forecasted"
        },
        {
          "key": "forecast_period",
          "label": "Forecast period",
          "type": "text",
          "required": true,
          "note": "Month being forecasted"
        },
        {
          "key": "forecast_horizon_months",
          "label": "Forecast horizon (months)",
          "type": "number",
          "required": true,
          "note": "How many months ahead e.g. 3 | 6 | 12"
        },
        {
          "key": "expected_patient_volume",
          "label": "Expected patient volume",
          "type": "number",
          "required": true,
          "note": "Predicted patient encounters or bed-days"
        },
        {
          "key": "required_staffing_by_cadre",
          "label": "Required staffing by cadre",
          "type": "select",
          "required": true,
          "options": [
            "Doctors",
            "Nurses",
            "Technicians",
            "Admin - required count"
          ],
          "note": "Doctors | Nurses | Technicians | Admin - required count"
        },
        {
          "key": "current_staffing_by_cadre",
          "label": "Current staffing by cadre",
          "type": "text",
          "required": true,
          "note": "Auto-pulled from HR active headcount"
        },
        {
          "key": "forecast_model",
          "label": "Forecast model",
          "type": "select",
          "required": true,
          "options": [
            "Historical trend",
            "Acuity-based",
            "AI forecast"
          ],
          "note": "Historical trend | Acuity-based | AI forecast"
        },
        {
          "key": "recommendations",
          "label": "Recommendations",
          "type": "textarea",
          "required": true,
          "note": "Recruitment, redeployment, or training recommendations"
        }
      ]
    }
  ],
  "41": [
    {
      "id": "security_incident_report",
      "title": "Security Incident Report Form",
      "purpose": "Capture and save security incident report form data.",
      "fields": [
        {
          "key": "incident_type",
          "label": "Incident type",
          "type": "select",
          "required": true,
          "options": [
            "Unauthorized access",
            "Malware",
            "Data breach",
            "Phishing",
            "Ransomware",
            "Physical",
            "DDoS"
          ],
          "note": "Unauthorized access | Malware | Data breach | Phishing | Ransomware | Physical | DDoS"
        },
        {
          "key": "severity",
          "label": "Severity",
          "type": "select",
          "required": true,
          "options": [
            "Low",
            "Medium",
            "High",
            "Critical"
          ],
          "note": "Low | Medium | High | Critical"
        },
        {
          "key": "date_time_detected",
          "label": "Date/time detected",
          "type": "datetime-local",
          "required": true,
          "note": "When the incident was first detected"
        },
        {
          "key": "affected_systems",
          "label": "Affected systems",
          "type": "text",
          "required": true,
          "note": "List of affected servers, modules, or users"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea",
          "required": true,
          "note": "Detailed incident description"
        },
        {
          "key": "immediate_actions_taken",
          "label": "Immediate actions taken",
          "type": "textarea",
          "required": true,
          "note": "Containment steps already taken"
        },
        {
          "key": "data_compromised",
          "label": "Data compromised",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No",
            "Unknown"
          ],
          "note": "Yes | No | Unknown"
        },
        {
          "key": "patient_data_affected",
          "label": "Patient data affected",
          "type": "select",
          "required": false,
          "options": [
            "Yes",
            "No - triggers DPA notification if Yes"
          ],
          "note": "Yes | No - triggers DPA notification if Yes"
        },
        {
          "key": "odpc_notification_required",
          "label": "ODPC notification required",
          "type": "checkbox",
          "required": false,
          "note": "Auto-checked if patient data was compromised"
        }
      ]
    },
    {
      "id": "system_configuration_change",
      "title": "System Configuration Change Form",
      "purpose": "Capture and save system configuration change form data.",
      "fields": [
        {
          "key": "change_type",
          "label": "Change type",
          "type": "select",
          "required": true,
          "options": [
            "Server config",
            "Network",
            "Firewall",
            "User access",
            "Software update"
          ],
          "note": "Server config | Network | Firewall | User access | Software update"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea",
          "required": true,
          "note": "What change is being made"
        },
        {
          "key": "justification",
          "label": "Justification",
          "type": "textarea",
          "required": true,
          "note": "Business or security reason"
        },
        {
          "key": "risk_assessment",
          "label": "Risk assessment",
          "type": "select",
          "required": true,
          "options": [
            "Low",
            "Medium",
            "High - risk of this change"
          ],
          "note": "Low | Medium | High - risk of this change"
        },
        {
          "key": "rollback_plan",
          "label": "Rollback plan",
          "type": "textarea",
          "required": true,
          "note": "How to undo if change causes problems"
        },
        {
          "key": "change_window",
          "label": "Change window",
          "type": "datetime-local",
          "required": true,
          "note": "When the change will be implemented"
        },
        {
          "key": "approved_by",
          "label": "Approved by",
          "type": "select",
          "required": true,
          "note": "IT manager or CTO"
        }
      ]
    }
  ],
  "42": [
    {
      "id": "duty_roster",
      "title": "Duty Roster Form",
      "purpose": "Capture and save duty roster form data.",
      "fields": [
        {
          "key": "ward",
          "label": "Ward",
          "type": "select",
          "required": true,
          "note": "Ward being rostered"
        },
        {
          "key": "month",
          "label": "Month",
          "type": "text",
          "required": true,
          "note": "Roster month"
        },
        {
          "key": "staff_member",
          "label": "Staff member",
          "type": "select",
          "required": true,
          "note": "Nurse being scheduled"
        },
        {
          "key": "shift_date",
          "label": "Shift date",
          "type": "date",
          "required": true,
          "note": "Date of duty"
        },
        {
          "key": "shift_type",
          "label": "Shift type",
          "type": "select",
          "required": true,
          "options": [
            "Day",
            "Night",
            "Evening",
            "Split",
            "On-call"
          ],
          "note": "Day | Night | Evening | Split | On-call"
        },
        {
          "key": "start_time",
          "label": "Start time",
          "type": "time",
          "required": true,
          "note": "Shift start"
        },
        {
          "key": "end_time",
          "label": "End time",
          "type": "time",
          "required": true,
          "note": "Shift end"
        },
        {
          "key": "notes",
          "label": "Notes",
          "type": "text",
          "required": false,
          "note": "Swap notes or special instructions"
        }
      ]
    },
    {
      "id": "nursing_competency_assessment",
      "title": "Nursing Competency Assessment Form",
      "purpose": "Capture and save nursing competency assessment form data.",
      "fields": [
        {
          "key": "staff_member",
          "label": "Staff member",
          "type": "select",
          "required": true,
          "note": "Nurse being assessed"
        },
        {
          "key": "competency",
          "label": "Competency",
          "type": "text",
          "required": true,
          "note": "Skill being assessed e.g. IV Cannulation"
        },
        {
          "key": "assessment_date",
          "label": "Assessment date",
          "type": "date",
          "required": true,
          "note": "Date of assessment"
        },
        {
          "key": "assessment_method",
          "label": "Assessment method",
          "type": "select",
          "required": true,
          "options": [
            "Direct observation",
            "Simulation",
            "Written test"
          ],
          "note": "Direct observation | Simulation | Written test"
        },
        {
          "key": "result",
          "label": "Result",
          "type": "select",
          "required": true,
          "options": [
            "Competent",
            "Not yet competent",
            "Requires supervision"
          ],
          "note": "Competent | Not yet competent | Requires supervision"
        },
        {
          "key": "assessor_notes",
          "label": "Assessor notes",
          "type": "textarea",
          "required": false,
          "note": "Observations during assessment"
        },
        {
          "key": "expiry_date",
          "label": "Expiry date",
          "type": "date",
          "required": true,
          "note": "When reassessment is required"
        }
      ]
    }
  ],
  "44": [
    {
      "id": "denial_management",
      "title": "Denial Management Form",
      "purpose": "Capture and save denial management form data.",
      "fields": [
        {
          "key": "denied_claim",
          "label": "Denied claim",
          "type": "text",
          "required": true,
          "note": "Reference to denied claim"
        },
        {
          "key": "denial_category",
          "label": "Denial category",
          "type": "select",
          "required": true,
          "options": [
            "Eligibility",
            "Pre-auth",
            "Medical necessity",
            "Coding",
            "Timely filing",
            "Documentation"
          ],
          "note": "Eligibility | Pre-auth | Medical necessity | Coding | Timely filing | Documentation"
        },
        {
          "key": "denial_amount_kes",
          "label": "Denial amount (KES)",
          "type": "text",
          "required": true,
          "note": "Amount denied"
        },
        {
          "key": "appeal_decision",
          "label": "Appeal decision",
          "type": "select",
          "required": true,
          "options": [
            "Will appeal",
            "No appeal"
          ],
          "note": "Will appeal | No appeal"
        },
        {
          "key": "appeal_grounds",
          "label": "Appeal grounds",
          "type": "textarea",
          "required": true,
          "note": "Clinical and administrative basis for appeal"
        },
        {
          "key": "action_taken",
          "label": "Action taken",
          "type": "select",
          "required": true,
          "options": [
            "Appealed",
            "Rebilled",
            "Written off",
            "Patient liability"
          ],
          "note": "Appealed | Rebilled | Written off | Patient liability"
        }
      ]
    },
    {
      "id": "write_off_authorisation",
      "title": "Write-off Authorisation Form",
      "purpose": "Capture and save write-off authorisation form data.",
      "fields": [
        {
          "key": "invoice",
          "label": "Invoice",
          "type": "text",
          "required": true,
          "note": "Invoice being written off"
        },
        {
          "key": "outstanding_amount_kes",
          "label": "Outstanding amount (KES)",
          "type": "text",
          "required": true,
          "note": "Amount to be written off"
        },
        {
          "key": "write_off_reason",
          "label": "Write-off reason",
          "type": "select",
          "required": true,
          "options": [
            "Bad debt",
            "Charity",
            "Management decision",
            "Insolvency",
            "Error"
          ],
          "note": "Bad debt | Charity | Management decision | Insolvency | Error"
        },
        {
          "key": "authorised_by",
          "label": "Authorised by",
          "type": "select",
          "required": true,
          "note": "Finance director or CEO"
        },
        {
          "key": "notes",
          "label": "Notes",
          "type": "textarea",
          "required": true,
          "note": "Detailed justification for write-off"
        }
      ]
    }
  ],
  "45": [
    {
      "id": "cost_centre_setup",
      "title": "Cost Centre Setup Form",
      "purpose": "Capture and save cost centre setup form data.",
      "fields": [
        {
          "key": "cost_centre_code",
          "label": "Cost centre code",
          "type": "text",
          "required": true,
          "note": "Unique code e.g. CC-OPD, CC-LAB"
        },
        {
          "key": "cost_centre_name",
          "label": "Cost centre name",
          "type": "text",
          "required": true,
          "note": "Name of cost centre"
        },
        {
          "key": "department",
          "label": "Department",
          "type": "select",
          "required": true,
          "note": "Linked department"
        },
        {
          "key": "annual_budget_kes",
          "label": "Annual budget (KES)",
          "type": "number",
          "required": true,
          "note": "Annual budget allocation"
        },
        {
          "key": "is_revenue_centre",
          "label": "Is revenue centre",
          "type": "checkbox",
          "required": true,
          "note": "Tick if cost centre also generates revenue"
        }
      ]
    },
    {
      "id": "cost_allocation",
      "title": "Cost Allocation Form",
      "purpose": "Capture and save cost allocation form data.",
      "fields": [
        {
          "key": "allocation_period",
          "label": "Allocation period",
          "type": "select",
          "required": true,
          "note": "Month being allocated"
        },
        {
          "key": "from_cost_centre",
          "label": "From cost centre",
          "type": "select",
          "required": true,
          "note": "Support department distributing costs"
        },
        {
          "key": "to_cost_centre",
          "label": "To cost centre",
          "type": "select",
          "required": true,
          "note": "Clinical department receiving overhead"
        },
        {
          "key": "allocation_method",
          "label": "Allocation method",
          "type": "select",
          "required": true,
          "options": [
            "Floor area",
            "Headcount",
            "Revenue",
            "Usage",
            "Direct",
            "Step-down"
          ],
          "note": "Floor area | Headcount | Revenue | Usage | Direct | Step-down"
        },
        {
          "key": "allocation_basis_value",
          "label": "Allocation basis value",
          "type": "number",
          "required": true,
          "note": "The driver e.g. 450 sqm floor area"
        },
        {
          "key": "amount_to_allocate_kes",
          "label": "Amount to allocate (KES)",
          "type": "number",
          "required": true,
          "note": "Total amount to distribute"
        }
      ]
    }
  ],
  "47": [
    {
      "id": "workflow_definition",
      "title": "Workflow Definition Form",
      "purpose": "Capture and save workflow definition form data.",
      "fields": [
        {
          "key": "workflow_name",
          "label": "Workflow name",
          "type": "text",
          "required": true,
          "note": "Descriptive name e.g. Auto-bill on lab result"
        },
        {
          "key": "trigger_module",
          "label": "Trigger module",
          "type": "select",
          "required": true,
          "note": "Module that fires the trigger event"
        },
        {
          "key": "trigger_event",
          "label": "Trigger event",
          "type": "select",
          "required": true,
          "note": "Select from available events in that module"
        },
        {
          "key": "trigger_conditions",
          "label": "Trigger conditions",
          "type": "text",
          "required": false,
          "note": "Additional conditions - field, operator, value"
        },
        {
          "key": "actions",
          "label": "Actions",
          "type": "text",
          "required": true,
          "note": "Ordered list of actions to execute with target module and payload"
        },
        {
          "key": "on_error_action",
          "label": "On error action",
          "type": "select",
          "required": true,
          "options": [
            "Retry",
            "Skip",
            "Alert",
            "Halt"
          ],
          "note": "Retry | Skip | Alert | Halt"
        },
        {
          "key": "max_retries",
          "label": "Max retries",
          "type": "number",
          "required": true,
          "note": "How many times to retry failed actions"
        }
      ]
    }
  ],
  "48": [
    {
      "id": "dispatch",
      "title": "Dispatch Form",
      "purpose": "Capture and save dispatch form data.",
      "fields": [
        {
          "key": "call_received_time",
          "label": "Call received time",
          "type": "datetime-local",
          "required": true,
          "note": "Exact time emergency call was received"
        },
        {
          "key": "caller_name",
          "label": "Caller name",
          "type": "text",
          "required": false,
          "note": "Name of person who called"
        },
        {
          "key": "caller_phone",
          "label": "Caller phone",
          "type": "tel",
          "required": true,
          "note": "Phone number of caller"
        },
        {
          "key": "scene_address",
          "label": "Scene address",
          "type": "text",
          "required": true,
          "note": "Location of emergency - as specific as possible"
        },
        {
          "key": "gps_coordinates",
          "label": "GPS coordinates",
          "type": "text",
          "required": false,
          "note": "Auto-capture GPS from caller or map pin"
        },
        {
          "key": "call_type",
          "label": "Call type",
          "type": "select",
          "required": true,
          "options": [
            "Medical",
            "Trauma",
            "Obstetric",
            "Paediatric",
            "Cardiac",
            "Psychiatric",
            "Fire",
            "RTA"
          ],
          "note": "Medical | Trauma | Obstetric | Paediatric | Cardiac | Psychiatric | Fire | RTA"
        },
        {
          "key": "patient_condition",
          "label": "Patient condition",
          "type": "text",
          "required": false,
          "note": "Brief patient status from caller"
        },
        {
          "key": "ambulance_assigned",
          "label": "Ambulance assigned",
          "type": "select",
          "required": true,
          "note": "Vehicle to dispatch"
        },
        {
          "key": "crew_assigned",
          "label": "Crew assigned",
          "type": "select",
          "required": true,
          "note": "Paramedic team for this call"
        },
        {
          "key": "dispatch_time",
          "label": "Dispatch time",
          "type": "datetime-local",
          "required": true,
          "note": "Time ambulance was dispatched"
        }
      ]
    },
    {
      "id": "scene_report",
      "title": "Scene Report Form",
      "purpose": "Capture and save scene report form data.",
      "fields": [
        {
          "key": "en_route_time",
          "label": "En route time",
          "type": "time",
          "required": true,
          "note": "Time vehicle started moving"
        },
        {
          "key": "scene_arrival_time",
          "label": "Scene arrival time",
          "type": "time",
          "required": true,
          "note": "Time vehicle arrived at scene"
        },
        {
          "key": "patient_found",
          "label": "Patient found",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No",
            "Deceased at scene"
          ],
          "note": "Yes | No | Deceased at scene"
        },
        {
          "key": "patient_name",
          "label": "Patient name",
          "type": "text",
          "required": false,
          "note": "Patient name if obtainable"
        },
        {
          "key": "age_estimate",
          "label": "Age estimate",
          "type": "text",
          "required": false,
          "note": "Estimated age if ID not available"
        },
        {
          "key": "scene_assessment",
          "label": "Scene assessment",
          "type": "textarea",
          "required": true,
          "note": "Scene safety, mechanism, patient condition"
        },
        {
          "key": "vital_signs_at_scene",
          "label": "Vital signs at scene",
          "type": "text",
          "required": true,
          "note": "BP, HR, RR, SpO2, GCS, Temp"
        },
        {
          "key": "pre_hospital_interventions",
          "label": "Pre-hospital interventions",
          "type": "textarea",
          "required": true,
          "note": "Airway management, IV access, drugs given, immobilisation"
        },
        {
          "key": "departed_scene_time",
          "label": "Departed scene time",
          "type": "time",
          "required": true,
          "note": "Time vehicle left scene"
        },
        {
          "key": "hospital_arrival_time",
          "label": "Hospital arrival time",
          "type": "time",
          "required": true,
          "note": "Time patient arrived at hospital"
        },
        {
          "key": "handover_to",
          "label": "Handover to",
          "type": "text",
          "required": true,
          "note": "Name of receiving clinician"
        },
        {
          "key": "handover_notes",
          "label": "Handover notes",
          "type": "textarea",
          "required": true,
          "note": "Verbal handover content documented"
        }
      ]
    },
    {
      "id": "fleet_maintenance_record",
      "title": "Fleet Maintenance Record",
      "purpose": "Capture and save fleet maintenance record data.",
      "fields": [
        {
          "key": "ambulance",
          "label": "Ambulance",
          "type": "select",
          "required": true,
          "note": "Vehicle registration"
        },
        {
          "key": "maintenance_type",
          "label": "Maintenance type",
          "type": "select",
          "required": true,
          "options": [
            "Preventive",
            "Corrective",
            "Inspection"
          ],
          "note": "Preventive | Corrective | Inspection"
        },
        {
          "key": "service_date",
          "label": "Service date",
          "type": "date",
          "required": true,
          "note": "Date of service"
        },
        {
          "key": "mileage",
          "label": "Mileage",
          "type": "number",
          "required": true,
          "note": "Odometer reading at service"
        },
        {
          "key": "work_performed",
          "label": "Work performed",
          "type": "textarea",
          "required": true,
          "note": "Description of maintenance work done"
        },
        {
          "key": "parts_replaced",
          "label": "Parts replaced",
          "type": "text",
          "required": false,
          "note": "Parts or consumables replaced"
        },
        {
          "key": "cost_kes",
          "label": "Cost (KES)",
          "type": "number",
          "required": false,
          "note": "Total maintenance cost"
        },
        {
          "key": "next_service_due",
          "label": "Next service due",
          "type": "date",
          "required": true,
          "note": "Next scheduled maintenance date"
        },
        {
          "key": "serviced_by",
          "label": "Serviced by",
          "type": "text",
          "required": true,
          "note": "Mechanic or garage name"
        }
      ]
    }
  ],
  "49": [
    {
      "id": "retail_sale",
      "title": "Retail Sale Form",
      "purpose": "Capture and save retail sale form data.",
      "fields": [
        {
          "key": "customer_type",
          "label": "Customer type",
          "type": "select",
          "required": true,
          "options": [
            "Patient",
            "Visitor",
            "Staff",
            "Walk-in"
          ],
          "note": "Patient | Visitor | Staff | Walk-in"
        },
        {
          "key": "patient_mrn",
          "label": "Patient MRN",
          "type": "text",
          "required": false,
          "note": "If selling to registered patient"
        },
        {
          "key": "drug_item",
          "label": "Drug / item",
          "type": "text",
          "required": true,
          "note": "Search from formulary or OTC list"
        },
        {
          "key": "quantity",
          "label": "Quantity",
          "type": "number",
          "required": true,
          "note": "Number of units to sell"
        },
        {
          "key": "unit_price",
          "label": "Unit price",
          "type": "text",
          "required": true,
          "note": "Auto-filled from formulary selling price"
        },
        {
          "key": "payment_method",
          "label": "Payment method",
          "type": "select",
          "required": true,
          "options": [
            "Cash",
            "MPESA",
            "Card",
            "Staff deduction"
          ],
          "note": "Cash | MPESA | Card | Staff deduction"
        },
        {
          "key": "mpesa_reference",
          "label": "MPESA reference",
          "type": "text",
          "required": false,
          "note": "M-Pesa transaction code if MPESA payment"
        },
        {
          "key": "print_receipt",
          "label": "Print receipt",
          "type": "checkbox",
          "required": true,
          "note": "Auto-selected - generates receipt on confirm"
        }
      ]
    }
  ],
  "50": [
    {
      "id": "nicu_admission",
      "title": "NICU Admission Form",
      "purpose": "Capture and save nicu admission form data.",
      "fields": [
        {
          "key": "baby_patient",
          "label": "Baby patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from newborn registration"
        },
        {
          "key": "mother_patient",
          "label": "Mother patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from delivery record"
        },
        {
          "key": "gestational_age",
          "label": "Gestational age",
          "type": "number",
          "required": true,
          "note": "Gestational age in weeks at birth"
        },
        {
          "key": "birth_weight_grams",
          "label": "Birth weight (grams)",
          "type": "number",
          "required": true,
          "note": "Birth weight"
        },
        {
          "key": "apgar_scores",
          "label": "APGAR scores",
          "type": "text",
          "required": true,
          "note": "Auto-filled from delivery record"
        },
        {
          "key": "admission_diagnosis",
          "label": "Admission diagnosis",
          "type": "text",
          "required": true,
          "note": "Primary reason for NICU admission"
        },
        {
          "key": "admission_source",
          "label": "Admission source",
          "type": "select",
          "required": true,
          "options": [
            "Delivery room",
            "Ward",
            "Emergency",
            "Transfer"
          ],
          "note": "Delivery room | Ward | Emergency | Transfer"
        },
        {
          "key": "incubator_assigned",
          "label": "Incubator assigned",
          "type": "select",
          "required": true,
          "note": "Select available incubator"
        },
        {
          "key": "code_status",
          "label": "Code status",
          "type": "select",
          "required": true,
          "options": [
            "Full resuscitation",
            "Comfort care",
            "DNR"
          ],
          "note": "Full resuscitation | Comfort care | DNR"
        },
        {
          "key": "consent_obtained",
          "label": "Consent obtained",
          "type": "checkbox",
          "required": true,
          "note": "Parent/guardian consent for NICU care"
        }
      ]
    },
    {
      "id": "nicu_daily_record",
      "title": "NICU Daily Record Form",
      "purpose": "Capture and save nicu daily record form data.",
      "fields": [
        {
          "key": "day_of_life",
          "label": "Day of life",
          "type": "text",
          "required": true,
          "note": "Auto-calculated from birth date"
        },
        {
          "key": "weight_grams",
          "label": "Weight (grams)",
          "type": "number",
          "required": true,
          "note": "Daily weight - expected trajectory tracked"
        },
        {
          "key": "temperature_c",
          "label": "Temperature (\xB0C)",
          "type": "number",
          "required": true,
          "note": "Axillary temperature"
        },
        {
          "key": "incubator_temperature",
          "label": "Incubator temperature",
          "type": "number",
          "required": true,
          "note": "Set temperature of incubator"
        },
        {
          "key": "incubator_humidity",
          "label": "Incubator humidity (%)",
          "type": "number",
          "required": false,
          "note": "Relative humidity set in incubator"
        },
        {
          "key": "respiratory_support",
          "label": "Respiratory support",
          "type": "select",
          "required": true,
          "options": [
            "None",
            "Oxygen",
            "CPAP",
            "HFNC",
            "Ventilator"
          ],
          "note": "None | Oxygen | CPAP | HFNC | Ventilator"
        },
        {
          "key": "fio2",
          "label": "FiO2 (%)",
          "type": "number",
          "required": false,
          "note": "Oxygen concentration if on support"
        },
        {
          "key": "spo2",
          "label": "SpO2 (%)",
          "type": "number",
          "required": true,
          "note": "Target 90-95% for premature babies"
        },
        {
          "key": "phototherapy",
          "label": "Phototherapy",
          "type": "checkbox",
          "required": true,
          "note": "Tick if phototherapy active"
        },
        {
          "key": "phototherapy_hours_today",
          "label": "Phototherapy hours today",
          "type": "number",
          "required": false,
          "note": "Hours under phototherapy this day"
        },
        {
          "key": "bilirubin_mol_l",
          "label": "Bilirubin (\xB5mol/L)",
          "type": "number",
          "required": false,
          "note": "Total serum bilirubin"
        },
        {
          "key": "feeding_type",
          "label": "Feeding type",
          "type": "select",
          "required": true,
          "options": [
            "Breast milk",
            "Formula",
            "Donor milk",
            "NPO"
          ],
          "note": "Breast milk | Formula | Donor milk | NPO"
        },
        {
          "key": "feed_volume_ml_kg_day",
          "label": "Feed volume (mL/kg/day)",
          "type": "number",
          "required": true,
          "note": "Total daily feed volume"
        },
        {
          "key": "iv_fluid_rate_ml_kg_day",
          "label": "IV fluid rate (mL/kg/day)",
          "type": "number",
          "required": false,
          "note": "IV maintenance fluid rate"
        },
        {
          "key": "kangaroo_care_hours",
          "label": "Kangaroo care hours",
          "type": "number",
          "required": false,
          "note": "Hours of skin-to-skin care today"
        },
        {
          "key": "antibiotics",
          "label": "Antibiotics",
          "type": "text",
          "required": false,
          "note": "Current antibiotic drugs and day of treatment"
        },
        {
          "key": "assessment_notes",
          "label": "Assessment notes",
          "type": "textarea",
          "required": true,
          "note": "Daily clinical assessment narrative"
        }
      ]
    }
  ],
  "51": [
    {
      "id": "body_reception",
      "title": "Body Reception Form",
      "purpose": "Capture and save body reception form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": false,
          "note": "Link to patient MRN if known"
        },
        {
          "key": "body_received_from",
          "label": "Body received from",
          "type": "select",
          "required": true,
          "options": [
            "Inpatient ward",
            "Emergency",
            "Theatre",
            "Home",
            "Scene",
            "Police",
            "Coroner"
          ],
          "note": "Inpatient ward | Emergency | Theatre | Home | Scene | Police | Coroner"
        },
        {
          "key": "received_at_time",
          "label": "Received at time",
          "type": "datetime",
          "required": true,
          "note": "Time body arrived in mortuary"
        },
        {
          "key": "sex",
          "label": "Sex",
          "type": "select",
          "required": true,
          "options": [
            "Male",
            "Female",
            "Unknown"
          ],
          "note": "Male | Female | Unknown"
        },
        {
          "key": "approximate_age",
          "label": "Approximate age",
          "type": "text",
          "required": false,
          "note": "Estimated age if identity not confirmed"
        },
        {
          "key": "body_condition",
          "label": "Body condition",
          "type": "select",
          "required": true,
          "options": [
            "Fresh",
            "Early decomposition",
            "Advanced decomposition",
            "Embalmed"
          ],
          "note": "Fresh | Early decomposition | Advanced decomposition | Embalmed"
        },
        {
          "key": "identifying_features",
          "label": "Identifying features",
          "type": "textarea",
          "required": false,
          "note": "Physical description for identification"
        },
        {
          "key": "compartment_assigned",
          "label": "Compartment assigned",
          "type": "select",
          "required": true,
          "note": "Cold storage compartment number"
        },
        {
          "key": "police_case",
          "label": "Police case",
          "type": "checkbox",
          "required": true,
          "note": "Tick if death involves police investigation"
        },
        {
          "key": "police_reference",
          "label": "Police reference",
          "type": "text",
          "required": false,
          "note": "OB number or case reference"
        },
        {
          "key": "accompanying_documentation",
          "label": "Accompanying documentation",
          "type": "text",
          "required": true,
          "note": "Death notification | Medical certificate | Police release"
        }
      ]
    },
    {
      "id": "death_certificate",
      "title": "Death Certificate Form",
      "purpose": "Capture and save death certificate form data.",
      "fields": [
        {
          "key": "deceased_name",
          "label": "Deceased name",
          "type": "text",
          "required": true,
          "note": "Full legal name"
        },
        {
          "key": "date_of_death",
          "label": "Date of death",
          "type": "date",
          "required": true,
          "note": "Certified date of death"
        },
        {
          "key": "time_of_death",
          "label": "Time of death",
          "type": "time",
          "required": false,
          "note": "Time if known"
        },
        {
          "key": "place_of_death",
          "label": "Place of death",
          "type": "text",
          "required": true,
          "note": "Hospital name and ward or location"
        },
        {
          "key": "cause_ia_immediate_cause",
          "label": "Cause Ia \u2014 Immediate cause",
          "type": "text",
          "required": true,
          "note": "Disease directly causing death"
        },
        {
          "key": "cause_ib_antecedent_cause",
          "label": "Cause Ib \u2014 Antecedent cause",
          "type": "text",
          "required": false,
          "note": "Disease leading to immediate cause"
        },
        {
          "key": "cause_ic_underlying_cause",
          "label": "Cause Ic \u2014 Underlying cause",
          "type": "text",
          "required": false,
          "note": "Disease leading to Ib"
        },
        {
          "key": "cause_ii_contributing_conditions",
          "label": "Cause II \u2014 Contributing conditions",
          "type": "text",
          "required": false,
          "note": "Other conditions contributing to death"
        },
        {
          "key": "icd_10_code",
          "label": "ICD-10 code",
          "type": "text",
          "required": true,
          "note": "Code for underlying cause of death"
        },
        {
          "key": "manner_of_death",
          "label": "Manner of death",
          "type": "select",
          "required": true,
          "options": [
            "Natural",
            "Accident",
            "Homicide",
            "Suicide",
            "Undetermined"
          ],
          "note": "Natural | Accident | Homicide | Suicide | Undetermined"
        },
        {
          "key": "post_mortem_performed",
          "label": "Post-mortem performed",
          "type": "text",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "certifying_doctor",
          "label": "Certifying doctor",
          "type": "text",
          "required": true,
          "note": "Auto-filled - logged in doctor"
        }
      ]
    },
    {
      "id": "body_release",
      "title": "Body Release Form",
      "purpose": "Capture and save body release form data.",
      "fields": [
        {
          "key": "released_to_name",
          "label": "Released to name",
          "type": "text",
          "required": true,
          "note": "Full name of person collecting body"
        },
        {
          "key": "collector_id_number",
          "label": "Collector ID number",
          "type": "text",
          "required": true,
          "note": "National ID of collector"
        },
        {
          "key": "relationship_to_deceased",
          "label": "Relationship to deceased",
          "type": "select",
          "required": true,
          "options": [
            "Spouse",
            "Parent",
            "Child",
            "Sibling",
            "Funeral home",
            "Other"
          ],
          "note": "Spouse | Parent | Child | Sibling | Funeral home | Other"
        },
        {
          "key": "funeral_home_name",
          "label": "Funeral home name",
          "type": "text",
          "required": false,
          "note": "If released to funeral home"
        },
        {
          "key": "burial_permit_number",
          "label": "Burial permit number",
          "type": "text",
          "required": true,
          "note": "County burial permit reference"
        },
        {
          "key": "death_certificate_issued",
          "label": "Death certificate issued",
          "type": "checkbox",
          "required": true,
          "note": "Confirm death certificate was given"
        },
        {
          "key": "outstanding_bill_cleared",
          "label": "Outstanding bill cleared",
          "type": "checkbox",
          "required": true,
          "note": "Confirm hospital bill is fully settled"
        }
      ]
    }
  ],
  "52": [
    {
      "id": "cdss_rule_configuration",
      "title": "CDSS Rule Configuration Form",
      "purpose": "Capture and save cdss rule configuration form data.",
      "fields": [
        {
          "key": "rule_name",
          "label": "Rule name",
          "type": "text",
          "required": true,
          "note": "Descriptive name for the clinical rule"
        },
        {
          "key": "trigger_event",
          "label": "Trigger event",
          "type": "select",
          "required": true,
          "options": [
            "Prescribe",
            "Order lab",
            "Admit",
            "Vital sign",
            "Discharge",
            "Result"
          ],
          "note": "Prescribe | Order lab | Admit | Vital sign | Discharge | Result"
        },
        {
          "key": "condition_logic",
          "label": "Condition logic",
          "type": "text",
          "required": true,
          "note": "SQL or JSON rule expression evaluated against patient data"
        },
        {
          "key": "alert_severity",
          "label": "Alert severity",
          "type": "select",
          "required": true,
          "options": [
            "Info",
            "Warning",
            "Critical",
            "Hard stop"
          ],
          "note": "Info | Warning | Critical | Hard stop"
        },
        {
          "key": "alert_message",
          "label": "Alert message",
          "type": "textarea",
          "required": true,
          "note": "Message shown to clinician when rule fires"
        },
        {
          "key": "can_be_overridden",
          "label": "Can be overridden",
          "type": "checkbox",
          "required": true,
          "note": "Untick for hard stops that cannot be bypassed"
        },
        {
          "key": "override_requires_reason",
          "label": "Override requires reason",
          "type": "checkbox",
          "required": true,
          "note": "Tick to require documented justification"
        },
        {
          "key": "guideline_source",
          "label": "Guideline source",
          "type": "text",
          "required": false,
          "note": "Evidence source e.g. WHO, Kenya National Formulary 2023"
        }
      ]
    },
    {
      "id": "cdss_alert_override",
      "title": "CDSS Alert Override Form",
      "purpose": "Capture and save cdss alert override form data.",
      "fields": [
        {
          "key": "alert",
          "label": "Alert",
          "type": "text",
          "required": true,
          "note": "Rule that fired - shown in context"
        },
        {
          "key": "override_reason",
          "label": "Override reason",
          "type": "select",
          "required": true,
          "options": [
            "Benefit outweighs risk",
            "Alternative not available",
            "Patient specific factor",
            "Allergist reviewed"
          ],
          "note": "Benefit outweighs risk | Alternative not available | Patient specific factor | Allergist reviewed"
        },
        {
          "key": "clinical_justification",
          "label": "Clinical justification",
          "type": "textarea",
          "required": true,
          "note": "Detailed clinical reasoning for overriding the alert"
        }
      ]
    }
  ],
  "53": [
    {
      "id": "ai_alert_review",
      "title": "AI Alert Review Form",
      "purpose": "Capture and save ai alert review form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Patient flagged by AI model"
        },
        {
          "key": "risk_type",
          "label": "Risk type",
          "type": "text",
          "required": true,
          "options": [
            "Readmission",
            "Deterioration",
            "Sepsis",
            "Revenue anomaly"
          ],
          "note": "Readmission | Deterioration | Sepsis | Revenue anomaly"
        },
        {
          "key": "risk_score",
          "label": "Risk score",
          "type": "text",
          "required": true,
          "note": "AI confidence score 0-100%"
        },
        {
          "key": "contributing_factors",
          "label": "Contributing factors",
          "type": "text",
          "required": true,
          "note": "Factors the AI used to determine risk"
        },
        {
          "key": "clinician_assessment",
          "label": "Clinician assessment",
          "type": "select",
          "required": true,
          "options": [
            "Agree - will act",
            "Disagree - not at risk",
            "Uncertain"
          ],
          "note": "Agree - will act | Disagree - not at risk | Uncertain"
        },
        {
          "key": "action_planned",
          "label": "Action planned",
          "type": "textarea",
          "required": false,
          "note": "What action will be taken in response to this alert"
        },
        {
          "key": "review_notes",
          "label": "Review notes",
          "type": "text",
          "required": false,
          "note": "Any clinical notes on the AI prediction"
        }
      ]
    }
  ],
  "54": [
    {
      "id": "support_ticket",
      "title": "Support Ticket Form",
      "purpose": "Capture and save support ticket form data.",
      "fields": [
        {
          "key": "category",
          "label": "Category",
          "type": "select",
          "required": true,
          "options": [
            "IT",
            "Maintenance",
            "Biomedical",
            "Housekeeping",
            "HR",
            "Security"
          ],
          "note": "IT | Maintenance | Biomedical | Housekeeping | HR | Security"
        },
        {
          "key": "sub_category",
          "label": "Sub-category",
          "type": "select",
          "required": true,
          "options": [
            "Network",
            "Hardware",
            "Plumbing",
            "Electrical",
            "Equipment",
            "Other"
          ],
          "note": "Network | Hardware | Plumbing | Electrical | Equipment | Other"
        },
        {
          "key": "priority",
          "label": "Priority",
          "type": "select",
          "required": true,
          "options": [
            "Low",
            "Medium",
            "High",
            "Critical"
          ],
          "note": "Low | Medium | High | Critical"
        },
        {
          "key": "title",
          "label": "Title",
          "type": "text",
          "required": true,
          "note": "Short issue description - max 100 characters"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea",
          "required": true,
          "note": "Detailed description - what happened, when, impact"
        },
        {
          "key": "affected_asset",
          "label": "Affected asset",
          "type": "select",
          "required": false,
          "note": "Asset from asset register if applicable"
        },
        {
          "key": "attach_screenshot",
          "label": "Attach screenshot",
          "type": "text",
          "required": false,
          "note": "Screenshot or photo of the issue"
        }
      ]
    },
    {
      "id": "ticket_resolution",
      "title": "Ticket Resolution Form",
      "purpose": "Capture and save ticket resolution form data.",
      "fields": [
        {
          "key": "resolution_notes",
          "label": "Resolution notes",
          "type": "textarea",
          "required": true,
          "note": "What was done to resolve the issue"
        },
        {
          "key": "time_spent_hours",
          "label": "Time spent (hours)",
          "type": "number",
          "required": true,
          "note": "Total time to resolve"
        },
        {
          "key": "parts_used",
          "label": "Parts used",
          "type": "text",
          "required": false,
          "note": "Any parts or consumables used"
        },
        {
          "key": "requester_satisfaction",
          "label": "Requester satisfaction",
          "type": "text",
          "required": false,
          "note": "1-5 star rating from requester"
        }
      ]
    }
  ],
  "55": [
    {
      "id": "patient_diet_order",
      "title": "Patient Diet Order Form",
      "purpose": "Capture and save patient diet order form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from admission"
        },
        {
          "key": "diet_type",
          "label": "Diet type",
          "type": "select",
          "required": true,
          "options": [
            "Normal",
            "Diabetic",
            "Low-sodium",
            "Renal",
            "Soft",
            "Liquid",
            "NPO",
            "High-protein",
            "Vegetarian",
            "Halal",
            "Low-fat"
          ],
          "note": "Normal | Diabetic | Low-sodium | Renal | Soft | Liquid | NPO | High-protein | Vegetarian | Halal | Low-fat"
        },
        {
          "key": "texture",
          "label": "Texture",
          "type": "select",
          "required": false,
          "options": [
            "Regular",
            "Soft",
            "Minced",
            "Pureed",
            "Liquid - for dysphagia"
          ],
          "note": "Regular | Soft | Minced | Pureed | Liquid - for dysphagia"
        },
        {
          "key": "caloric_target",
          "label": "Caloric target",
          "type": "number",
          "required": false,
          "note": "Daily calorie target if prescribed by dietitian"
        },
        {
          "key": "fluid_restriction_ml",
          "label": "Fluid restriction (mL)",
          "type": "number",
          "required": false,
          "note": "Daily fluid limit if restricted"
        },
        {
          "key": "allergens_to_exclude",
          "label": "Allergens to exclude",
          "type": "checkbox",
          "required": false,
          "note": "Nuts | Gluten | Dairy | Eggs | Seafood | Soy"
        },
        {
          "key": "special_instructions",
          "label": "Special instructions",
          "type": "text",
          "required": false,
          "note": "Additional preparation notes for kitchen"
        },
        {
          "key": "start_date",
          "label": "Start date",
          "type": "date",
          "required": true,
          "note": "When this diet order begins"
        },
        {
          "key": "ordered_by",
          "label": "Ordered by",
          "type": "text",
          "required": true,
          "note": "Doctor or dietitian - auto-filled"
        }
      ]
    },
    {
      "id": "canteen_pos",
      "title": "Canteen POS Form",
      "purpose": "Capture and save canteen pos form data.",
      "fields": [
        {
          "key": "customer_type",
          "label": "Customer type",
          "type": "select",
          "required": true,
          "options": [
            "Staff",
            "Visitor",
            "Patient",
            "Other"
          ],
          "note": "Staff | Visitor | Patient | Other"
        },
        {
          "key": "staff_id",
          "label": "Staff ID",
          "type": "select",
          "required": false,
          "note": "If selling to staff - enables salary deduction option"
        },
        {
          "key": "items",
          "label": "Items",
          "type": "select",
          "required": true,
          "note": "Items selected from menu with quantities"
        },
        {
          "key": "total",
          "label": "Total",
          "type": "text",
          "required": true,
          "note": "Sum of selected items"
        },
        {
          "key": "payment_method",
          "label": "Payment method",
          "type": "select",
          "required": true,
          "options": [
            "Cash",
            "MPESA",
            "Staff salary deduction",
            "Credit"
          ],
          "note": "Cash | MPESA | Staff salary deduction | Credit"
        }
      ]
    }
  ],
  "56": [
    {
      "id": "physiotherapy_initial_assessment",
      "title": "Physiotherapy Initial Assessment Form",
      "purpose": "Capture and save physiotherapy initial assessment form data.",
      "fields": [
        {
          "key": "referral_diagnosis",
          "label": "Referral diagnosis",
          "type": "text",
          "required": true,
          "note": "From referring clinician's order"
        },
        {
          "key": "subjective",
          "label": "Subjective",
          "type": "textarea",
          "required": true,
          "note": "Patient-reported symptoms, history, functional limitations"
        },
        {
          "key": "objective_measurements",
          "label": "Objective measurements",
          "type": "text",
          "required": true,
          "options": [
            "ROM per joint",
            "Muscle strength grades",
            "Balance tests",
            "Functional scores"
          ],
          "note": "ROM per joint | Muscle strength grades | Balance tests | Functional scores"
        },
        {
          "key": "pain_score_0_10",
          "label": "Pain score (0\u201310)",
          "type": "text",
          "required": true,
          "note": "Current pain level"
        },
        {
          "key": "functional_status",
          "label": "Functional status",
          "type": "textarea",
          "required": true,
          "note": "Activities of daily living - what patient can and cannot do"
        },
        {
          "key": "barthel_index_score",
          "label": "Barthel Index score",
          "type": "text",
          "required": false,
          "note": "Functional independence measure 0-100"
        },
        {
          "key": "physiotherapy_diagnosis",
          "label": "Physiotherapy diagnosis",
          "type": "textarea",
          "required": true,
          "note": "Physiotherapist's clinical impression"
        },
        {
          "key": "treatment_goals",
          "label": "Treatment goals",
          "type": "text",
          "required": true,
          "note": "Short-term and long-term goals with measurable targets"
        },
        {
          "key": "treatment_plan",
          "label": "Treatment plan",
          "type": "textarea",
          "required": true,
          "note": "Planned interventions, modalities, and exercise programme"
        },
        {
          "key": "sessions_prescribed",
          "label": "Sessions prescribed",
          "type": "number",
          "required": true,
          "note": "Total sessions planned"
        },
        {
          "key": "frequency_per_week",
          "label": "Frequency per week",
          "type": "number",
          "required": true,
          "note": "Session frequency"
        }
      ]
    },
    {
      "id": "physiotherapy_session_record",
      "title": "Physiotherapy Session Record",
      "purpose": "Capture and save physiotherapy session record data.",
      "fields": [
        {
          "key": "session_number",
          "label": "Session number",
          "type": "text",
          "required": true,
          "note": "Sequential within this treatment episode"
        },
        {
          "key": "pain_score",
          "label": "Pain score",
          "type": "text",
          "required": true,
          "note": "Pain at start of session 0-10"
        },
        {
          "key": "treatment_given",
          "label": "Treatment given",
          "type": "text",
          "required": true,
          "options": [
            "Modalities: TENS",
            "Ultrasound",
            "Heat",
            "Ice",
            "Traction",
            "Massage - with parameters"
          ],
          "note": "Modalities: TENS | Ultrasound | Heat | Ice | Traction | Massage - with parameters"
        },
        {
          "key": "exercises",
          "label": "Exercises",
          "type": "text",
          "required": true,
          "note": "Exercises with sets, reps, resistance, and notes"
        },
        {
          "key": "patient_response",
          "label": "Patient response",
          "type": "text",
          "required": true,
          "note": "How patient tolerated treatment"
        },
        {
          "key": "progress_notes",
          "label": "Progress notes",
          "type": "textarea",
          "required": true,
          "note": "Progress toward goals - objective measurements if done"
        },
        {
          "key": "home_exercise_programme",
          "label": "Home exercise programme",
          "type": "text",
          "required": false,
          "note": "Exercises given for home between sessions"
        }
      ]
    }
  ],
  "57": [
    {
      "id": "nutritional_screening",
      "title": "Nutritional Screening Form",
      "purpose": "Capture and save nutritional screening form data.",
      "fields": [
        {
          "key": "screening_tool",
          "label": "Screening tool",
          "type": "select",
          "required": true,
          "options": [
            "MUST",
            "NRS-2002",
            "MNA",
            "STAMP"
          ],
          "note": "MUST | NRS-2002 | MNA | STAMP"
        },
        {
          "key": "weight_kg",
          "label": "Weight (kg)",
          "type": "number",
          "required": true,
          "note": "Current measured weight"
        },
        {
          "key": "height_cm",
          "label": "Height (cm)",
          "type": "number",
          "required": true,
          "note": "Measured height"
        },
        {
          "key": "bmi",
          "label": "BMI",
          "type": "text",
          "required": true,
          "note": "Auto-calculated from weight and height"
        },
        {
          "key": "usual_body_weight_kg",
          "label": "Usual body weight (kg)",
          "type": "number",
          "required": false,
          "note": "Pre-illness or usual weight"
        },
        {
          "key": "unintentional_weight_loss",
          "label": "Unintentional weight loss",
          "type": "select",
          "required": true,
          "options": [
            "None",
            "<5% in 3 months",
            "5-10%",
            ">10%"
          ],
          "note": "None | <5% in 3 months | 5-10% | >10%"
        },
        {
          "key": "appetite",
          "label": "Appetite",
          "type": "select",
          "required": true,
          "options": [
            "Good",
            "Fair",
            "Poor",
            "Absent"
          ],
          "note": "Good | Fair | Poor | Absent"
        },
        {
          "key": "disease_severity",
          "label": "Disease severity",
          "type": "select",
          "required": true,
          "options": [
            "No stress",
            "Mild",
            "Moderate",
            "Severe"
          ],
          "note": "No stress | Mild | Moderate | Severe"
        },
        {
          "key": "screening_score",
          "label": "Screening score",
          "type": "text",
          "required": true,
          "note": "Calculated risk score"
        },
        {
          "key": "risk_category",
          "label": "Risk category",
          "type": "text",
          "required": true,
          "options": [
            "Low",
            "Medium",
            "High"
          ],
          "note": "Low | Medium | High"
        }
      ]
    },
    {
      "id": "nutrition_assessment",
      "title": "Nutrition Assessment Form",
      "purpose": "Capture and save nutrition assessment form data.",
      "fields": [
        {
          "key": "24_hour_dietary_recall",
          "label": "24-hour dietary recall",
          "type": "textarea",
          "required": true,
          "note": "Everything eaten and drunk in the previous 24 hours"
        },
        {
          "key": "swallowing_status",
          "label": "Swallowing status",
          "type": "select",
          "required": true,
          "options": [
            "Normal",
            "Mild dysphagia",
            "Severe dysphagia",
            "NPO"
          ],
          "note": "Normal | Mild dysphagia | Severe dysphagia | NPO"
        },
        {
          "key": "gut_function",
          "label": "Gut function",
          "type": "select",
          "required": true,
          "options": [
            "Normal",
            "Diarrhoea",
            "Constipation",
            "Malabsorption"
          ],
          "note": "Normal | Diarrhoea | Constipation | Malabsorption"
        },
        {
          "key": "serum_albumin_g_dl",
          "label": "Serum albumin (g/dL)",
          "type": "number",
          "required": false,
          "note": "Biochemical marker of nutritional status"
        },
        {
          "key": "clinical_signs_of_malnutrition",
          "label": "Clinical signs of malnutrition",
          "type": "text",
          "required": false,
          "note": "Oedema | Muscle wasting | Hair loss | Skin changes | Angular stomatitis"
        },
        {
          "key": "energy_requirement_kcal_day",
          "label": "Energy requirement (kcal/day)",
          "type": "number",
          "required": true,
          "note": "Calculated or estimated daily energy need"
        },
        {
          "key": "protein_requirement_g_day",
          "label": "Protein requirement (g/day)",
          "type": "number",
          "required": true,
          "note": "Daily protein requirement"
        },
        {
          "key": "nutrition_diagnosis",
          "label": "Nutrition diagnosis",
          "type": "textarea",
          "required": true,
          "note": "PES statement: Problem | Etiology | Signs and symptoms"
        }
      ]
    },
    {
      "id": "nutrition_care_plan",
      "title": "Nutrition Care Plan Form",
      "purpose": "Capture and save nutrition care plan form data.",
      "fields": [
        {
          "key": "nutrition_support_type",
          "label": "Nutrition support type",
          "type": "select",
          "required": true,
          "options": [
            "Oral diet",
            "Oral supplement",
            "Enteral NG",
            "TPN",
            "Combined"
          ],
          "note": "Oral diet | Oral supplement | Enteral NG | TPN | Combined"
        },
        {
          "key": "diet_type",
          "label": "Diet type",
          "type": "select",
          "required": false,
          "options": [
            "Normal",
            "Diabetic",
            "Renal",
            "Cardiac",
            "Low-sodium",
            "Liquid",
            "Soft"
          ],
          "note": "Normal | Diabetic | Renal | Cardiac | Low-sodium | Liquid | Soft"
        },
        {
          "key": "enteral_formula",
          "label": "Enteral formula",
          "type": "text",
          "required": false,
          "note": "Brand/type of enteral feed"
        },
        {
          "key": "feed_rate_ml_hour",
          "label": "Feed rate (mL/hour)",
          "type": "number",
          "required": false,
          "note": "Enteral feed rate"
        },
        {
          "key": "total_daily_volume_ml",
          "label": "Total daily volume (mL)",
          "type": "number",
          "required": false,
          "note": "Total enteral volume target"
        },
        {
          "key": "tpn_composition",
          "label": "TPN composition",
          "type": "text",
          "required": false,
          "note": "Dextrose, amino acids, lipids, electrolytes composition"
        },
        {
          "key": "monitoring_plan",
          "label": "Monitoring plan",
          "type": "text",
          "required": true,
          "note": "Parameters to monitor - weight, glucose, electrolytes"
        },
        {
          "key": "review_date",
          "label": "Review date",
          "type": "date",
          "required": true,
          "note": "Next scheduled nutrition review"
        }
      ]
    }
  ],
  "58": [
    {
      "id": "dental_examination",
      "title": "Dental Examination Form",
      "purpose": "Capture and save dental examination form data.",
      "fields": [
        {
          "key": "notation_system",
          "label": "Notation system",
          "type": "select",
          "required": true,
          "options": [
            "FDI",
            "Universal",
            "Palmer"
          ],
          "note": "FDI | Universal | Palmer"
        },
        {
          "key": "tooth_chart",
          "label": "Tooth chart",
          "type": "text",
          "required": true,
          "note": "Visual tooth chart - click per tooth to record status and treatment needed"
        },
        {
          "key": "periodontal_probing_depths",
          "label": "Periodontal probing depths",
          "type": "text",
          "required": false,
          "note": "Pocket depths per tooth per surface"
        },
        {
          "key": "occlusion_class",
          "label": "Occlusion class",
          "type": "select",
          "required": false,
          "options": [
            "Angle Class I",
            "II",
            "III"
          ],
          "note": "Angle Class I | II | III"
        },
        {
          "key": "oral_hygiene_status",
          "label": "Oral hygiene status",
          "type": "select",
          "required": true,
          "options": [
            "Good",
            "Fair",
            "Poor"
          ],
          "note": "Good | Fair | Poor"
        },
        {
          "key": "plaque_index",
          "label": "Plaque index",
          "type": "number",
          "required": false,
          "note": "0-3 plaque index score"
        },
        {
          "key": "gingival_index",
          "label": "Gingival index",
          "type": "number",
          "required": false,
          "note": "0-3 gingival index score"
        },
        {
          "key": "chief_dental_complaint",
          "label": "Chief dental complaint",
          "type": "text",
          "required": true,
          "note": "Main reason for visit"
        },
        {
          "key": "dental_history",
          "label": "Dental history",
          "type": "textarea",
          "required": false,
          "note": "Previous dental treatment, dental anxiety level"
        },
        {
          "key": "radiographs_required",
          "label": "Radiographs required",
          "type": "checkbox",
          "required": false,
          "note": "Periapical | Bitewing | OPG | CBCT"
        }
      ]
    },
    {
      "id": "dental_treatment_record",
      "title": "Dental Treatment Record",
      "purpose": "Capture and save dental treatment record data.",
      "fields": [
        {
          "key": "tooth_number",
          "label": "Tooth number",
          "type": "select",
          "required": true,
          "note": "Specific tooth treated"
        },
        {
          "key": "tooth_surfaces",
          "label": "Tooth surfaces",
          "type": "checkbox",
          "required": false,
          "note": "Mesial | Distal | Buccal | Lingual | Occlusal | Incisal"
        },
        {
          "key": "procedure",
          "label": "Procedure",
          "type": "select",
          "required": true,
          "options": [
            "Extraction",
            "Amalgam",
            "Composite",
            "RCT",
            "Crown",
            "Scaling",
            "Other"
          ],
          "note": "Extraction | Amalgam | Composite | RCT | Crown | Scaling | Other"
        },
        {
          "key": "anaesthesia_type",
          "label": "Anaesthesia type",
          "type": "select",
          "required": true,
          "options": [
            "None",
            "Local infiltration",
            "Block",
            "Sedation",
            "General"
          ],
          "note": "None | Local infiltration | Block | Sedation | General"
        },
        {
          "key": "anaesthetic_used",
          "label": "Anaesthetic used",
          "type": "text",
          "required": false,
          "note": "Drug and volume e.g. Lignocaine 2% 1.8mL"
        },
        {
          "key": "materials_used",
          "label": "Materials used",
          "type": "text",
          "required": false,
          "note": "Restorative material and shade if applicable"
        },
        {
          "key": "complications",
          "label": "Complications",
          "type": "text",
          "required": false,
          "note": "Any procedural complications"
        },
        {
          "key": "post_op_instructions",
          "label": "Post-op instructions",
          "type": "textarea",
          "required": true,
          "note": "Care instructions given to patient"
        }
      ]
    }
  ],
  "59": [
    {
      "id": "hai_surveillance",
      "title": "HAI Surveillance Form",
      "purpose": "Capture and save hai surveillance form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from admission"
        },
        {
          "key": "hai_type",
          "label": "HAI type",
          "type": "select",
          "required": true,
          "options": [
            "SSI",
            "CAUTI",
            "CLABSI",
            "VAP",
            "CDI",
            "MRSA",
            "Other"
          ],
          "note": "SSI | CAUTI | CLABSI | VAP | CDI | MRSA | Other"
        },
        {
          "key": "diagnosis_date",
          "label": "Diagnosis date",
          "type": "date",
          "required": true,
          "note": "Date HAI was identified"
        },
        {
          "key": "implicated_device",
          "label": "Implicated device",
          "type": "select",
          "required": false,
          "options": [
            "Urinary catheter",
            "Central line",
            "Ventilator",
            "Surgical site",
            "NA"
          ],
          "note": "Urinary catheter | Central line | Ventilator | Surgical site | NA"
        },
        {
          "key": "device_insertion_date",
          "label": "Device insertion date",
          "type": "date",
          "required": false,
          "note": "For device-day calculation"
        },
        {
          "key": "causative_organism",
          "label": "Causative organism",
          "type": "text",
          "required": false,
          "note": "Organism identified on culture"
        },
        {
          "key": "is_multi_drug_resistant",
          "label": "Is multi-drug resistant",
          "type": "checkbox",
          "required": true,
          "note": "MRSA | VRE | ESBL | CRE - tick if MDR"
        },
        {
          "key": "treatment_given",
          "label": "Treatment given",
          "type": "text",
          "required": false,
          "note": "Antibiotic and other treatment"
        },
        {
          "key": "outcome",
          "label": "Outcome",
          "type": "select",
          "required": true,
          "options": [
            "Resolved",
            "Ongoing",
            "Transferred",
            "Deceased"
          ],
          "note": "Resolved | Ongoing | Transferred | Deceased"
        }
      ]
    },
    {
      "id": "cssd_sterilisation_cycle",
      "title": "CSSD Sterilisation Cycle Form",
      "purpose": "Capture and save cssd sterilisation cycle form data.",
      "fields": [
        {
          "key": "autoclave_id",
          "label": "Autoclave ID",
          "type": "select",
          "required": true,
          "note": "Specific autoclave machine"
        },
        {
          "key": "cycle_number",
          "label": "Cycle number",
          "type": "text",
          "required": true,
          "note": "Sequential machine cycle number"
        },
        {
          "key": "cycle_type",
          "label": "Cycle type",
          "type": "select",
          "required": true,
          "options": [
            "Gravity",
            "Pre-vacuum",
            "Flash",
            "ETO",
            "Plasma"
          ],
          "note": "Gravity | Pre-vacuum | Flash | ETO | Plasma"
        },
        {
          "key": "temperature_c",
          "label": "Temperature (\xB0C)",
          "type": "text",
          "required": true,
          "note": "Auto-read from machine - typically 134C"
        },
        {
          "key": "pressure_bar",
          "label": "Pressure (bar)",
          "type": "text",
          "required": true,
          "note": "Auto-read from machine"
        },
        {
          "key": "hold_time_minutes",
          "label": "Hold time (minutes)",
          "type": "text",
          "required": true,
          "note": "Time at sterilising temperature"
        },
        {
          "key": "chemical_indicator_result",
          "label": "Chemical indicator result",
          "type": "select",
          "required": true,
          "options": [
            "Pass",
            "Fail"
          ],
          "note": "Pass | Fail"
        },
        {
          "key": "bowie_dick_result",
          "label": "Bowie-Dick result",
          "type": "select",
          "required": false,
          "options": [
            "Pass",
            "Fail - for pre-vacuum cycles only"
          ],
          "note": "Pass | Fail - for pre-vacuum cycles only"
        },
        {
          "key": "biological_indicator_result",
          "label": "Biological indicator result",
          "type": "select",
          "required": false,
          "options": [
            "Pass",
            "Fail",
            "Pending - weekly spore test"
          ],
          "note": "Pass | Fail | Pending - weekly spore test"
        },
        {
          "key": "loads_in_this_cycle",
          "label": "Loads in this cycle",
          "type": "text",
          "required": true,
          "note": "Instrument trays with tray code and description"
        },
        {
          "key": "cycle_passed",
          "label": "Cycle passed",
          "type": "text",
          "required": true,
          "note": "Auto-determined from all indicator results"
        }
      ]
    },
    {
      "id": "hand_hygiene_audit",
      "title": "Hand Hygiene Audit Form",
      "purpose": "Capture and save hand hygiene audit form data.",
      "fields": [
        {
          "key": "ward",
          "label": "Ward",
          "type": "select",
          "required": true,
          "note": "Ward being audited"
        },
        {
          "key": "audit_date",
          "label": "Audit date",
          "type": "date",
          "required": true,
          "note": "Date of observation"
        },
        {
          "key": "observation_duration_min",
          "label": "Observation duration (min)",
          "type": "number",
          "required": true,
          "note": "How long observations were done"
        },
        {
          "key": "total_opportunities",
          "label": "Total opportunities",
          "type": "number",
          "required": true,
          "note": "Total hand hygiene opportunities observed"
        },
        {
          "key": "opportunities_taken",
          "label": "Opportunities taken",
          "type": "number",
          "required": true,
          "note": "Times hand hygiene was actually performed"
        },
        {
          "key": "compliance_rate",
          "label": "Compliance rate",
          "type": "text",
          "required": true,
          "note": "Calculated percentage"
        },
        {
          "key": "by_moment",
          "label": "By moment",
          "type": "text",
          "required": true,
          "note": "Compliance per WHO 5 moments"
        },
        {
          "key": "by_cadre",
          "label": "By cadre",
          "type": "text",
          "required": false,
          "options": [
            "Nurses",
            "Doctors",
            "Allied",
            "Support"
          ],
          "note": "Nurses | Doctors | Allied | Support"
        },
        {
          "key": "handrub_available",
          "label": "Handrub available",
          "type": "checkbox",
          "required": true,
          "note": "Alcohol handrub at all points of care"
        },
        {
          "key": "sinks_functional",
          "label": "Sinks functional",
          "type": "checkbox",
          "required": true,
          "note": "Hand washing sinks in working order"
        }
      ]
    }
  ],
  "60": [
    {
      "id": "chw_registration",
      "title": "CHW Registration Form",
      "purpose": "Capture and save chw registration form data.",
      "fields": [
        {
          "key": "full_name",
          "label": "Full name",
          "type": "text",
          "required": true,
          "note": "CHW full name"
        },
        {
          "key": "national_id",
          "label": "National ID",
          "type": "text",
          "required": true,
          "note": "National ID number"
        },
        {
          "key": "phone",
          "label": "Phone",
          "type": "tel",
          "required": true,
          "note": "Mobile number - primary contact"
        },
        {
          "key": "cadre",
          "label": "Cadre",
          "type": "select",
          "required": true,
          "options": [
            "CHV",
            "CHP",
            "Supervisor"
          ],
          "note": "CHV | CHP | Supervisor"
        },
        {
          "key": "assigned_village",
          "label": "Assigned village",
          "type": "text",
          "required": true,
          "note": "Village or estate assigned"
        },
        {
          "key": "sub_location",
          "label": "Sub-location",
          "type": "select",
          "required": true,
          "note": "Administrative sub-location"
        },
        {
          "key": "supervisor",
          "label": "Supervisor",
          "type": "select",
          "required": false,
          "note": "Supervising CHW or health officer"
        }
      ]
    },
    {
      "id": "household_registration",
      "title": "Household Registration Form",
      "purpose": "Capture and save household registration form data.",
      "fields": [
        {
          "key": "chw",
          "label": "CHW",
          "type": "text",
          "required": true,
          "note": "Auto-filled from login"
        },
        {
          "key": "head_of_household",
          "label": "Head of household",
          "type": "text",
          "required": true,
          "note": "Name of household head"
        },
        {
          "key": "phone",
          "label": "Phone",
          "type": "tel",
          "required": false,
          "note": "Household contact number"
        },
        {
          "key": "village",
          "label": "Village",
          "type": "text",
          "required": true,
          "note": "Village name"
        },
        {
          "key": "gps_location",
          "label": "GPS location",
          "type": "text",
          "required": false,
          "note": "Auto-capture GPS coordinates"
        },
        {
          "key": "water_source",
          "label": "Water source",
          "type": "select",
          "required": true,
          "options": [
            "Piped",
            "Borehole",
            "River",
            "Rain",
            "Vendor"
          ],
          "note": "Piped | Borehole | River | Rain | Vendor"
        },
        {
          "key": "sanitation",
          "label": "Sanitation",
          "type": "select",
          "required": true,
          "options": [
            "Flush toilet",
            "Pit latrine",
            "Open defecation"
          ],
          "note": "Flush toilet | Pit latrine | Open defecation"
        },
        {
          "key": "number_of_members",
          "label": "Number of members",
          "type": "number",
          "required": true,
          "note": "Total household members"
        }
      ]
    },
    {
      "id": "chw_home_visit",
      "title": "CHW Home Visit Form",
      "purpose": "Capture and save chw home visit form data.",
      "fields": [
        {
          "key": "household",
          "label": "Household",
          "type": "select",
          "required": true,
          "note": "Household being visited"
        },
        {
          "key": "visit_type",
          "label": "Visit type",
          "type": "select",
          "required": true,
          "options": [
            "Routine",
            "ANC follow-up",
            "PNC",
            "Immunisation",
            "Chronic disease",
            "Defaulter tracing"
          ],
          "note": "Routine | ANC follow-up | PNC | Immunisation | Chronic disease | Defaulter tracing"
        },
        {
          "key": "members_present",
          "label": "Members present",
          "type": "number",
          "required": true,
          "note": "Household members seen during visit"
        },
        {
          "key": "services_provided",
          "label": "Services provided",
          "type": "text",
          "required": true,
          "note": "Health education | Screening | Referral | Immunisation | FP counselling"
        },
        {
          "key": "findings",
          "label": "Findings",
          "type": "textarea",
          "required": true,
          "note": "Health findings during the visit"
        },
        {
          "key": "referrals_made",
          "label": "Referrals made",
          "type": "number",
          "required": false,
          "note": "Number of patients referred to facility"
        },
        {
          "key": "gps_confirmation",
          "label": "GPS confirmation",
          "type": "text",
          "required": true,
          "note": "Auto-capture to confirm location of visit"
        },
        {
          "key": "next_visit_date",
          "label": "Next visit date",
          "type": "date",
          "required": false,
          "note": "Date of next scheduled visit"
        }
      ]
    }
  ],
  "61": [
    {
      "id": "informed_consent",
      "title": "Informed Consent Form",
      "purpose": "Capture and save informed consent form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from encounter"
        },
        {
          "key": "consent_type",
          "label": "Consent type",
          "type": "select",
          "required": true,
          "options": [
            "Surgical",
            "Anaesthesia",
            "Blood transfusion",
            "HIV testing",
            "Research",
            "Data processing",
            "Photography"
          ],
          "note": "Surgical | Anaesthesia | Blood transfusion | HIV testing | Research | Data processing | Photography"
        },
        {
          "key": "consent_form_version",
          "label": "Consent form version",
          "type": "text",
          "required": true,
          "note": "Auto-selected current version"
        },
        {
          "key": "procedure_explained",
          "label": "Procedure explained",
          "type": "checkbox",
          "required": true,
          "note": "Confirm procedure was explained to patient"
        },
        {
          "key": "questions_answered",
          "label": "Questions answered",
          "type": "checkbox",
          "required": true,
          "note": "Confirm patient's questions were answered"
        },
        {
          "key": "language_of_explanation",
          "label": "Language of explanation",
          "type": "select",
          "required": true,
          "options": [
            "English",
            "Swahili",
            "Kikuyu",
            "Other"
          ],
          "note": "English | Swahili | Kikuyu | Other"
        },
        {
          "key": "patient_consents",
          "label": "Patient consents",
          "type": "select",
          "required": true,
          "options": [
            "Yes - I consent",
            "No - I refuse"
          ],
          "note": "Yes - I consent | No - I refuse"
        },
        {
          "key": "refusal_reason",
          "label": "Refusal reason",
          "type": "text",
          "required": false,
          "note": "Required if patient refuses"
        },
        {
          "key": "consented_by",
          "label": "Consented by",
          "type": "text",
          "required": true,
          "note": "Name of patient or guardian giving consent"
        },
        {
          "key": "relationship_to_patient",
          "label": "Relationship to patient",
          "type": "select",
          "required": false,
          "options": [
            "Self",
            "Parent",
            "Guardian",
            "Spouse",
            "Next of kin - if not patient"
          ],
          "note": "Self | Parent | Guardian | Spouse | Next of kin - if not patient"
        },
        {
          "key": "patient_guardian_signature",
          "label": "Patient/guardian signature",
          "type": "text",
          "required": true,
          "note": "Digital signature or thumbprint capture"
        },
        {
          "key": "witness_name",
          "label": "Witness name",
          "type": "text",
          "required": true,
          "note": "Name of witness present during consent"
        },
        {
          "key": "witness_signature",
          "label": "Witness signature",
          "type": "text",
          "required": true,
          "note": "Witness digital signature"
        },
        {
          "key": "obtained_by",
          "label": "Obtained by",
          "type": "text",
          "required": true,
          "note": "Auto-filled - clinician obtaining consent"
        }
      ]
    }
  ],
  "62": [
    {
      "id": "outgoing_referral",
      "title": "Outgoing Referral Form",
      "purpose": "Capture and save outgoing referral form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled from encounter"
        },
        {
          "key": "receiving_facility",
          "label": "Receiving facility",
          "type": "select",
          "required": true,
          "note": "Select from facility directory - searchable by name or MFL"
        },
        {
          "key": "receiving_specialist",
          "label": "Receiving specialist",
          "type": "text",
          "required": false,
          "note": "Specific doctor or department at receiving facility"
        },
        {
          "key": "specialty_required",
          "label": "Specialty required",
          "type": "select",
          "required": true,
          "note": "Specialty service being sought"
        },
        {
          "key": "urgency",
          "label": "Urgency",
          "type": "select",
          "required": true,
          "options": [
            "Routine",
            "Urgent",
            "Emergency"
          ],
          "note": "Routine | Urgent | Emergency"
        },
        {
          "key": "reason_for_referral",
          "label": "Reason for referral",
          "type": "textarea",
          "required": true,
          "note": "Clinical reason and specific questions for receiving team"
        },
        {
          "key": "clinical_summary",
          "label": "Clinical summary",
          "type": "textarea",
          "required": true,
          "note": "History, findings, investigations done, treatment given"
        },
        {
          "key": "investigations_attached",
          "label": "Investigations attached",
          "type": "checkbox",
          "required": false,
          "note": "Lab results | Imaging | ECG | Other reports"
        },
        {
          "key": "transport_mode",
          "label": "Transport mode",
          "type": "select",
          "required": true,
          "options": [
            "Self",
            "Ambulance",
            "Police",
            "Air evacuation"
          ],
          "note": "Self | Ambulance | Police | Air evacuation"
        },
        {
          "key": "accompanying_person",
          "label": "Accompanying person",
          "type": "text",
          "required": false,
          "note": "Name of person accompanying patient"
        }
      ]
    },
    {
      "id": "referral_feedback",
      "title": "Referral Feedback Form",
      "purpose": "Capture and save referral feedback form data.",
      "fields": [
        {
          "key": "referral",
          "label": "Referral",
          "type": "text",
          "required": true,
          "note": "Referral being responded to"
        },
        {
          "key": "patient_arrived",
          "label": "Patient arrived",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "arrival_date",
          "label": "Arrival date",
          "type": "date",
          "required": false,
          "note": "Date patient presented at receiving facility"
        },
        {
          "key": "assessment_findings",
          "label": "Assessment findings",
          "type": "textarea",
          "required": true,
          "note": "Specialist assessment at receiving facility"
        },
        {
          "key": "diagnosis_confirmed",
          "label": "Diagnosis confirmed",
          "type": "text",
          "required": true,
          "note": "Confirmed or revised diagnosis"
        },
        {
          "key": "treatment_given",
          "label": "Treatment given",
          "type": "text",
          "required": true,
          "note": "Interventions performed at receiving facility"
        },
        {
          "key": "outcome",
          "label": "Outcome",
          "type": "select",
          "required": true,
          "options": [
            "Admitted",
            "Treated and returned",
            "Ongoing follow-up",
            "Deceased"
          ],
          "note": "Admitted | Treated and returned | Ongoing follow-up | Deceased"
        },
        {
          "key": "patient_returned_to_referring_facility",
          "label": "Patient returned to referring facility",
          "type": "select",
          "required": false,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        }
      ]
    }
  ],
  "63": [
    {
      "id": "document_upload",
      "title": "Document Upload Form",
      "purpose": "Capture and save document upload form data.",
      "fields": [
        {
          "key": "document_type",
          "label": "Document type",
          "type": "select",
          "required": true,
          "options": [
            "Clinical",
            "Financial",
            "Legal",
            "HR",
            "Administrative",
            "Consent",
            "Referral",
            "Insurance"
          ],
          "note": "Clinical | Financial | Legal | HR | Administrative | Consent | Referral | Insurance"
        },
        {
          "key": "document_title",
          "label": "Document title",
          "type": "text",
          "required": true,
          "note": "Descriptive title"
        },
        {
          "key": "file_upload",
          "label": "File upload",
          "type": "file",
          "required": true,
          "note": "PDF, image, or Office document - max 50 MB"
        },
        {
          "key": "linked_patient",
          "label": "Linked patient",
          "type": "text",
          "required": false,
          "note": "Patient MRN if patient-related document"
        },
        {
          "key": "linked_encounter",
          "label": "Linked encounter",
          "type": "select",
          "required": false,
          "note": "Specific encounter if applicable"
        },
        {
          "key": "linked_staff",
          "label": "Linked staff",
          "type": "select",
          "required": false,
          "note": "Staff record if HR document"
        },
        {
          "key": "tags",
          "label": "Tags",
          "type": "text",
          "required": false,
          "note": "Keywords for searchability"
        },
        {
          "key": "access_level",
          "label": "Access level",
          "type": "select",
          "required": true,
          "options": [
            "Public",
            "Clinical only",
            "Restricted",
            "Confidential"
          ],
          "note": "Public | Clinical only | Restricted | Confidential"
        },
        {
          "key": "expiry_date",
          "label": "Expiry date",
          "type": "date",
          "required": false,
          "note": "For time-limited documents like insurance pre-auth letters"
        }
      ]
    }
  ],
  "64": [
    {
      "id": "notification_template",
      "title": "Notification Template Form",
      "purpose": "Capture and save notification template form data.",
      "fields": [
        {
          "key": "template_code",
          "label": "Template code",
          "type": "text",
          "required": true,
          "note": "Unique identifier e.g. APPOINTMENT_REMINDER"
        },
        {
          "key": "channel",
          "label": "Channel",
          "type": "select",
          "required": true,
          "options": [
            "SMS",
            "WhatsApp",
            "Email",
            "All"
          ],
          "note": "SMS | WhatsApp | Email | All"
        },
        {
          "key": "language",
          "label": "Language",
          "type": "select",
          "required": true,
          "options": [
            "English",
            "Swahili"
          ],
          "note": "English | Swahili"
        },
        {
          "key": "subject_line",
          "label": "Subject line",
          "type": "text",
          "required": false,
          "note": "Email subject - not needed for SMS"
        },
        {
          "key": "message_body",
          "label": "Message body",
          "type": "textarea",
          "required": true,
          "note": "Message with placeholders e.g. Dear {{patient_name}}, your appointment is on {{date}}"
        },
        {
          "key": "whatsapp_template_name",
          "label": "WhatsApp template name",
          "type": "text",
          "required": false,
          "note": "Approved WhatsApp Business API template name"
        }
      ]
    },
    {
      "id": "manual_notification",
      "title": "Manual Notification Form",
      "purpose": "Capture and save manual notification form data.",
      "fields": [
        {
          "key": "recipient",
          "label": "Recipient",
          "type": "text",
          "required": true,
          "note": "Patient or staff member to notify"
        },
        {
          "key": "channel",
          "label": "Channel",
          "type": "select",
          "required": true,
          "options": [
            "SMS",
            "WhatsApp",
            "Email"
          ],
          "note": "SMS | WhatsApp | Email"
        },
        {
          "key": "message",
          "label": "Message",
          "type": "textarea",
          "required": true,
          "note": "Custom message - or select from templates"
        },
        {
          "key": "template",
          "label": "Template",
          "type": "select",
          "required": false,
          "note": "Select a pre-approved template"
        },
        {
          "key": "send_now_or_schedule",
          "label": "Send now or schedule",
          "type": "select",
          "required": true,
          "options": [
            "Send immediately",
            "Schedule for later"
          ],
          "note": "Send immediately | Schedule for later"
        },
        {
          "key": "scheduled_time",
          "label": "Scheduled time",
          "type": "datetime-local",
          "required": false,
          "note": "If scheduling - when to send"
        }
      ]
    }
  ],
  "65": [
    {
      "id": "medical_device_registration",
      "title": "Medical Device Registration Form",
      "purpose": "Capture and save medical device registration form data.",
      "fields": [
        {
          "key": "asset",
          "label": "Asset",
          "type": "select",
          "required": true,
          "note": "Link to existing asset in facility_assets"
        },
        {
          "key": "device_class",
          "label": "Device class",
          "type": "select",
          "required": true,
          "options": [
            "Class A",
            "B",
            "C",
            "D - Kenya MDA classification"
          ],
          "note": "Class A | B | C | D - Kenya MDA classification"
        },
        {
          "key": "intended_use",
          "label": "Intended use",
          "type": "textarea",
          "required": true,
          "note": "Manufacturer's intended medical purpose"
        },
        {
          "key": "udi",
          "label": "UDI",
          "type": "text",
          "required": true,
          "note": "Unique Device Identifier - from device label"
        },
        {
          "key": "gmdn_code",
          "label": "GMDN code",
          "type": "text",
          "required": false,
          "note": "Global Medical Device Nomenclature code"
        },
        {
          "key": "risk_classification",
          "label": "Risk classification",
          "type": "select",
          "required": true,
          "options": [
            "Low",
            "Medium",
            "High",
            "Critical"
          ],
          "note": "Low | Medium | High | Critical"
        },
        {
          "key": "ppb_registration_number",
          "label": "PPB registration number",
          "type": "text",
          "required": false,
          "note": "Kenya Pharmacy and Poisons Board approval"
        },
        {
          "key": "is_single_use",
          "label": "Is single use",
          "type": "select",
          "required": true,
          "options": [
            "Yes - cannot be reprocessed",
            "No - reusable"
          ],
          "note": "Yes - cannot be reprocessed | No - reusable"
        },
        {
          "key": "max_reprocessing_cycles",
          "label": "Max reprocessing cycles",
          "type": "number",
          "required": false,
          "note": "If reusable - manufacturer limit on reprocessing"
        },
        {
          "key": "software_version",
          "label": "Software version",
          "type": "text",
          "required": false,
          "note": "Current firmware or software version"
        },
        {
          "key": "is_implantable",
          "label": "Is implantable",
          "type": "checkbox",
          "required": false,
          "note": "Tick if device is implanted in patient body"
        }
      ]
    },
    {
      "id": "calibration_record",
      "title": "Calibration Record Form",
      "purpose": "Capture and save calibration record form data.",
      "fields": [
        {
          "key": "asset",
          "label": "Asset",
          "type": "text",
          "required": true,
          "note": "Device being calibrated"
        },
        {
          "key": "calibration_type",
          "label": "Calibration type",
          "type": "select",
          "required": true,
          "options": [
            "Internal",
            "External",
            "Manufacturer",
            "NIST-traceable"
          ],
          "note": "Internal | External | Manufacturer | NIST-traceable"
        },
        {
          "key": "calibration_date",
          "label": "Calibration date",
          "type": "date",
          "required": true,
          "note": "Date performed"
        },
        {
          "key": "calibrating_technician",
          "label": "Calibrating technician",
          "type": "text",
          "required": true,
          "note": "Name of calibrating person or company"
        },
        {
          "key": "reference_standard_used",
          "label": "Reference standard used",
          "type": "text",
          "required": true,
          "note": "Traceable reference standard e.g. KEBS-certified thermometer"
        },
        {
          "key": "pre_calibration_reading",
          "label": "Pre-calibration reading",
          "type": "text",
          "required": true,
          "note": "Device reading before adjustment"
        },
        {
          "key": "post_calibration_reading",
          "label": "Post-calibration reading",
          "type": "text",
          "required": true,
          "note": "Device reading after calibration"
        },
        {
          "key": "within_tolerance",
          "label": "Within tolerance",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "adjustment_made",
          "label": "Adjustment made",
          "type": "select",
          "required": true,
          "options": [
            "Yes",
            "No"
          ],
          "note": "Yes | No"
        },
        {
          "key": "certificate_number",
          "label": "Certificate number",
          "type": "text",
          "required": false,
          "note": "Calibration certificate reference"
        },
        {
          "key": "next_calibration_due",
          "label": "Next calibration due",
          "type": "date",
          "required": true,
          "note": "Next calibration date"
        }
      ]
    }
  ],
  "66": [
    {
      "id": "migration_job_setup",
      "title": "Migration Job Setup Form",
      "purpose": "Capture and save migration job setup form data.",
      "fields": [
        {
          "key": "source_system_name",
          "label": "Source system name",
          "type": "text",
          "required": true,
          "note": "Name of the old HMIS being migrated from"
        },
        {
          "key": "source_type",
          "label": "Source type",
          "type": "select",
          "required": true,
          "options": [
            "Database",
            "CSV",
            "Excel",
            "JSON",
            "FHIR",
            "API"
          ],
          "note": "Database | CSV | Excel | JSON | FHIR | API"
        },
        {
          "key": "connection_method",
          "label": "Connection method",
          "type": "select",
          "required": true,
          "options": [
            "Direct DB connection",
            "File upload",
            "API endpoint"
          ],
          "note": "Direct DB connection | File upload | API endpoint"
        },
        {
          "key": "host_url",
          "label": "Host / URL",
          "type": "text",
          "required": false,
          "note": "Database host or API URL if direct connection"
        },
        {
          "key": "database_name",
          "label": "Database name",
          "type": "text",
          "required": false,
          "note": "Database name if direct DB connection"
        },
        {
          "key": "username",
          "label": "Username",
          "type": "text",
          "required": false,
          "note": "Read-only database username"
        },
        {
          "key": "password",
          "label": "Password",
          "type": "text",
          "required": false,
          "note": "Database password - encrypted immediately"
        },
        {
          "key": "port",
          "label": "Port",
          "type": "number",
          "required": false,
          "note": "Database port if non-default"
        },
        {
          "key": "upload_files",
          "label": "Upload files",
          "type": "file",
          "required": false,
          "note": "For CSV/Excel/JSON/FHIR file-based migration"
        },
        {
          "key": "test_connection",
          "label": "Test connection",
          "type": "text",
          "required": true,
          "note": "Verify source system is accessible before proceeding"
        }
      ]
    },
    {
      "id": "field_mapping",
      "title": "Field Mapping Form",
      "purpose": "Capture and save field mapping form data.",
      "fields": [
        {
          "key": "source_table",
          "label": "Source table",
          "type": "text",
          "required": true,
          "note": "Auto-populated from schema discovery"
        },
        {
          "key": "source_field",
          "label": "Source field",
          "type": "text",
          "required": true,
          "note": "Source field name and detected type"
        },
        {
          "key": "target_table",
          "label": "Target table",
          "type": "select",
          "required": true,
          "note": "Medilink target table"
        },
        {
          "key": "target_field",
          "label": "Target field",
          "type": "select",
          "required": true,
          "note": "Medilink target field"
        },
        {
          "key": "conflict_type",
          "label": "Conflict type",
          "type": "select",
          "required": true,
          "options": [
            "Direct match",
            "Type mismatch",
            "Source only",
            "Target only",
            "Semantic"
          ],
          "note": "Direct match | Type mismatch | Source only | Target only | Semantic"
        },
        {
          "key": "resolution",
          "label": "Resolution",
          "type": "select",
          "required": true,
          "options": [
            "Auto",
            "Manual",
            "AI assisted",
            "Custom function",
            "Discard",
            "Extend"
          ],
          "note": "Auto | Manual | AI assisted | Custom function | Discard | Extend"
        },
        {
          "key": "transform_function",
          "label": "Transform function",
          "type": "text",
          "required": false,
          "note": "Python or SQL transformation for Type 2 conflicts"
        },
        {
          "key": "lookup_table",
          "label": "Lookup table",
          "type": "text",
          "required": false,
          "note": "Value translation table for semantic conflicts e.g. 1Male, 2Female"
        }
      ]
    },
    {
      "id": "validation_report_review",
      "title": "Validation Report Review Form",
      "purpose": "Capture and save validation report review form data.",
      "fields": [
        {
          "key": "migration_job",
          "label": "Migration job",
          "type": "text",
          "required": true,
          "note": "Job being reviewed"
        },
        {
          "key": "error_record",
          "label": "Error record",
          "type": "text",
          "required": true,
          "note": "Source record with error"
        },
        {
          "key": "error_type",
          "label": "Error type",
          "type": "select",
          "required": true,
          "options": [
            "Validation",
            "Transformation",
            "Reference",
            "Duplicate",
            "Encoding"
          ],
          "note": "Validation | Transformation | Reference | Duplicate | Encoding"
        },
        {
          "key": "error_message",
          "label": "Error message",
          "type": "text",
          "required": true,
          "note": "Detailed error description"
        },
        {
          "key": "resolution_action",
          "label": "Resolution action",
          "type": "select",
          "required": true,
          "options": [
            "Fix source data",
            "Skip record",
            "Manual entry",
            "Map differently"
          ],
          "note": "Fix source data | Skip record | Manual entry | Map differently"
        },
        {
          "key": "resolution_notes",
          "label": "Resolution notes",
          "type": "text",
          "required": false,
          "note": "How this error was resolved"
        }
      ]
    },
    {
      "id": "migration_approval",
      "title": "Migration Approval Form",
      "purpose": "Capture and save migration approval form data.",
      "fields": [
        {
          "key": "migration_job",
          "label": "Migration job",
          "type": "text",
          "required": true,
          "note": "Job being approved for live migration"
        },
        {
          "key": "dry_run_summary",
          "label": "Dry run summary",
          "type": "select",
          "required": true,
          "options": [
            "Records passed",
            "Failed",
            "Skipped"
          ],
          "note": "Records passed | Failed | Skipped"
        },
        {
          "key": "snapshot_id",
          "label": "Snapshot ID",
          "type": "text",
          "required": true,
          "note": "Pre-migration database snapshot reference - for rollback"
        },
        {
          "key": "schedule_migration",
          "label": "Schedule migration",
          "type": "datetime-local",
          "required": true,
          "note": "When to run the live migration - typically overnight"
        },
        {
          "key": "migration_admin_approval",
          "label": "Migration admin approval",
          "type": "text",
          "required": true,
          "note": "Tenant migration administrator sign-off"
        },
        {
          "key": "medilink_engineer_approval",
          "label": "Medilink engineer approval",
          "type": "text",
          "required": true,
          "note": "Medilink co-approval - dual authorisation required"
        }
      ]
    }
  ],
  "67": [
    {
      "id": "incident_report",
      "title": "Incident Report Form",
      "purpose": "Capture and save incident report form data.",
      "fields": [
        {
          "key": "incident_date",
          "label": "Incident date",
          "type": "date",
          "required": true,
          "note": "Date incident occurred"
        },
        {
          "key": "incident_time",
          "label": "Incident time",
          "type": "time",
          "required": false,
          "note": "Approximate time if known"
        },
        {
          "key": "patient_involved",
          "label": "Patient involved",
          "type": "text",
          "required": false,
          "note": "Patient MRN - blank for staff-only incidents"
        },
        {
          "key": "location",
          "label": "Location",
          "type": "select",
          "required": true,
          "note": "Department or area where incident occurred"
        },
        {
          "key": "incident_type",
          "label": "Incident type",
          "type": "select",
          "required": true,
          "options": [
            "Medication error",
            "Fall",
            "Pressure injury",
            "Wrong site",
            "HAI",
            "Equipment failure",
            "Near miss",
            "Complaint"
          ],
          "note": "Medication error | Fall | Pressure injury | Wrong site | HAI | Equipment failure | Near miss | Complaint"
        },
        {
          "key": "severity",
          "label": "Severity",
          "type": "select",
          "required": true,
          "options": [
            "Near miss",
            "Minor",
            "Moderate",
            "Major",
            "Sentinel event"
          ],
          "note": "Near miss | Minor | Moderate | Major | Sentinel event"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea",
          "required": true,
          "note": "Detailed, factual account of what happened"
        },
        {
          "key": "immediate_actions_taken",
          "label": "Immediate actions taken",
          "type": "textarea",
          "required": true,
          "note": "What was done immediately after the incident"
        },
        {
          "key": "patient_outcome",
          "label": "Patient outcome",
          "type": "text",
          "required": false,
          "note": "Effect on patient if applicable"
        }
      ]
    },
    {
      "id": "root_cause_analysis_rca",
      "title": "Root Cause Analysis (RCA) Form",
      "purpose": "Capture and save root cause analysis (rca) form data.",
      "fields": [
        {
          "key": "incident",
          "label": "Incident",
          "type": "text",
          "required": true,
          "note": "Linked incident being investigated"
        },
        {
          "key": "rca_team_members",
          "label": "RCA team members",
          "type": "text",
          "required": true,
          "note": "All members of the investigation team"
        },
        {
          "key": "rca_methodology",
          "label": "RCA methodology",
          "type": "select",
          "required": true,
          "options": [
            "Fishbone",
            "5 Whys",
            "FMEA",
            "Fault tree",
            "London Protocol"
          ],
          "note": "Fishbone | 5 Whys | FMEA | Fault tree | London Protocol"
        },
        {
          "key": "event_timeline",
          "label": "Event timeline",
          "type": "text",
          "required": true,
          "note": "Chronological sequence of events - time, event, person"
        },
        {
          "key": "contributing_factors",
          "label": "Contributing factors",
          "type": "text",
          "required": true,
          "options": [
            "Per category: Patient",
            "Staff",
            "Environment",
            "Equipment",
            "Communication"
          ],
          "note": "Per category: Patient | Staff | Environment | Equipment | Communication"
        },
        {
          "key": "root_causes",
          "label": "Root causes",
          "type": "textarea",
          "required": true,
          "note": "Identified fundamental causes"
        },
        {
          "key": "recommendations",
          "label": "Recommendations",
          "type": "text",
          "required": true,
          "note": "Action, responsible person, due date, priority per recommendation"
        },
        {
          "key": "lessons_learned",
          "label": "Lessons learned",
          "type": "textarea",
          "required": true,
          "note": "Key learnings for system-wide sharing"
        }
      ]
    },
    {
      "id": "clinical_audit",
      "title": "Clinical Audit Form",
      "purpose": "Capture and save clinical audit form data.",
      "fields": [
        {
          "key": "audit_title",
          "label": "Audit title",
          "type": "text",
          "required": true,
          "note": "Name of the audit e.g. Hand Hygiene Compliance Audit"
        },
        {
          "key": "audit_topic",
          "label": "Audit topic",
          "type": "text",
          "required": true,
          "note": "Clinical area or process being audited"
        },
        {
          "key": "standard_or_criteria",
          "label": "Standard or criteria",
          "type": "textarea",
          "required": true,
          "note": "What standard is being measured against"
        },
        {
          "key": "sample_size",
          "label": "Sample size",
          "type": "number",
          "required": true,
          "note": "Number of records or observations in the audit"
        },
        {
          "key": "audit_period",
          "label": "Audit period",
          "type": "text",
          "required": true,
          "note": "Data collection period"
        },
        {
          "key": "audit_findings",
          "label": "Audit findings",
          "type": "text",
          "required": true,
          "note": "Per criterion: compliance %, numerator, denominator, notes"
        },
        {
          "key": "recommendations",
          "label": "Recommendations",
          "type": "textarea",
          "required": true,
          "note": "What needs to change based on findings"
        },
        {
          "key": "action_plan",
          "label": "Action plan",
          "type": "text",
          "required": true,
          "note": "Specific actions with owner and due date"
        },
        {
          "key": "re_audit_date",
          "label": "Re-audit date",
          "type": "date",
          "required": true,
          "note": "When to re-audit to measure improvement"
        }
      ]
    },
    {
      "id": "accreditation_checklist",
      "title": "Accreditation Checklist Form",
      "purpose": "Capture and save accreditation checklist form data.",
      "fields": [
        {
          "key": "accreditation_body",
          "label": "Accreditation body",
          "type": "select",
          "required": true,
          "options": [
            "KQMH",
            "JCI",
            "ISO 9001",
            "SafeCare",
            "WHO SARA"
          ],
          "note": "KQMH | JCI | ISO 9001 | SafeCare | WHO SARA"
        },
        {
          "key": "standard_code",
          "label": "Standard code",
          "type": "text",
          "required": true,
          "note": "Standard item code"
        },
        {
          "key": "requirement",
          "label": "Requirement",
          "type": "text",
          "required": true,
          "note": "Full standard requirement text"
        },
        {
          "key": "compliance_status",
          "label": "Compliance status",
          "type": "select",
          "required": true,
          "options": [
            "Compliant",
            "Partially compliant",
            "Non-compliant",
            "Not applicable"
          ],
          "note": "Compliant | Partially compliant | Non-compliant | Not applicable"
        },
        {
          "key": "evidence_description",
          "label": "Evidence description",
          "type": "textarea",
          "required": true,
          "note": "What evidence demonstrates compliance"
        },
        {
          "key": "evidence_documents",
          "label": "Evidence documents",
          "type": "text",
          "required": false,
          "note": "Upload supporting documents"
        },
        {
          "key": "gap_description",
          "label": "Gap description",
          "type": "textarea",
          "required": false,
          "note": "What is missing for full compliance - required if not compliant"
        },
        {
          "key": "target_compliance_date",
          "label": "Target compliance date",
          "type": "date",
          "required": false,
          "note": "When full compliance will be achieved"
        }
      ]
    }
  ],
  "68": [
    {
      "id": "growth_monitoring",
      "title": "Growth Monitoring Form",
      "purpose": "Capture and save growth monitoring form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Auto-filled - child patient"
        },
        {
          "key": "age_months",
          "label": "Age (months)",
          "type": "text",
          "required": true,
          "note": "Auto-calculated from date of birth"
        },
        {
          "key": "weight_kg",
          "label": "Weight (kg)",
          "type": "number",
          "required": true,
          "note": "Weight to 3 decimal places for infants"
        },
        {
          "key": "height_length_cm",
          "label": "Height / Length (cm)",
          "type": "number",
          "required": true,
          "note": "Recumbent length for under 2 years, standing height for 2"
        },
        {
          "key": "head_circumference_cm",
          "label": "Head circumference (cm)",
          "type": "number",
          "required": false,
          "note": "For children under 5 years"
        },
        {
          "key": "muac_cm",
          "label": "MUAC (cm)",
          "type": "number",
          "required": false,
          "note": "Mid-upper arm circumference - SAM screening"
        },
        {
          "key": "oedema_present",
          "label": "Oedema present",
          "type": "checkbox",
          "required": true,
          "note": "Bilateral pitting oedema - sign of kwashiorkor"
        },
        {
          "key": "weight_for_age_z_score",
          "label": "Weight-for-age z-score",
          "type": "text",
          "required": true,
          "note": "Auto-calculated from WHO Child Growth Standards"
        },
        {
          "key": "height_for_age_z_score",
          "label": "Height-for-age z-score",
          "type": "text",
          "required": true,
          "note": "Stunting indicator"
        },
        {
          "key": "weight_for_height_z_score",
          "label": "Weight-for-height z-score",
          "type": "text",
          "required": true,
          "note": "Wasting indicator"
        },
        {
          "key": "nutritional_status",
          "label": "Nutritional status",
          "type": "text",
          "required": true,
          "options": [
            "Normal",
            "Mild",
            "Moderate",
            "Severe malnutrition",
            "Overweight"
          ],
          "note": "Normal | Mild | Moderate | Severe malnutrition | Overweight"
        }
      ]
    },
    {
      "id": "immunisation_record",
      "title": "Immunisation Record Form",
      "purpose": "Capture and save immunisation record form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Child patient - auto-filled"
        },
        {
          "key": "vaccine",
          "label": "Vaccine",
          "type": "select",
          "required": true,
          "options": [
            "BCG",
            "OPV0",
            "HepB birth",
            "Penta",
            "PCV",
            "Rota",
            "MR",
            "Yellow Fever",
            "Others"
          ],
          "note": "BCG | OPV0 | HepB birth | Penta | PCV | Rota | MR | Yellow Fever | Others"
        },
        {
          "key": "dose_number",
          "label": "Dose number",
          "type": "select",
          "required": true,
          "options": [
            "Dose 1",
            "2",
            "3",
            "Booster per Kenya EPI schedule"
          ],
          "note": "Dose 1 | 2 | 3 | Booster per Kenya EPI schedule"
        },
        {
          "key": "date_administered",
          "label": "Date administered",
          "type": "date",
          "required": true,
          "note": "Date vaccine was given"
        },
        {
          "key": "batch_number",
          "label": "Batch number",
          "type": "text",
          "required": true,
          "note": "Vaccine batch for traceability"
        },
        {
          "key": "expiry_date",
          "label": "Expiry date",
          "type": "date",
          "required": true,
          "note": "Vaccine vial expiry date"
        },
        {
          "key": "administration_site",
          "label": "Administration site",
          "type": "select",
          "required": true,
          "options": [
            "Left deltoid",
            "Right anterolateral thigh",
            "Oral"
          ],
          "note": "Left deltoid | Right anterolateral thigh | Oral"
        },
        {
          "key": "route",
          "label": "Route",
          "type": "select",
          "required": true,
          "options": [
            "IM",
            "SC",
            "ID",
            "Oral",
            "Intranasal"
          ],
          "note": "IM | SC | ID | Oral | Intranasal"
        },
        {
          "key": "administered_by",
          "label": "Administered by",
          "type": "text",
          "required": true,
          "note": "Auto-filled - vaccinating nurse"
        },
        {
          "key": "adverse_reaction_noted",
          "label": "Adverse reaction noted",
          "type": "text",
          "required": false,
          "note": "Any immediate adverse events observed"
        }
      ]
    },
    {
      "id": "imci_assessment",
      "title": "IMCI Assessment Form",
      "purpose": "Capture and save imci assessment form data.",
      "fields": [
        {
          "key": "age_of_child",
          "label": "Age of child",
          "type": "text",
          "required": true,
          "note": "Auto-calculated - IMCI applies to 2 months to 5 years"
        },
        {
          "key": "danger_signs",
          "label": "Danger signs",
          "type": "text",
          "required": true,
          "note": "Cannot feed | Vomits everything | Convulsions | Lethargic/unconscious"
        },
        {
          "key": "main_symptoms",
          "label": "Main symptoms",
          "type": "text",
          "required": true,
          "note": "Cough | Diarrhoea | Fever | Ear problem | Malnutrition/anaemia"
        },
        {
          "key": "cough_duration_days",
          "label": "Cough duration (days)",
          "type": "number",
          "required": false,
          "note": "If cough present"
        },
        {
          "key": "diarrhoea_duration_days",
          "label": "Diarrhoea duration (days)",
          "type": "number",
          "required": false,
          "note": "If diarrhoea present"
        },
        {
          "key": "fever_duration_days",
          "label": "Fever duration (days)",
          "type": "number",
          "required": false,
          "note": "If fever present"
        },
        {
          "key": "malaria_rdt_result",
          "label": "Malaria RDT result",
          "type": "select",
          "required": false,
          "options": [
            "Positive",
            "Negative",
            "Not done"
          ],
          "note": "Positive | Negative | Not done"
        },
        {
          "key": "imci_classification",
          "label": "IMCI classification",
          "type": "text",
          "required": true,
          "note": "IMCI disease classification based on findings"
        },
        {
          "key": "treatment",
          "label": "Treatment",
          "type": "text",
          "required": true,
          "note": "IMCI standard treatment per classification"
        }
      ]
    }
  ],
  "69": [
    {
      "id": "home_care_plan",
      "title": "Home Care Plan Form",
      "purpose": "Capture and save home care plan form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Discharged patient - auto-filled"
        },
        {
          "key": "linked_discharge_summary",
          "label": "Linked discharge summary",
          "type": "text",
          "required": false,
          "note": "Auto-linked from discharge"
        },
        {
          "key": "assigned_nurse",
          "label": "Assigned nurse",
          "type": "select",
          "required": true,
          "note": "Primary home care nurse"
        },
        {
          "key": "start_date",
          "label": "Start date",
          "type": "date",
          "required": true,
          "note": "Home care commencement date"
        },
        {
          "key": "services_required",
          "label": "Services required",
          "type": "text",
          "required": true,
          "note": "Wound care | Medication | Physiotherapy | Palliative | Monitoring | Dialysis"
        },
        {
          "key": "visit_frequency",
          "label": "Visit frequency",
          "type": "select",
          "required": true,
          "options": [
            "Daily",
            "Alternate days",
            "Twice weekly",
            "Weekly"
          ],
          "note": "Daily | Alternate days | Twice weekly | Weekly"
        },
        {
          "key": "equipment_to_provide",
          "label": "Equipment to provide",
          "type": "text",
          "required": false,
          "note": "Equipment name, delivery date, return date"
        },
        {
          "key": "goals",
          "label": "Goals",
          "type": "textarea",
          "required": true,
          "note": "Recovery targets and measurable outcomes"
        },
        {
          "key": "emergency_escalation_plan",
          "label": "Emergency escalation plan",
          "type": "textarea",
          "required": true,
          "note": "Criteria for calling for help and contact numbers"
        }
      ]
    },
    {
      "id": "home_visit_record",
      "title": "Home Visit Record Form",
      "purpose": "Capture and save home visit record form data.",
      "fields": [
        {
          "key": "care_plan",
          "label": "Care plan",
          "type": "text",
          "required": true,
          "note": "Auto-linked plan"
        },
        {
          "key": "visit_date",
          "label": "Visit date",
          "type": "date",
          "required": true,
          "note": "Date of visit"
        },
        {
          "key": "gps_location",
          "label": "GPS location",
          "type": "text",
          "required": true,
          "note": "Auto-capture GPS at visit - confirms home location"
        },
        {
          "key": "visit_start_time",
          "label": "Visit start time",
          "type": "time",
          "required": true,
          "note": "Arrival time"
        },
        {
          "key": "visit_end_time",
          "label": "Visit end time",
          "type": "time",
          "required": true,
          "note": "Departure time"
        },
        {
          "key": "vital_signs",
          "label": "Vital signs",
          "type": "text",
          "required": true,
          "options": [
            "BP",
            "HR",
            "Temp",
            "SpO2",
            "Weight"
          ],
          "note": "BP | HR | Temp | SpO2 | Weight"
        },
        {
          "key": "clinical_findings",
          "label": "Clinical findings",
          "type": "textarea",
          "required": true,
          "note": "Assessment findings"
        },
        {
          "key": "interventions_performed",
          "label": "Interventions performed",
          "type": "textarea",
          "required": true,
          "note": "Care activities done - wound care, injections, monitoring"
        },
        {
          "key": "medications_given",
          "label": "Medications given",
          "type": "text",
          "required": false,
          "note": "Drugs administered during visit"
        },
        {
          "key": "patient_concerns",
          "label": "Patient concerns",
          "type": "text",
          "required": false,
          "note": "Issues raised by patient or caregiver"
        },
        {
          "key": "escalation_required",
          "label": "Escalation required",
          "type": "text",
          "required": true,
          "options": [
            "Yes - needs hospital",
            "No - continue at home"
          ],
          "note": "Yes - needs hospital | No - continue at home"
        },
        {
          "key": "escalation_reason",
          "label": "Escalation reason",
          "type": "text",
          "required": false,
          "note": "Clinical reason if escalation needed"
        }
      ]
    }
  ],
  "70": [
    {
      "id": "research_protocol_registration",
      "title": "Research Protocol Registration Form",
      "purpose": "Capture and save research protocol registration form data.",
      "fields": [
        {
          "key": "protocol_number",
          "label": "Protocol number",
          "type": "text",
          "required": true,
          "note": "Unique protocol identifier"
        },
        {
          "key": "full_title",
          "label": "Full title",
          "type": "textarea",
          "required": true,
          "note": "Complete protocol title"
        },
        {
          "key": "short_title",
          "label": "Short title",
          "type": "text",
          "required": true,
          "note": "Abbreviated title for display"
        },
        {
          "key": "study_type",
          "label": "Study type",
          "type": "select",
          "required": true,
          "options": [
            "Interventional",
            "Observational",
            "Diagnostic",
            "Registry",
            "Survey"
          ],
          "note": "Interventional | Observational | Diagnostic | Registry | Survey"
        },
        {
          "key": "phase",
          "label": "Phase",
          "type": "select",
          "required": false,
          "options": [
            "I",
            "II",
            "III",
            "IV",
            "Not applicable - for clinical trials"
          ],
          "note": "I | II | III | IV | Not applicable - for clinical trials"
        },
        {
          "key": "sponsor",
          "label": "Sponsor",
          "type": "text",
          "required": true,
          "note": "Funding organisation or sponsor"
        },
        {
          "key": "principal_investigator",
          "label": "Principal investigator",
          "type": "select",
          "required": true,
          "note": "Select from qualified staff"
        },
        {
          "key": "irb_approval_number",
          "label": "IRB approval number",
          "type": "text",
          "required": true,
          "note": "Ethics committee approval reference"
        },
        {
          "key": "irb_approval_date",
          "label": "IRB approval date",
          "type": "date",
          "required": true,
          "note": "Date ethics approval was granted"
        },
        {
          "key": "irb_expiry_date",
          "label": "IRB expiry date",
          "type": "date",
          "required": true,
          "note": "Ethics approval expiry - system sends renewal alerts"
        },
        {
          "key": "target_enrolment",
          "label": "Target enrolment",
          "type": "number",
          "required": true,
          "note": "Number of participants to recruit"
        },
        {
          "key": "inclusion_criteria",
          "label": "Inclusion criteria",
          "type": "textarea",
          "required": true,
          "note": "Who may participate"
        },
        {
          "key": "exclusion_criteria",
          "label": "Exclusion criteria",
          "type": "textarea",
          "required": true,
          "note": "Who may not participate"
        }
      ]
    },
    {
      "id": "patient_enrolment",
      "title": "Patient Enrolment Form",
      "purpose": "Capture and save patient enrolment form data.",
      "fields": [
        {
          "key": "patient",
          "label": "Patient",
          "type": "text",
          "required": true,
          "note": "Patient MRN - check inclusion/exclusion criteria"
        },
        {
          "key": "protocol",
          "label": "Protocol",
          "type": "text",
          "required": true,
          "note": "Study being enrolled into"
        },
        {
          "key": "screen_date",
          "label": "Screen date",
          "type": "date",
          "required": true,
          "note": "Date screening was performed"
        },
        {
          "key": "screening_passed",
          "label": "Screening passed",
          "type": "text",
          "required": true,
          "options": [
            "Yes - enrol",
            "No - screen failure"
          ],
          "note": "Yes - enrol | No - screen failure"
        },
        {
          "key": "screen_failure_reason",
          "label": "Screen failure reason",
          "type": "text",
          "required": false,
          "note": "If failed - which criterion was not met"
        },
        {
          "key": "consent_record",
          "label": "Consent record",
          "type": "text",
          "required": true,
          "note": "Research consent must be recorded first"
        },
        {
          "key": "study_arm",
          "label": "Study arm",
          "type": "select",
          "required": false,
          "options": [
            "Treatment",
            "Placebo",
            "Control - for randomised trials"
          ],
          "note": "Treatment | Placebo | Control - for randomised trials"
        },
        {
          "key": "enrolment_date",
          "label": "Enrolment date",
          "type": "date",
          "required": true,
          "note": "Date patient officially enrolled"
        }
      ]
    },
    {
      "id": "adverse_event_report",
      "title": "Adverse Event Report Form",
      "purpose": "Capture and save adverse event report form data.",
      "fields": [
        {
          "key": "participant",
          "label": "Participant",
          "type": "text",
          "required": true,
          "note": "Study participant"
        },
        {
          "key": "ae_description",
          "label": "AE description",
          "type": "textarea",
          "required": true,
          "note": "Detailed description of adverse event"
        },
        {
          "key": "onset_date",
          "label": "Onset date",
          "type": "date",
          "required": true,
          "note": "When the AE began"
        },
        {
          "key": "ctcae_grade",
          "label": "CTCAE grade",
          "type": "select",
          "required": true,
          "options": [
            "Grade 1 (mild)",
            "2",
            "3",
            "4",
            "5 (death)"
          ],
          "note": "Grade 1 (mild) | 2 | 3 | 4 | 5 (death)"
        },
        {
          "key": "is_serious",
          "label": "Is serious",
          "type": "text",
          "required": true,
          "options": [
            "Yes (SAE)",
            "No (AE) - serious = hospitalisation, life-threatening, death, disability"
          ],
          "note": "Yes (SAE) | No (AE) - serious = hospitalisation, life-threatening, death, disability"
        },
        {
          "key": "sae_criteria_met",
          "label": "SAE criteria met",
          "type": "text",
          "required": false,
          "note": "Death | Life-threatening | Hospitalisation | Disability | Congenital"
        },
        {
          "key": "relatedness_to_study",
          "label": "Relatedness to study",
          "type": "select",
          "required": true,
          "options": [
            "Unrelated",
            "Unlikely",
            "Possible",
            "Probable",
            "Definite"
          ],
          "note": "Unrelated | Unlikely | Possible | Probable | Definite"
        },
        {
          "key": "action_taken",
          "label": "Action taken",
          "type": "select",
          "required": true,
          "options": [
            "None",
            "Dose reduced",
            "Drug stopped",
            "Treated symptomatically"
          ],
          "note": "None | Dose reduced | Drug stopped | Treated symptomatically"
        },
        {
          "key": "outcome",
          "label": "Outcome",
          "type": "select",
          "required": true,
          "options": [
            "Resolved",
            "Resolving",
            "Not resolved",
            "Fatal",
            "Unknown"
          ],
          "note": "Resolved | Resolving | Not resolved | Fatal | Unknown"
        },
        {
          "key": "reported_to_sponsor",
          "label": "Reported to sponsor",
          "type": "datetime",
          "required": false,
          "note": "When SAE was reported to study sponsor - required within 24h for SAEs"
        }
      ]
    }
  ]
};
var GENERATED_WORKFLOW_MODULES = [
  {
    "id": 48,
    "name": "Ambulance",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Ambulance records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "dispatch",
        "title": "Dispatch Form",
        "purpose": "Capture and save dispatch form data.",
        "fields": [
          {
            "key": "call_received_time",
            "label": "Call received time",
            "type": "datetime-local",
            "required": true,
            "note": "Exact time emergency call was received"
          },
          {
            "key": "caller_name",
            "label": "Caller name",
            "type": "text",
            "required": false,
            "note": "Name of person who called"
          },
          {
            "key": "caller_phone",
            "label": "Caller phone",
            "type": "tel",
            "required": true,
            "note": "Phone number of caller"
          },
          {
            "key": "scene_address",
            "label": "Scene address",
            "type": "text",
            "required": true,
            "note": "Location of emergency - as specific as possible"
          },
          {
            "key": "gps_coordinates",
            "label": "GPS coordinates",
            "type": "text",
            "required": false,
            "note": "Auto-capture GPS from caller or map pin"
          },
          {
            "key": "call_type",
            "label": "Call type",
            "type": "select",
            "required": true,
            "options": [
              "Medical",
              "Trauma",
              "Obstetric",
              "Paediatric",
              "Cardiac",
              "Psychiatric",
              "Fire",
              "RTA"
            ],
            "note": "Medical | Trauma | Obstetric | Paediatric | Cardiac | Psychiatric | Fire | RTA"
          },
          {
            "key": "patient_condition",
            "label": "Patient condition",
            "type": "text",
            "required": false,
            "note": "Brief patient status from caller"
          },
          {
            "key": "ambulance_assigned",
            "label": "Ambulance assigned",
            "type": "select",
            "required": true,
            "note": "Vehicle to dispatch"
          },
          {
            "key": "crew_assigned",
            "label": "Crew assigned",
            "type": "select",
            "required": true,
            "note": "Paramedic team for this call"
          },
          {
            "key": "dispatch_time",
            "label": "Dispatch time",
            "type": "datetime-local",
            "required": true,
            "note": "Time ambulance was dispatched"
          }
        ]
      },
      {
        "id": "scene_report",
        "title": "Scene Report Form",
        "purpose": "Capture and save scene report form data.",
        "fields": [
          {
            "key": "en_route_time",
            "label": "En route time",
            "type": "time",
            "required": true,
            "note": "Time vehicle started moving"
          },
          {
            "key": "scene_arrival_time",
            "label": "Scene arrival time",
            "type": "time",
            "required": true,
            "note": "Time vehicle arrived at scene"
          },
          {
            "key": "patient_found",
            "label": "Patient found",
            "type": "select",
            "required": true,
            "options": [
              "Yes",
              "No",
              "Deceased at scene"
            ],
            "note": "Yes | No | Deceased at scene"
          },
          {
            "key": "patient_name",
            "label": "Patient name",
            "type": "text",
            "required": false,
            "note": "Patient name if obtainable"
          },
          {
            "key": "age_estimate",
            "label": "Age estimate",
            "type": "text",
            "required": false,
            "note": "Estimated age if ID not available"
          },
          {
            "key": "scene_assessment",
            "label": "Scene assessment",
            "type": "textarea",
            "required": true,
            "note": "Scene safety, mechanism, patient condition"
          },
          {
            "key": "vital_signs_at_scene",
            "label": "Vital signs at scene",
            "type": "text",
            "required": true,
            "note": "BP, HR, RR, SpO2, GCS, Temp"
          },
          {
            "key": "pre_hospital_interventions",
            "label": "Pre-hospital interventions",
            "type": "textarea",
            "required": true,
            "note": "Airway management, IV access, drugs given, immobilisation"
          },
          {
            "key": "departed_scene_time",
            "label": "Departed scene time",
            "type": "time",
            "required": true,
            "note": "Time vehicle left scene"
          },
          {
            "key": "hospital_arrival_time",
            "label": "Hospital arrival time",
            "type": "time",
            "required": true,
            "note": "Time patient arrived at hospital"
          },
          {
            "key": "handover_to",
            "label": "Handover to",
            "type": "text",
            "required": true,
            "note": "Name of receiving clinician"
          },
          {
            "key": "handover_notes",
            "label": "Handover notes",
            "type": "textarea",
            "required": true,
            "note": "Verbal handover content documented"
          }
        ]
      },
      {
        "id": "fleet_maintenance_record",
        "title": "Fleet Maintenance Record",
        "purpose": "Capture and save fleet maintenance record data.",
        "fields": [
          {
            "key": "ambulance",
            "label": "Ambulance",
            "type": "select",
            "required": true,
            "note": "Vehicle registration"
          },
          {
            "key": "maintenance_type",
            "label": "Maintenance type",
            "type": "select",
            "required": true,
            "options": [
              "Preventive",
              "Corrective",
              "Inspection"
            ],
            "note": "Preventive | Corrective | Inspection"
          },
          {
            "key": "service_date",
            "label": "Service date",
            "type": "date",
            "required": true,
            "note": "Date of service"
          },
          {
            "key": "mileage",
            "label": "Mileage",
            "type": "number",
            "required": true,
            "note": "Odometer reading at service"
          },
          {
            "key": "work_performed",
            "label": "Work performed",
            "type": "textarea",
            "required": true,
            "note": "Description of maintenance work done"
          },
          {
            "key": "parts_replaced",
            "label": "Parts replaced",
            "type": "text",
            "required": false,
            "note": "Parts or consumables replaced"
          },
          {
            "key": "cost_kes",
            "label": "Cost (KES)",
            "type": "number",
            "required": false,
            "note": "Total maintenance cost"
          },
          {
            "key": "next_service_due",
            "label": "Next service due",
            "type": "date",
            "required": true,
            "note": "Next scheduled maintenance date"
          },
          {
            "key": "serviced_by",
            "label": "Serviced by",
            "type": "text",
            "required": true,
            "note": "Mechanic or garage name"
          }
        ]
      }
    ]
  },
  {
    "id": 49,
    "name": "Pharmacy POS",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Pharmacy POS records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "retail_sale",
        "title": "Retail Sale Form",
        "purpose": "Capture and save retail sale form data.",
        "fields": [
          {
            "key": "customer_type",
            "label": "Customer type",
            "type": "select",
            "required": true,
            "options": [
              "Patient",
              "Visitor",
              "Staff",
              "Walk-in"
            ],
            "note": "Patient | Visitor | Staff | Walk-in"
          },
          {
            "key": "patient_mrn",
            "label": "Patient MRN",
            "type": "text",
            "required": false,
            "note": "If selling to registered patient"
          },
          {
            "key": "drug_item",
            "label": "Drug / item",
            "type": "text",
            "required": true,
            "note": "Search from formulary or OTC list"
          },
          {
            "key": "quantity",
            "label": "Quantity",
            "type": "number",
            "required": true,
            "note": "Number of units to sell"
          },
          {
            "key": "unit_price",
            "label": "Unit price",
            "type": "text",
            "required": true,
            "note": "Auto-filled from formulary selling price"
          },
          {
            "key": "payment_method",
            "label": "Payment method",
            "type": "select",
            "required": true,
            "options": [
              "Cash",
              "MPESA",
              "Card",
              "Staff deduction"
            ],
            "note": "Cash | MPESA | Card | Staff deduction"
          },
          {
            "key": "mpesa_reference",
            "label": "MPESA reference",
            "type": "text",
            "required": false,
            "note": "M-Pesa transaction code if MPESA payment"
          },
          {
            "key": "print_receipt",
            "label": "Print receipt",
            "type": "checkbox",
            "required": true,
            "note": "Auto-selected - generates receipt on confirm"
          }
        ]
      }
    ]
  },
  {
    "id": 50,
    "name": "NICU",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture NICU records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "nicu_admission",
        "title": "NICU Admission Form",
        "purpose": "Capture and save nicu admission form data.",
        "fields": [
          {
            "key": "baby_patient",
            "label": "Baby patient",
            "type": "text",
            "required": true,
            "note": "Auto-filled from newborn registration"
          },
          {
            "key": "mother_patient",
            "label": "Mother patient",
            "type": "text",
            "required": true,
            "note": "Auto-filled from delivery record"
          },
          {
            "key": "gestational_age",
            "label": "Gestational age",
            "type": "number",
            "required": true,
            "note": "Gestational age in weeks at birth"
          },
          {
            "key": "birth_weight_grams",
            "label": "Birth weight (grams)",
            "type": "number",
            "required": true,
            "note": "Birth weight"
          },
          {
            "key": "apgar_scores",
            "label": "APGAR scores",
            "type": "text",
            "required": true,
            "note": "Auto-filled from delivery record"
          },
          {
            "key": "admission_diagnosis",
            "label": "Admission diagnosis",
            "type": "text",
            "required": true,
            "note": "Primary reason for NICU admission"
          },
          {
            "key": "admission_source",
            "label": "Admission source",
            "type": "select",
            "required": true,
            "options": [
              "Delivery room",
              "Ward",
              "Emergency",
              "Transfer"
            ],
            "note": "Delivery room | Ward | Emergency | Transfer"
          },
          {
            "key": "incubator_assigned",
            "label": "Incubator assigned",
            "type": "select",
            "required": true,
            "note": "Select available incubator"
          },
          {
            "key": "code_status",
            "label": "Code status",
            "type": "select",
            "required": true,
            "options": [
              "Full resuscitation",
              "Comfort care",
              "DNR"
            ],
            "note": "Full resuscitation | Comfort care | DNR"
          },
          {
            "key": "consent_obtained",
            "label": "Consent obtained",
            "type": "checkbox",
            "required": true,
            "note": "Parent/guardian consent for NICU care"
          }
        ]
      },
      {
        "id": "nicu_daily_record",
        "title": "NICU Daily Record Form",
        "purpose": "Capture and save nicu daily record form data.",
        "fields": [
          {
            "key": "day_of_life",
            "label": "Day of life",
            "type": "text",
            "required": true,
            "note": "Auto-calculated from birth date"
          },
          {
            "key": "weight_grams",
            "label": "Weight (grams)",
            "type": "number",
            "required": true,
            "note": "Daily weight - expected trajectory tracked"
          },
          {
            "key": "temperature_c",
            "label": "Temperature (\xB0C)",
            "type": "number",
            "required": true,
            "note": "Axillary temperature"
          },
          {
            "key": "incubator_temperature",
            "label": "Incubator temperature",
            "type": "number",
            "required": true,
            "note": "Set temperature of incubator"
          },
          {
            "key": "incubator_humidity",
            "label": "Incubator humidity (%)",
            "type": "number",
            "required": false,
            "note": "Relative humidity set in incubator"
          },
          {
            "key": "respiratory_support",
            "label": "Respiratory support",
            "type": "select",
            "required": true,
            "options": [
              "None",
              "Oxygen",
              "CPAP",
              "HFNC",
              "Ventilator"
            ],
            "note": "None | Oxygen | CPAP | HFNC | Ventilator"
          },
          {
            "key": "fio2",
            "label": "FiO2 (%)",
            "type": "number",
            "required": false,
            "note": "Oxygen concentration if on support"
          },
          {
            "key": "spo2",
            "label": "SpO2 (%)",
            "type": "number",
            "required": true,
            "note": "Target 90-95% for premature babies"
          },
          {
            "key": "phototherapy",
            "label": "Phototherapy",
            "type": "checkbox",
            "required": true,
            "note": "Tick if phototherapy active"
          },
          {
            "key": "phototherapy_hours_today",
            "label": "Phototherapy hours today",
            "type": "number",
            "required": false,
            "note": "Hours under phototherapy this day"
          },
          {
            "key": "bilirubin_mol_l",
            "label": "Bilirubin (\xB5mol/L)",
            "type": "number",
            "required": false,
            "note": "Total serum bilirubin"
          },
          {
            "key": "feeding_type",
            "label": "Feeding type",
            "type": "select",
            "required": true,
            "options": [
              "Breast milk",
              "Formula",
              "Donor milk",
              "NPO"
            ],
            "note": "Breast milk | Formula | Donor milk | NPO"
          },
          {
            "key": "feed_volume_ml_kg_day",
            "label": "Feed volume (mL/kg/day)",
            "type": "number",
            "required": true,
            "note": "Total daily feed volume"
          },
          {
            "key": "iv_fluid_rate_ml_kg_day",
            "label": "IV fluid rate (mL/kg/day)",
            "type": "number",
            "required": false,
            "note": "IV maintenance fluid rate"
          },
          {
            "key": "kangaroo_care_hours",
            "label": "Kangaroo care hours",
            "type": "number",
            "required": false,
            "note": "Hours of skin-to-skin care today"
          },
          {
            "key": "antibiotics",
            "label": "Antibiotics",
            "type": "text",
            "required": false,
            "note": "Current antibiotic drugs and day of treatment"
          },
          {
            "key": "assessment_notes",
            "label": "Assessment notes",
            "type": "textarea",
            "required": true,
            "note": "Daily clinical assessment narrative"
          }
        ]
      }
    ]
  },
  {
    "id": 51,
    "name": "Mortuary",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Mortuary records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "body_reception",
        "title": "Body Reception Form",
        "purpose": "Capture and save body reception form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": false,
            "note": "Link to patient MRN if known"
          },
          {
            "key": "body_received_from",
            "label": "Body received from",
            "type": "select",
            "required": true,
            "options": [
              "Inpatient ward",
              "Emergency",
              "Theatre",
              "Home",
              "Scene",
              "Police",
              "Coroner"
            ],
            "note": "Inpatient ward | Emergency | Theatre | Home | Scene | Police | Coroner"
          },
          {
            "key": "received_at_time",
            "label": "Received at time",
            "type": "datetime",
            "required": true,
            "note": "Time body arrived in mortuary"
          },
          {
            "key": "sex",
            "label": "Sex",
            "type": "select",
            "required": true,
            "options": [
              "Male",
              "Female",
              "Unknown"
            ],
            "note": "Male | Female | Unknown"
          },
          {
            "key": "approximate_age",
            "label": "Approximate age",
            "type": "text",
            "required": false,
            "note": "Estimated age if identity not confirmed"
          },
          {
            "key": "body_condition",
            "label": "Body condition",
            "type": "select",
            "required": true,
            "options": [
              "Fresh",
              "Early decomposition",
              "Advanced decomposition",
              "Embalmed"
            ],
            "note": "Fresh | Early decomposition | Advanced decomposition | Embalmed"
          },
          {
            "key": "identifying_features",
            "label": "Identifying features",
            "type": "textarea",
            "required": false,
            "note": "Physical description for identification"
          },
          {
            "key": "compartment_assigned",
            "label": "Compartment assigned",
            "type": "select",
            "required": true,
            "note": "Cold storage compartment number"
          },
          {
            "key": "police_case",
            "label": "Police case",
            "type": "checkbox",
            "required": true,
            "note": "Tick if death involves police investigation"
          },
          {
            "key": "police_reference",
            "label": "Police reference",
            "type": "text",
            "required": false,
            "note": "OB number or case reference"
          },
          {
            "key": "accompanying_documentation",
            "label": "Accompanying documentation",
            "type": "text",
            "required": true,
            "note": "Death notification | Medical certificate | Police release"
          }
        ]
      },
      {
        "id": "death_certificate",
        "title": "Death Certificate Form",
        "purpose": "Capture and save death certificate form data.",
        "fields": [
          {
            "key": "deceased_name",
            "label": "Deceased name",
            "type": "text",
            "required": true,
            "note": "Full legal name"
          },
          {
            "key": "date_of_death",
            "label": "Date of death",
            "type": "date",
            "required": true,
            "note": "Certified date of death"
          },
          {
            "key": "time_of_death",
            "label": "Time of death",
            "type": "time",
            "required": false,
            "note": "Time if known"
          },
          {
            "key": "place_of_death",
            "label": "Place of death",
            "type": "text",
            "required": true,
            "note": "Hospital name and ward or location"
          },
          {
            "key": "cause_ia_immediate_cause",
            "label": "Cause Ia \u2014 Immediate cause",
            "type": "text",
            "required": true,
            "note": "Disease directly causing death"
          },
          {
            "key": "cause_ib_antecedent_cause",
            "label": "Cause Ib \u2014 Antecedent cause",
            "type": "text",
            "required": false,
            "note": "Disease leading to immediate cause"
          },
          {
            "key": "cause_ic_underlying_cause",
            "label": "Cause Ic \u2014 Underlying cause",
            "type": "text",
            "required": false,
            "note": "Disease leading to Ib"
          },
          {
            "key": "cause_ii_contributing_conditions",
            "label": "Cause II \u2014 Contributing conditions",
            "type": "text",
            "required": false,
            "note": "Other conditions contributing to death"
          },
          {
            "key": "icd_10_code",
            "label": "ICD-10 code",
            "type": "text",
            "required": true,
            "note": "Code for underlying cause of death"
          },
          {
            "key": "manner_of_death",
            "label": "Manner of death",
            "type": "select",
            "required": true,
            "options": [
              "Natural",
              "Accident",
              "Homicide",
              "Suicide",
              "Undetermined"
            ],
            "note": "Natural | Accident | Homicide | Suicide | Undetermined"
          },
          {
            "key": "post_mortem_performed",
            "label": "Post-mortem performed",
            "type": "text",
            "required": true,
            "options": [
              "Yes",
              "No"
            ],
            "note": "Yes | No"
          },
          {
            "key": "certifying_doctor",
            "label": "Certifying doctor",
            "type": "text",
            "required": true,
            "note": "Auto-filled - logged in doctor"
          }
        ]
      },
      {
        "id": "body_release",
        "title": "Body Release Form",
        "purpose": "Capture and save body release form data.",
        "fields": [
          {
            "key": "released_to_name",
            "label": "Released to name",
            "type": "text",
            "required": true,
            "note": "Full name of person collecting body"
          },
          {
            "key": "collector_id_number",
            "label": "Collector ID number",
            "type": "text",
            "required": true,
            "note": "National ID of collector"
          },
          {
            "key": "relationship_to_deceased",
            "label": "Relationship to deceased",
            "type": "select",
            "required": true,
            "options": [
              "Spouse",
              "Parent",
              "Child",
              "Sibling",
              "Funeral home",
              "Other"
            ],
            "note": "Spouse | Parent | Child | Sibling | Funeral home | Other"
          },
          {
            "key": "funeral_home_name",
            "label": "Funeral home name",
            "type": "text",
            "required": false,
            "note": "If released to funeral home"
          },
          {
            "key": "burial_permit_number",
            "label": "Burial permit number",
            "type": "text",
            "required": true,
            "note": "County burial permit reference"
          },
          {
            "key": "death_certificate_issued",
            "label": "Death certificate issued",
            "type": "checkbox",
            "required": true,
            "note": "Confirm death certificate was given"
          },
          {
            "key": "outstanding_bill_cleared",
            "label": "Outstanding bill cleared",
            "type": "checkbox",
            "required": true,
            "note": "Confirm hospital bill is fully settled"
          }
        ]
      }
    ]
  },
  {
    "id": 52,
    "name": "Clinical Decision Support (CDSS)",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Clinical Decision Support (CDSS) records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "cdss_rule_configuration",
        "title": "CDSS Rule Configuration Form",
        "purpose": "Capture and save cdss rule configuration form data.",
        "fields": [
          {
            "key": "rule_name",
            "label": "Rule name",
            "type": "text",
            "required": true,
            "note": "Descriptive name for the clinical rule"
          },
          {
            "key": "trigger_event",
            "label": "Trigger event",
            "type": "select",
            "required": true,
            "options": [
              "Prescribe",
              "Order lab",
              "Admit",
              "Vital sign",
              "Discharge",
              "Result"
            ],
            "note": "Prescribe | Order lab | Admit | Vital sign | Discharge | Result"
          },
          {
            "key": "condition_logic",
            "label": "Condition logic",
            "type": "text",
            "required": true,
            "note": "SQL or JSON rule expression evaluated against patient data"
          },
          {
            "key": "alert_severity",
            "label": "Alert severity",
            "type": "select",
            "required": true,
            "options": [
              "Info",
              "Warning",
              "Critical",
              "Hard stop"
            ],
            "note": "Info | Warning | Critical | Hard stop"
          },
          {
            "key": "alert_message",
            "label": "Alert message",
            "type": "textarea",
            "required": true,
            "note": "Message shown to clinician when rule fires"
          },
          {
            "key": "can_be_overridden",
            "label": "Can be overridden",
            "type": "checkbox",
            "required": true,
            "note": "Untick for hard stops that cannot be bypassed"
          },
          {
            "key": "override_requires_reason",
            "label": "Override requires reason",
            "type": "checkbox",
            "required": true,
            "note": "Tick to require documented justification"
          },
          {
            "key": "guideline_source",
            "label": "Guideline source",
            "type": "text",
            "required": false,
            "note": "Evidence source e.g. WHO, Kenya National Formulary 2023"
          }
        ]
      },
      {
        "id": "cdss_alert_override",
        "title": "CDSS Alert Override Form",
        "purpose": "Capture and save cdss alert override form data.",
        "fields": [
          {
            "key": "alert",
            "label": "Alert",
            "type": "text",
            "required": true,
            "note": "Rule that fired - shown in context"
          },
          {
            "key": "override_reason",
            "label": "Override reason",
            "type": "select",
            "required": true,
            "options": [
              "Benefit outweighs risk",
              "Alternative not available",
              "Patient specific factor",
              "Allergist reviewed"
            ],
            "note": "Benefit outweighs risk | Alternative not available | Patient specific factor | Allergist reviewed"
          },
          {
            "key": "clinical_justification",
            "label": "Clinical justification",
            "type": "textarea",
            "required": true,
            "note": "Detailed clinical reasoning for overriding the alert"
          }
        ]
      }
    ]
  },
  {
    "id": 53,
    "name": "AI Analytics",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture AI Analytics records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "ai_alert_review",
        "title": "AI Alert Review Form",
        "purpose": "Capture and save ai alert review form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Patient flagged by AI model"
          },
          {
            "key": "risk_type",
            "label": "Risk type",
            "type": "text",
            "required": true,
            "options": [
              "Readmission",
              "Deterioration",
              "Sepsis",
              "Revenue anomaly"
            ],
            "note": "Readmission | Deterioration | Sepsis | Revenue anomaly"
          },
          {
            "key": "risk_score",
            "label": "Risk score",
            "type": "text",
            "required": true,
            "note": "AI confidence score 0-100%"
          },
          {
            "key": "contributing_factors",
            "label": "Contributing factors",
            "type": "text",
            "required": true,
            "note": "Factors the AI used to determine risk"
          },
          {
            "key": "clinician_assessment",
            "label": "Clinician assessment",
            "type": "select",
            "required": true,
            "options": [
              "Agree - will act",
              "Disagree - not at risk",
              "Uncertain"
            ],
            "note": "Agree - will act | Disagree - not at risk | Uncertain"
          },
          {
            "key": "action_planned",
            "label": "Action planned",
            "type": "textarea",
            "required": false,
            "note": "What action will be taken in response to this alert"
          },
          {
            "key": "review_notes",
            "label": "Review notes",
            "type": "text",
            "required": false,
            "note": "Any clinical notes on the AI prediction"
          }
        ]
      }
    ]
  },
  {
    "id": 54,
    "name": "Helpdesk",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Helpdesk records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "support_ticket",
        "title": "Support Ticket Form",
        "purpose": "Capture and save support ticket form data.",
        "fields": [
          {
            "key": "category",
            "label": "Category",
            "type": "select",
            "required": true,
            "options": [
              "IT",
              "Maintenance",
              "Biomedical",
              "Housekeeping",
              "HR",
              "Security"
            ],
            "note": "IT | Maintenance | Biomedical | Housekeeping | HR | Security"
          },
          {
            "key": "sub_category",
            "label": "Sub-category",
            "type": "select",
            "required": true,
            "options": [
              "Network",
              "Hardware",
              "Plumbing",
              "Electrical",
              "Equipment",
              "Other"
            ],
            "note": "Network | Hardware | Plumbing | Electrical | Equipment | Other"
          },
          {
            "key": "priority",
            "label": "Priority",
            "type": "select",
            "required": true,
            "options": [
              "Low",
              "Medium",
              "High",
              "Critical"
            ],
            "note": "Low | Medium | High | Critical"
          },
          {
            "key": "title",
            "label": "Title",
            "type": "text",
            "required": true,
            "note": "Short issue description - max 100 characters"
          },
          {
            "key": "description",
            "label": "Description",
            "type": "textarea",
            "required": true,
            "note": "Detailed description - what happened, when, impact"
          },
          {
            "key": "affected_asset",
            "label": "Affected asset",
            "type": "select",
            "required": false,
            "note": "Asset from asset register if applicable"
          },
          {
            "key": "attach_screenshot",
            "label": "Attach screenshot",
            "type": "text",
            "required": false,
            "note": "Screenshot or photo of the issue"
          }
        ]
      },
      {
        "id": "ticket_resolution",
        "title": "Ticket Resolution Form",
        "purpose": "Capture and save ticket resolution form data.",
        "fields": [
          {
            "key": "resolution_notes",
            "label": "Resolution notes",
            "type": "textarea",
            "required": true,
            "note": "What was done to resolve the issue"
          },
          {
            "key": "time_spent_hours",
            "label": "Time spent (hours)",
            "type": "number",
            "required": true,
            "note": "Total time to resolve"
          },
          {
            "key": "parts_used",
            "label": "Parts used",
            "type": "text",
            "required": false,
            "note": "Any parts or consumables used"
          },
          {
            "key": "requester_satisfaction",
            "label": "Requester satisfaction",
            "type": "text",
            "required": false,
            "note": "1-5 star rating from requester"
          }
        ]
      }
    ]
  },
  {
    "id": 55,
    "name": "Canteen",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Canteen records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "patient_diet_order",
        "title": "Patient Diet Order Form",
        "purpose": "Capture and save patient diet order form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Auto-filled from admission"
          },
          {
            "key": "diet_type",
            "label": "Diet type",
            "type": "select",
            "required": true,
            "options": [
              "Normal",
              "Diabetic",
              "Low-sodium",
              "Renal",
              "Soft",
              "Liquid",
              "NPO",
              "High-protein",
              "Vegetarian",
              "Halal",
              "Low-fat"
            ],
            "note": "Normal | Diabetic | Low-sodium | Renal | Soft | Liquid | NPO | High-protein | Vegetarian | Halal | Low-fat"
          },
          {
            "key": "texture",
            "label": "Texture",
            "type": "select",
            "required": false,
            "options": [
              "Regular",
              "Soft",
              "Minced",
              "Pureed",
              "Liquid - for dysphagia"
            ],
            "note": "Regular | Soft | Minced | Pureed | Liquid - for dysphagia"
          },
          {
            "key": "caloric_target",
            "label": "Caloric target",
            "type": "number",
            "required": false,
            "note": "Daily calorie target if prescribed by dietitian"
          },
          {
            "key": "fluid_restriction_ml",
            "label": "Fluid restriction (mL)",
            "type": "number",
            "required": false,
            "note": "Daily fluid limit if restricted"
          },
          {
            "key": "allergens_to_exclude",
            "label": "Allergens to exclude",
            "type": "checkbox",
            "required": false,
            "note": "Nuts | Gluten | Dairy | Eggs | Seafood | Soy"
          },
          {
            "key": "special_instructions",
            "label": "Special instructions",
            "type": "text",
            "required": false,
            "note": "Additional preparation notes for kitchen"
          },
          {
            "key": "start_date",
            "label": "Start date",
            "type": "date",
            "required": true,
            "note": "When this diet order begins"
          },
          {
            "key": "ordered_by",
            "label": "Ordered by",
            "type": "text",
            "required": true,
            "note": "Doctor or dietitian - auto-filled"
          }
        ]
      },
      {
        "id": "canteen_pos",
        "title": "Canteen POS Form",
        "purpose": "Capture and save canteen pos form data.",
        "fields": [
          {
            "key": "customer_type",
            "label": "Customer type",
            "type": "select",
            "required": true,
            "options": [
              "Staff",
              "Visitor",
              "Patient",
              "Other"
            ],
            "note": "Staff | Visitor | Patient | Other"
          },
          {
            "key": "staff_id",
            "label": "Staff ID",
            "type": "select",
            "required": false,
            "note": "If selling to staff - enables salary deduction option"
          },
          {
            "key": "items",
            "label": "Items",
            "type": "select",
            "required": true,
            "note": "Items selected from menu with quantities"
          },
          {
            "key": "total",
            "label": "Total",
            "type": "text",
            "required": true,
            "note": "Sum of selected items"
          },
          {
            "key": "payment_method",
            "label": "Payment method",
            "type": "select",
            "required": true,
            "options": [
              "Cash",
              "MPESA",
              "Staff salary deduction",
              "Credit"
            ],
            "note": "Cash | MPESA | Staff salary deduction | Credit"
          }
        ]
      }
    ]
  },
  {
    "id": 56,
    "name": "Physiotherapy & Rehabilitation",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Physiotherapy & Rehabilitation records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "physiotherapy_initial_assessment",
        "title": "Physiotherapy Initial Assessment Form",
        "purpose": "Capture and save physiotherapy initial assessment form data.",
        "fields": [
          {
            "key": "referral_diagnosis",
            "label": "Referral diagnosis",
            "type": "text",
            "required": true,
            "note": "From referring clinician's order"
          },
          {
            "key": "subjective",
            "label": "Subjective",
            "type": "textarea",
            "required": true,
            "note": "Patient-reported symptoms, history, functional limitations"
          },
          {
            "key": "objective_measurements",
            "label": "Objective measurements",
            "type": "text",
            "required": true,
            "options": [
              "ROM per joint",
              "Muscle strength grades",
              "Balance tests",
              "Functional scores"
            ],
            "note": "ROM per joint | Muscle strength grades | Balance tests | Functional scores"
          },
          {
            "key": "pain_score_0_10",
            "label": "Pain score (0\u201310)",
            "type": "text",
            "required": true,
            "note": "Current pain level"
          },
          {
            "key": "functional_status",
            "label": "Functional status",
            "type": "textarea",
            "required": true,
            "note": "Activities of daily living - what patient can and cannot do"
          },
          {
            "key": "barthel_index_score",
            "label": "Barthel Index score",
            "type": "text",
            "required": false,
            "note": "Functional independence measure 0-100"
          },
          {
            "key": "physiotherapy_diagnosis",
            "label": "Physiotherapy diagnosis",
            "type": "textarea",
            "required": true,
            "note": "Physiotherapist's clinical impression"
          },
          {
            "key": "treatment_goals",
            "label": "Treatment goals",
            "type": "text",
            "required": true,
            "note": "Short-term and long-term goals with measurable targets"
          },
          {
            "key": "treatment_plan",
            "label": "Treatment plan",
            "type": "textarea",
            "required": true,
            "note": "Planned interventions, modalities, and exercise programme"
          },
          {
            "key": "sessions_prescribed",
            "label": "Sessions prescribed",
            "type": "number",
            "required": true,
            "note": "Total sessions planned"
          },
          {
            "key": "frequency_per_week",
            "label": "Frequency per week",
            "type": "number",
            "required": true,
            "note": "Session frequency"
          }
        ]
      },
      {
        "id": "physiotherapy_session_record",
        "title": "Physiotherapy Session Record",
        "purpose": "Capture and save physiotherapy session record data.",
        "fields": [
          {
            "key": "session_number",
            "label": "Session number",
            "type": "text",
            "required": true,
            "note": "Sequential within this treatment episode"
          },
          {
            "key": "pain_score",
            "label": "Pain score",
            "type": "text",
            "required": true,
            "note": "Pain at start of session 0-10"
          },
          {
            "key": "treatment_given",
            "label": "Treatment given",
            "type": "text",
            "required": true,
            "options": [
              "Modalities: TENS",
              "Ultrasound",
              "Heat",
              "Ice",
              "Traction",
              "Massage - with parameters"
            ],
            "note": "Modalities: TENS | Ultrasound | Heat | Ice | Traction | Massage - with parameters"
          },
          {
            "key": "exercises",
            "label": "Exercises",
            "type": "text",
            "required": true,
            "note": "Exercises with sets, reps, resistance, and notes"
          },
          {
            "key": "patient_response",
            "label": "Patient response",
            "type": "text",
            "required": true,
            "note": "How patient tolerated treatment"
          },
          {
            "key": "progress_notes",
            "label": "Progress notes",
            "type": "textarea",
            "required": true,
            "note": "Progress toward goals - objective measurements if done"
          },
          {
            "key": "home_exercise_programme",
            "label": "Home exercise programme",
            "type": "text",
            "required": false,
            "note": "Exercises given for home between sessions"
          }
        ]
      }
    ]
  },
  {
    "id": 57,
    "name": "Nutrition & Dietetics",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Nutrition & Dietetics records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "nutritional_screening",
        "title": "Nutritional Screening Form",
        "purpose": "Capture and save nutritional screening form data.",
        "fields": [
          {
            "key": "screening_tool",
            "label": "Screening tool",
            "type": "select",
            "required": true,
            "options": [
              "MUST",
              "NRS-2002",
              "MNA",
              "STAMP"
            ],
            "note": "MUST | NRS-2002 | MNA | STAMP"
          },
          {
            "key": "weight_kg",
            "label": "Weight (kg)",
            "type": "number",
            "required": true,
            "note": "Current measured weight"
          },
          {
            "key": "height_cm",
            "label": "Height (cm)",
            "type": "number",
            "required": true,
            "note": "Measured height"
          },
          {
            "key": "bmi",
            "label": "BMI",
            "type": "text",
            "required": true,
            "note": "Auto-calculated from weight and height"
          },
          {
            "key": "usual_body_weight_kg",
            "label": "Usual body weight (kg)",
            "type": "number",
            "required": false,
            "note": "Pre-illness or usual weight"
          },
          {
            "key": "unintentional_weight_loss",
            "label": "Unintentional weight loss",
            "type": "select",
            "required": true,
            "options": [
              "None",
              "<5% in 3 months",
              "5-10%",
              ">10%"
            ],
            "note": "None | <5% in 3 months | 5-10% | >10%"
          },
          {
            "key": "appetite",
            "label": "Appetite",
            "type": "select",
            "required": true,
            "options": [
              "Good",
              "Fair",
              "Poor",
              "Absent"
            ],
            "note": "Good | Fair | Poor | Absent"
          },
          {
            "key": "disease_severity",
            "label": "Disease severity",
            "type": "select",
            "required": true,
            "options": [
              "No stress",
              "Mild",
              "Moderate",
              "Severe"
            ],
            "note": "No stress | Mild | Moderate | Severe"
          },
          {
            "key": "screening_score",
            "label": "Screening score",
            "type": "text",
            "required": true,
            "note": "Calculated risk score"
          },
          {
            "key": "risk_category",
            "label": "Risk category",
            "type": "text",
            "required": true,
            "options": [
              "Low",
              "Medium",
              "High"
            ],
            "note": "Low | Medium | High"
          }
        ]
      },
      {
        "id": "nutrition_assessment",
        "title": "Nutrition Assessment Form",
        "purpose": "Capture and save nutrition assessment form data.",
        "fields": [
          {
            "key": "24_hour_dietary_recall",
            "label": "24-hour dietary recall",
            "type": "textarea",
            "required": true,
            "note": "Everything eaten and drunk in the previous 24 hours"
          },
          {
            "key": "swallowing_status",
            "label": "Swallowing status",
            "type": "select",
            "required": true,
            "options": [
              "Normal",
              "Mild dysphagia",
              "Severe dysphagia",
              "NPO"
            ],
            "note": "Normal | Mild dysphagia | Severe dysphagia | NPO"
          },
          {
            "key": "gut_function",
            "label": "Gut function",
            "type": "select",
            "required": true,
            "options": [
              "Normal",
              "Diarrhoea",
              "Constipation",
              "Malabsorption"
            ],
            "note": "Normal | Diarrhoea | Constipation | Malabsorption"
          },
          {
            "key": "serum_albumin_g_dl",
            "label": "Serum albumin (g/dL)",
            "type": "number",
            "required": false,
            "note": "Biochemical marker of nutritional status"
          },
          {
            "key": "clinical_signs_of_malnutrition",
            "label": "Clinical signs of malnutrition",
            "type": "text",
            "required": false,
            "note": "Oedema | Muscle wasting | Hair loss | Skin changes | Angular stomatitis"
          },
          {
            "key": "energy_requirement_kcal_day",
            "label": "Energy requirement (kcal/day)",
            "type": "number",
            "required": true,
            "note": "Calculated or estimated daily energy need"
          },
          {
            "key": "protein_requirement_g_day",
            "label": "Protein requirement (g/day)",
            "type": "number",
            "required": true,
            "note": "Daily protein requirement"
          },
          {
            "key": "nutrition_diagnosis",
            "label": "Nutrition diagnosis",
            "type": "textarea",
            "required": true,
            "note": "PES statement: Problem | Etiology | Signs and symptoms"
          }
        ]
      },
      {
        "id": "nutrition_care_plan",
        "title": "Nutrition Care Plan Form",
        "purpose": "Capture and save nutrition care plan form data.",
        "fields": [
          {
            "key": "nutrition_support_type",
            "label": "Nutrition support type",
            "type": "select",
            "required": true,
            "options": [
              "Oral diet",
              "Oral supplement",
              "Enteral NG",
              "TPN",
              "Combined"
            ],
            "note": "Oral diet | Oral supplement | Enteral NG | TPN | Combined"
          },
          {
            "key": "diet_type",
            "label": "Diet type",
            "type": "select",
            "required": false,
            "options": [
              "Normal",
              "Diabetic",
              "Renal",
              "Cardiac",
              "Low-sodium",
              "Liquid",
              "Soft"
            ],
            "note": "Normal | Diabetic | Renal | Cardiac | Low-sodium | Liquid | Soft"
          },
          {
            "key": "enteral_formula",
            "label": "Enteral formula",
            "type": "text",
            "required": false,
            "note": "Brand/type of enteral feed"
          },
          {
            "key": "feed_rate_ml_hour",
            "label": "Feed rate (mL/hour)",
            "type": "number",
            "required": false,
            "note": "Enteral feed rate"
          },
          {
            "key": "total_daily_volume_ml",
            "label": "Total daily volume (mL)",
            "type": "number",
            "required": false,
            "note": "Total enteral volume target"
          },
          {
            "key": "tpn_composition",
            "label": "TPN composition",
            "type": "text",
            "required": false,
            "note": "Dextrose, amino acids, lipids, electrolytes composition"
          },
          {
            "key": "monitoring_plan",
            "label": "Monitoring plan",
            "type": "text",
            "required": true,
            "note": "Parameters to monitor - weight, glucose, electrolytes"
          },
          {
            "key": "review_date",
            "label": "Review date",
            "type": "date",
            "required": true,
            "note": "Next scheduled nutrition review"
          }
        ]
      }
    ]
  },
  {
    "id": 58,
    "name": "Dental",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Dental records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "dental_examination",
        "title": "Dental Examination Form",
        "purpose": "Capture and save dental examination form data.",
        "fields": [
          {
            "key": "notation_system",
            "label": "Notation system",
            "type": "select",
            "required": true,
            "options": [
              "FDI",
              "Universal",
              "Palmer"
            ],
            "note": "FDI | Universal | Palmer"
          },
          {
            "key": "tooth_chart",
            "label": "Tooth chart",
            "type": "text",
            "required": true,
            "note": "Visual tooth chart - click per tooth to record status and treatment needed"
          },
          {
            "key": "periodontal_probing_depths",
            "label": "Periodontal probing depths",
            "type": "text",
            "required": false,
            "note": "Pocket depths per tooth per surface"
          },
          {
            "key": "occlusion_class",
            "label": "Occlusion class",
            "type": "select",
            "required": false,
            "options": [
              "Angle Class I",
              "II",
              "III"
            ],
            "note": "Angle Class I | II | III"
          },
          {
            "key": "oral_hygiene_status",
            "label": "Oral hygiene status",
            "type": "select",
            "required": true,
            "options": [
              "Good",
              "Fair",
              "Poor"
            ],
            "note": "Good | Fair | Poor"
          },
          {
            "key": "plaque_index",
            "label": "Plaque index",
            "type": "number",
            "required": false,
            "note": "0-3 plaque index score"
          },
          {
            "key": "gingival_index",
            "label": "Gingival index",
            "type": "number",
            "required": false,
            "note": "0-3 gingival index score"
          },
          {
            "key": "chief_dental_complaint",
            "label": "Chief dental complaint",
            "type": "text",
            "required": true,
            "note": "Main reason for visit"
          },
          {
            "key": "dental_history",
            "label": "Dental history",
            "type": "textarea",
            "required": false,
            "note": "Previous dental treatment, dental anxiety level"
          },
          {
            "key": "radiographs_required",
            "label": "Radiographs required",
            "type": "checkbox",
            "required": false,
            "note": "Periapical | Bitewing | OPG | CBCT"
          }
        ]
      },
      {
        "id": "dental_treatment_record",
        "title": "Dental Treatment Record",
        "purpose": "Capture and save dental treatment record data.",
        "fields": [
          {
            "key": "tooth_number",
            "label": "Tooth number",
            "type": "select",
            "required": true,
            "note": "Specific tooth treated"
          },
          {
            "key": "tooth_surfaces",
            "label": "Tooth surfaces",
            "type": "checkbox",
            "required": false,
            "note": "Mesial | Distal | Buccal | Lingual | Occlusal | Incisal"
          },
          {
            "key": "procedure",
            "label": "Procedure",
            "type": "select",
            "required": true,
            "options": [
              "Extraction",
              "Amalgam",
              "Composite",
              "RCT",
              "Crown",
              "Scaling",
              "Other"
            ],
            "note": "Extraction | Amalgam | Composite | RCT | Crown | Scaling | Other"
          },
          {
            "key": "anaesthesia_type",
            "label": "Anaesthesia type",
            "type": "select",
            "required": true,
            "options": [
              "None",
              "Local infiltration",
              "Block",
              "Sedation",
              "General"
            ],
            "note": "None | Local infiltration | Block | Sedation | General"
          },
          {
            "key": "anaesthetic_used",
            "label": "Anaesthetic used",
            "type": "text",
            "required": false,
            "note": "Drug and volume e.g. Lignocaine 2% 1.8mL"
          },
          {
            "key": "materials_used",
            "label": "Materials used",
            "type": "text",
            "required": false,
            "note": "Restorative material and shade if applicable"
          },
          {
            "key": "complications",
            "label": "Complications",
            "type": "text",
            "required": false,
            "note": "Any procedural complications"
          },
          {
            "key": "post_op_instructions",
            "label": "Post-op instructions",
            "type": "textarea",
            "required": true,
            "note": "Care instructions given to patient"
          }
        ]
      }
    ]
  },
  {
    "id": 59,
    "name": "Infection Control & CSSD",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Infection Control & CSSD records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "hai_surveillance",
        "title": "HAI Surveillance Form",
        "purpose": "Capture and save hai surveillance form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Auto-filled from admission"
          },
          {
            "key": "hai_type",
            "label": "HAI type",
            "type": "select",
            "required": true,
            "options": [
              "SSI",
              "CAUTI",
              "CLABSI",
              "VAP",
              "CDI",
              "MRSA",
              "Other"
            ],
            "note": "SSI | CAUTI | CLABSI | VAP | CDI | MRSA | Other"
          },
          {
            "key": "diagnosis_date",
            "label": "Diagnosis date",
            "type": "date",
            "required": true,
            "note": "Date HAI was identified"
          },
          {
            "key": "implicated_device",
            "label": "Implicated device",
            "type": "select",
            "required": false,
            "options": [
              "Urinary catheter",
              "Central line",
              "Ventilator",
              "Surgical site",
              "NA"
            ],
            "note": "Urinary catheter | Central line | Ventilator | Surgical site | NA"
          },
          {
            "key": "device_insertion_date",
            "label": "Device insertion date",
            "type": "date",
            "required": false,
            "note": "For device-day calculation"
          },
          {
            "key": "causative_organism",
            "label": "Causative organism",
            "type": "text",
            "required": false,
            "note": "Organism identified on culture"
          },
          {
            "key": "is_multi_drug_resistant",
            "label": "Is multi-drug resistant",
            "type": "checkbox",
            "required": true,
            "note": "MRSA | VRE | ESBL | CRE - tick if MDR"
          },
          {
            "key": "treatment_given",
            "label": "Treatment given",
            "type": "text",
            "required": false,
            "note": "Antibiotic and other treatment"
          },
          {
            "key": "outcome",
            "label": "Outcome",
            "type": "select",
            "required": true,
            "options": [
              "Resolved",
              "Ongoing",
              "Transferred",
              "Deceased"
            ],
            "note": "Resolved | Ongoing | Transferred | Deceased"
          }
        ]
      },
      {
        "id": "cssd_sterilisation_cycle",
        "title": "CSSD Sterilisation Cycle Form",
        "purpose": "Capture and save cssd sterilisation cycle form data.",
        "fields": [
          {
            "key": "autoclave_id",
            "label": "Autoclave ID",
            "type": "select",
            "required": true,
            "note": "Specific autoclave machine"
          },
          {
            "key": "cycle_number",
            "label": "Cycle number",
            "type": "text",
            "required": true,
            "note": "Sequential machine cycle number"
          },
          {
            "key": "cycle_type",
            "label": "Cycle type",
            "type": "select",
            "required": true,
            "options": [
              "Gravity",
              "Pre-vacuum",
              "Flash",
              "ETO",
              "Plasma"
            ],
            "note": "Gravity | Pre-vacuum | Flash | ETO | Plasma"
          },
          {
            "key": "temperature_c",
            "label": "Temperature (\xB0C)",
            "type": "text",
            "required": true,
            "note": "Auto-read from machine - typically 134C"
          },
          {
            "key": "pressure_bar",
            "label": "Pressure (bar)",
            "type": "text",
            "required": true,
            "note": "Auto-read from machine"
          },
          {
            "key": "hold_time_minutes",
            "label": "Hold time (minutes)",
            "type": "text",
            "required": true,
            "note": "Time at sterilising temperature"
          },
          {
            "key": "chemical_indicator_result",
            "label": "Chemical indicator result",
            "type": "select",
            "required": true,
            "options": [
              "Pass",
              "Fail"
            ],
            "note": "Pass | Fail"
          },
          {
            "key": "bowie_dick_result",
            "label": "Bowie-Dick result",
            "type": "select",
            "required": false,
            "options": [
              "Pass",
              "Fail - for pre-vacuum cycles only"
            ],
            "note": "Pass | Fail - for pre-vacuum cycles only"
          },
          {
            "key": "biological_indicator_result",
            "label": "Biological indicator result",
            "type": "select",
            "required": false,
            "options": [
              "Pass",
              "Fail",
              "Pending - weekly spore test"
            ],
            "note": "Pass | Fail | Pending - weekly spore test"
          },
          {
            "key": "loads_in_this_cycle",
            "label": "Loads in this cycle",
            "type": "text",
            "required": true,
            "note": "Instrument trays with tray code and description"
          },
          {
            "key": "cycle_passed",
            "label": "Cycle passed",
            "type": "text",
            "required": true,
            "note": "Auto-determined from all indicator results"
          }
        ]
      },
      {
        "id": "hand_hygiene_audit",
        "title": "Hand Hygiene Audit Form",
        "purpose": "Capture and save hand hygiene audit form data.",
        "fields": [
          {
            "key": "ward",
            "label": "Ward",
            "type": "select",
            "required": true,
            "note": "Ward being audited"
          },
          {
            "key": "audit_date",
            "label": "Audit date",
            "type": "date",
            "required": true,
            "note": "Date of observation"
          },
          {
            "key": "observation_duration_min",
            "label": "Observation duration (min)",
            "type": "number",
            "required": true,
            "note": "How long observations were done"
          },
          {
            "key": "total_opportunities",
            "label": "Total opportunities",
            "type": "number",
            "required": true,
            "note": "Total hand hygiene opportunities observed"
          },
          {
            "key": "opportunities_taken",
            "label": "Opportunities taken",
            "type": "number",
            "required": true,
            "note": "Times hand hygiene was actually performed"
          },
          {
            "key": "compliance_rate",
            "label": "Compliance rate",
            "type": "text",
            "required": true,
            "note": "Calculated percentage"
          },
          {
            "key": "by_moment",
            "label": "By moment",
            "type": "text",
            "required": true,
            "note": "Compliance per WHO 5 moments"
          },
          {
            "key": "by_cadre",
            "label": "By cadre",
            "type": "text",
            "required": false,
            "options": [
              "Nurses",
              "Doctors",
              "Allied",
              "Support"
            ],
            "note": "Nurses | Doctors | Allied | Support"
          },
          {
            "key": "handrub_available",
            "label": "Handrub available",
            "type": "checkbox",
            "required": true,
            "note": "Alcohol handrub at all points of care"
          },
          {
            "key": "sinks_functional",
            "label": "Sinks functional",
            "type": "checkbox",
            "required": true,
            "note": "Hand washing sinks in working order"
          }
        ]
      }
    ]
  },
  {
    "id": 60,
    "name": "Community Health & CHW",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Community Health & CHW records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "chw_registration",
        "title": "CHW Registration Form",
        "purpose": "Capture and save chw registration form data.",
        "fields": [
          {
            "key": "full_name",
            "label": "Full name",
            "type": "text",
            "required": true,
            "note": "CHW full name"
          },
          {
            "key": "national_id",
            "label": "National ID",
            "type": "text",
            "required": true,
            "note": "National ID number"
          },
          {
            "key": "phone",
            "label": "Phone",
            "type": "tel",
            "required": true,
            "note": "Mobile number - primary contact"
          },
          {
            "key": "cadre",
            "label": "Cadre",
            "type": "select",
            "required": true,
            "options": [
              "CHV",
              "CHP",
              "Supervisor"
            ],
            "note": "CHV | CHP | Supervisor"
          },
          {
            "key": "assigned_village",
            "label": "Assigned village",
            "type": "text",
            "required": true,
            "note": "Village or estate assigned"
          },
          {
            "key": "sub_location",
            "label": "Sub-location",
            "type": "select",
            "required": true,
            "note": "Administrative sub-location"
          },
          {
            "key": "supervisor",
            "label": "Supervisor",
            "type": "select",
            "required": false,
            "note": "Supervising CHW or health officer"
          }
        ]
      },
      {
        "id": "household_registration",
        "title": "Household Registration Form",
        "purpose": "Capture and save household registration form data.",
        "fields": [
          {
            "key": "chw",
            "label": "CHW",
            "type": "text",
            "required": true,
            "note": "Auto-filled from login"
          },
          {
            "key": "head_of_household",
            "label": "Head of household",
            "type": "text",
            "required": true,
            "note": "Name of household head"
          },
          {
            "key": "phone",
            "label": "Phone",
            "type": "tel",
            "required": false,
            "note": "Household contact number"
          },
          {
            "key": "village",
            "label": "Village",
            "type": "text",
            "required": true,
            "note": "Village name"
          },
          {
            "key": "gps_location",
            "label": "GPS location",
            "type": "text",
            "required": false,
            "note": "Auto-capture GPS coordinates"
          },
          {
            "key": "water_source",
            "label": "Water source",
            "type": "select",
            "required": true,
            "options": [
              "Piped",
              "Borehole",
              "River",
              "Rain",
              "Vendor"
            ],
            "note": "Piped | Borehole | River | Rain | Vendor"
          },
          {
            "key": "sanitation",
            "label": "Sanitation",
            "type": "select",
            "required": true,
            "options": [
              "Flush toilet",
              "Pit latrine",
              "Open defecation"
            ],
            "note": "Flush toilet | Pit latrine | Open defecation"
          },
          {
            "key": "number_of_members",
            "label": "Number of members",
            "type": "number",
            "required": true,
            "note": "Total household members"
          }
        ]
      },
      {
        "id": "chw_home_visit",
        "title": "CHW Home Visit Form",
        "purpose": "Capture and save chw home visit form data.",
        "fields": [
          {
            "key": "household",
            "label": "Household",
            "type": "select",
            "required": true,
            "note": "Household being visited"
          },
          {
            "key": "visit_type",
            "label": "Visit type",
            "type": "select",
            "required": true,
            "options": [
              "Routine",
              "ANC follow-up",
              "PNC",
              "Immunisation",
              "Chronic disease",
              "Defaulter tracing"
            ],
            "note": "Routine | ANC follow-up | PNC | Immunisation | Chronic disease | Defaulter tracing"
          },
          {
            "key": "members_present",
            "label": "Members present",
            "type": "number",
            "required": true,
            "note": "Household members seen during visit"
          },
          {
            "key": "services_provided",
            "label": "Services provided",
            "type": "text",
            "required": true,
            "note": "Health education | Screening | Referral | Immunisation | FP counselling"
          },
          {
            "key": "findings",
            "label": "Findings",
            "type": "textarea",
            "required": true,
            "note": "Health findings during the visit"
          },
          {
            "key": "referrals_made",
            "label": "Referrals made",
            "type": "number",
            "required": false,
            "note": "Number of patients referred to facility"
          },
          {
            "key": "gps_confirmation",
            "label": "GPS confirmation",
            "type": "text",
            "required": true,
            "note": "Auto-capture to confirm location of visit"
          },
          {
            "key": "next_visit_date",
            "label": "Next visit date",
            "type": "date",
            "required": false,
            "note": "Date of next scheduled visit"
          }
        ]
      }
    ]
  },
  {
    "id": 61,
    "name": "Consent Management",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Consent Management records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "informed_consent",
        "title": "Informed Consent Form",
        "purpose": "Capture and save informed consent form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Auto-filled from encounter"
          },
          {
            "key": "consent_type",
            "label": "Consent type",
            "type": "select",
            "required": true,
            "options": [
              "Surgical",
              "Anaesthesia",
              "Blood transfusion",
              "HIV testing",
              "Research",
              "Data processing",
              "Photography"
            ],
            "note": "Surgical | Anaesthesia | Blood transfusion | HIV testing | Research | Data processing | Photography"
          },
          {
            "key": "consent_form_version",
            "label": "Consent form version",
            "type": "text",
            "required": true,
            "note": "Auto-selected current version"
          },
          {
            "key": "procedure_explained",
            "label": "Procedure explained",
            "type": "checkbox",
            "required": true,
            "note": "Confirm procedure was explained to patient"
          },
          {
            "key": "questions_answered",
            "label": "Questions answered",
            "type": "checkbox",
            "required": true,
            "note": "Confirm patient's questions were answered"
          },
          {
            "key": "language_of_explanation",
            "label": "Language of explanation",
            "type": "select",
            "required": true,
            "options": [
              "English",
              "Swahili",
              "Kikuyu",
              "Other"
            ],
            "note": "English | Swahili | Kikuyu | Other"
          },
          {
            "key": "patient_consents",
            "label": "Patient consents",
            "type": "select",
            "required": true,
            "options": [
              "Yes - I consent",
              "No - I refuse"
            ],
            "note": "Yes - I consent | No - I refuse"
          },
          {
            "key": "refusal_reason",
            "label": "Refusal reason",
            "type": "text",
            "required": false,
            "note": "Required if patient refuses"
          },
          {
            "key": "consented_by",
            "label": "Consented by",
            "type": "text",
            "required": true,
            "note": "Name of patient or guardian giving consent"
          },
          {
            "key": "relationship_to_patient",
            "label": "Relationship to patient",
            "type": "select",
            "required": false,
            "options": [
              "Self",
              "Parent",
              "Guardian",
              "Spouse",
              "Next of kin - if not patient"
            ],
            "note": "Self | Parent | Guardian | Spouse | Next of kin - if not patient"
          },
          {
            "key": "patient_guardian_signature",
            "label": "Patient/guardian signature",
            "type": "text",
            "required": true,
            "note": "Digital signature or thumbprint capture"
          },
          {
            "key": "witness_name",
            "label": "Witness name",
            "type": "text",
            "required": true,
            "note": "Name of witness present during consent"
          },
          {
            "key": "witness_signature",
            "label": "Witness signature",
            "type": "text",
            "required": true,
            "note": "Witness digital signature"
          },
          {
            "key": "obtained_by",
            "label": "Obtained by",
            "type": "text",
            "required": true,
            "note": "Auto-filled - clinician obtaining consent"
          }
        ]
      }
    ]
  },
  {
    "id": 62,
    "name": "Inter-Facility Referral Management",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Inter-Facility Referral Management records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "outgoing_referral",
        "title": "Outgoing Referral Form",
        "purpose": "Capture and save outgoing referral form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Auto-filled from encounter"
          },
          {
            "key": "receiving_facility",
            "label": "Receiving facility",
            "type": "select",
            "required": true,
            "note": "Select from facility directory - searchable by name or MFL"
          },
          {
            "key": "receiving_specialist",
            "label": "Receiving specialist",
            "type": "text",
            "required": false,
            "note": "Specific doctor or department at receiving facility"
          },
          {
            "key": "specialty_required",
            "label": "Specialty required",
            "type": "select",
            "required": true,
            "note": "Specialty service being sought"
          },
          {
            "key": "urgency",
            "label": "Urgency",
            "type": "select",
            "required": true,
            "options": [
              "Routine",
              "Urgent",
              "Emergency"
            ],
            "note": "Routine | Urgent | Emergency"
          },
          {
            "key": "reason_for_referral",
            "label": "Reason for referral",
            "type": "textarea",
            "required": true,
            "note": "Clinical reason and specific questions for receiving team"
          },
          {
            "key": "clinical_summary",
            "label": "Clinical summary",
            "type": "textarea",
            "required": true,
            "note": "History, findings, investigations done, treatment given"
          },
          {
            "key": "investigations_attached",
            "label": "Investigations attached",
            "type": "checkbox",
            "required": false,
            "note": "Lab results | Imaging | ECG | Other reports"
          },
          {
            "key": "transport_mode",
            "label": "Transport mode",
            "type": "select",
            "required": true,
            "options": [
              "Self",
              "Ambulance",
              "Police",
              "Air evacuation"
            ],
            "note": "Self | Ambulance | Police | Air evacuation"
          },
          {
            "key": "accompanying_person",
            "label": "Accompanying person",
            "type": "text",
            "required": false,
            "note": "Name of person accompanying patient"
          }
        ]
      },
      {
        "id": "referral_feedback",
        "title": "Referral Feedback Form",
        "purpose": "Capture and save referral feedback form data.",
        "fields": [
          {
            "key": "referral",
            "label": "Referral",
            "type": "text",
            "required": true,
            "note": "Referral being responded to"
          },
          {
            "key": "patient_arrived",
            "label": "Patient arrived",
            "type": "select",
            "required": true,
            "options": [
              "Yes",
              "No"
            ],
            "note": "Yes | No"
          },
          {
            "key": "arrival_date",
            "label": "Arrival date",
            "type": "date",
            "required": false,
            "note": "Date patient presented at receiving facility"
          },
          {
            "key": "assessment_findings",
            "label": "Assessment findings",
            "type": "textarea",
            "required": true,
            "note": "Specialist assessment at receiving facility"
          },
          {
            "key": "diagnosis_confirmed",
            "label": "Diagnosis confirmed",
            "type": "text",
            "required": true,
            "note": "Confirmed or revised diagnosis"
          },
          {
            "key": "treatment_given",
            "label": "Treatment given",
            "type": "text",
            "required": true,
            "note": "Interventions performed at receiving facility"
          },
          {
            "key": "outcome",
            "label": "Outcome",
            "type": "select",
            "required": true,
            "options": [
              "Admitted",
              "Treated and returned",
              "Ongoing follow-up",
              "Deceased"
            ],
            "note": "Admitted | Treated and returned | Ongoing follow-up | Deceased"
          },
          {
            "key": "patient_returned_to_referring_facility",
            "label": "Patient returned to referring facility",
            "type": "select",
            "required": false,
            "options": [
              "Yes",
              "No"
            ],
            "note": "Yes | No"
          }
        ]
      }
    ]
  },
  {
    "id": 63,
    "name": "Document Management System",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Document Management System records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "document_upload",
        "title": "Document Upload Form",
        "purpose": "Capture and save document upload form data.",
        "fields": [
          {
            "key": "document_type",
            "label": "Document type",
            "type": "select",
            "required": true,
            "options": [
              "Clinical",
              "Financial",
              "Legal",
              "HR",
              "Administrative",
              "Consent",
              "Referral",
              "Insurance"
            ],
            "note": "Clinical | Financial | Legal | HR | Administrative | Consent | Referral | Insurance"
          },
          {
            "key": "document_title",
            "label": "Document title",
            "type": "text",
            "required": true,
            "note": "Descriptive title"
          },
          {
            "key": "file_upload",
            "label": "File upload",
            "type": "file",
            "required": true,
            "note": "PDF, image, or Office document - max 50 MB"
          },
          {
            "key": "linked_patient",
            "label": "Linked patient",
            "type": "text",
            "required": false,
            "note": "Patient MRN if patient-related document"
          },
          {
            "key": "linked_encounter",
            "label": "Linked encounter",
            "type": "select",
            "required": false,
            "note": "Specific encounter if applicable"
          },
          {
            "key": "linked_staff",
            "label": "Linked staff",
            "type": "select",
            "required": false,
            "note": "Staff record if HR document"
          },
          {
            "key": "tags",
            "label": "Tags",
            "type": "text",
            "required": false,
            "note": "Keywords for searchability"
          },
          {
            "key": "access_level",
            "label": "Access level",
            "type": "select",
            "required": true,
            "options": [
              "Public",
              "Clinical only",
              "Restricted",
              "Confidential"
            ],
            "note": "Public | Clinical only | Restricted | Confidential"
          },
          {
            "key": "expiry_date",
            "label": "Expiry date",
            "type": "date",
            "required": false,
            "note": "For time-limited documents like insurance pre-auth letters"
          }
        ]
      }
    ]
  },
  {
    "id": 64,
    "name": "SMS & WhatsApp Notifications",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture SMS & WhatsApp Notifications records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "notification_template",
        "title": "Notification Template Form",
        "purpose": "Capture and save notification template form data.",
        "fields": [
          {
            "key": "template_code",
            "label": "Template code",
            "type": "text",
            "required": true,
            "note": "Unique identifier e.g. APPOINTMENT_REMINDER"
          },
          {
            "key": "channel",
            "label": "Channel",
            "type": "select",
            "required": true,
            "options": [
              "SMS",
              "WhatsApp",
              "Email",
              "All"
            ],
            "note": "SMS | WhatsApp | Email | All"
          },
          {
            "key": "language",
            "label": "Language",
            "type": "select",
            "required": true,
            "options": [
              "English",
              "Swahili"
            ],
            "note": "English | Swahili"
          },
          {
            "key": "subject_line",
            "label": "Subject line",
            "type": "text",
            "required": false,
            "note": "Email subject - not needed for SMS"
          },
          {
            "key": "message_body",
            "label": "Message body",
            "type": "textarea",
            "required": true,
            "note": "Message with placeholders e.g. Dear {{patient_name}}, your appointment is on {{date}}"
          },
          {
            "key": "whatsapp_template_name",
            "label": "WhatsApp template name",
            "type": "text",
            "required": false,
            "note": "Approved WhatsApp Business API template name"
          }
        ]
      },
      {
        "id": "manual_notification",
        "title": "Manual Notification Form",
        "purpose": "Capture and save manual notification form data.",
        "fields": [
          {
            "key": "recipient",
            "label": "Recipient",
            "type": "text",
            "required": true,
            "note": "Patient or staff member to notify"
          },
          {
            "key": "channel",
            "label": "Channel",
            "type": "select",
            "required": true,
            "options": [
              "SMS",
              "WhatsApp",
              "Email"
            ],
            "note": "SMS | WhatsApp | Email"
          },
          {
            "key": "message",
            "label": "Message",
            "type": "textarea",
            "required": true,
            "note": "Custom message - or select from templates"
          },
          {
            "key": "template",
            "label": "Template",
            "type": "select",
            "required": false,
            "note": "Select a pre-approved template"
          },
          {
            "key": "send_now_or_schedule",
            "label": "Send now or schedule",
            "type": "select",
            "required": true,
            "options": [
              "Send immediately",
              "Schedule for later"
            ],
            "note": "Send immediately | Schedule for later"
          },
          {
            "key": "scheduled_time",
            "label": "Scheduled time",
            "type": "datetime-local",
            "required": false,
            "note": "If scheduling - when to send"
          }
        ]
      }
    ]
  },
  {
    "id": 65,
    "name": "Biomedical Equipment Management",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Biomedical Equipment Management records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "medical_device_registration",
        "title": "Medical Device Registration Form",
        "purpose": "Capture and save medical device registration form data.",
        "fields": [
          {
            "key": "asset",
            "label": "Asset",
            "type": "select",
            "required": true,
            "note": "Link to existing asset in facility_assets"
          },
          {
            "key": "device_class",
            "label": "Device class",
            "type": "select",
            "required": true,
            "options": [
              "Class A",
              "B",
              "C",
              "D - Kenya MDA classification"
            ],
            "note": "Class A | B | C | D - Kenya MDA classification"
          },
          {
            "key": "intended_use",
            "label": "Intended use",
            "type": "textarea",
            "required": true,
            "note": "Manufacturer's intended medical purpose"
          },
          {
            "key": "udi",
            "label": "UDI",
            "type": "text",
            "required": true,
            "note": "Unique Device Identifier - from device label"
          },
          {
            "key": "gmdn_code",
            "label": "GMDN code",
            "type": "text",
            "required": false,
            "note": "Global Medical Device Nomenclature code"
          },
          {
            "key": "risk_classification",
            "label": "Risk classification",
            "type": "select",
            "required": true,
            "options": [
              "Low",
              "Medium",
              "High",
              "Critical"
            ],
            "note": "Low | Medium | High | Critical"
          },
          {
            "key": "ppb_registration_number",
            "label": "PPB registration number",
            "type": "text",
            "required": false,
            "note": "Kenya Pharmacy and Poisons Board approval"
          },
          {
            "key": "is_single_use",
            "label": "Is single use",
            "type": "select",
            "required": true,
            "options": [
              "Yes - cannot be reprocessed",
              "No - reusable"
            ],
            "note": "Yes - cannot be reprocessed | No - reusable"
          },
          {
            "key": "max_reprocessing_cycles",
            "label": "Max reprocessing cycles",
            "type": "number",
            "required": false,
            "note": "If reusable - manufacturer limit on reprocessing"
          },
          {
            "key": "software_version",
            "label": "Software version",
            "type": "text",
            "required": false,
            "note": "Current firmware or software version"
          },
          {
            "key": "is_implantable",
            "label": "Is implantable",
            "type": "checkbox",
            "required": false,
            "note": "Tick if device is implanted in patient body"
          }
        ]
      },
      {
        "id": "calibration_record",
        "title": "Calibration Record Form",
        "purpose": "Capture and save calibration record form data.",
        "fields": [
          {
            "key": "asset",
            "label": "Asset",
            "type": "text",
            "required": true,
            "note": "Device being calibrated"
          },
          {
            "key": "calibration_type",
            "label": "Calibration type",
            "type": "select",
            "required": true,
            "options": [
              "Internal",
              "External",
              "Manufacturer",
              "NIST-traceable"
            ],
            "note": "Internal | External | Manufacturer | NIST-traceable"
          },
          {
            "key": "calibration_date",
            "label": "Calibration date",
            "type": "date",
            "required": true,
            "note": "Date performed"
          },
          {
            "key": "calibrating_technician",
            "label": "Calibrating technician",
            "type": "text",
            "required": true,
            "note": "Name of calibrating person or company"
          },
          {
            "key": "reference_standard_used",
            "label": "Reference standard used",
            "type": "text",
            "required": true,
            "note": "Traceable reference standard e.g. KEBS-certified thermometer"
          },
          {
            "key": "pre_calibration_reading",
            "label": "Pre-calibration reading",
            "type": "text",
            "required": true,
            "note": "Device reading before adjustment"
          },
          {
            "key": "post_calibration_reading",
            "label": "Post-calibration reading",
            "type": "text",
            "required": true,
            "note": "Device reading after calibration"
          },
          {
            "key": "within_tolerance",
            "label": "Within tolerance",
            "type": "select",
            "required": true,
            "options": [
              "Yes",
              "No"
            ],
            "note": "Yes | No"
          },
          {
            "key": "adjustment_made",
            "label": "Adjustment made",
            "type": "select",
            "required": true,
            "options": [
              "Yes",
              "No"
            ],
            "note": "Yes | No"
          },
          {
            "key": "certificate_number",
            "label": "Certificate number",
            "type": "text",
            "required": false,
            "note": "Calibration certificate reference"
          },
          {
            "key": "next_calibration_due",
            "label": "Next calibration due",
            "type": "date",
            "required": true,
            "note": "Next calibration date"
          }
        ]
      }
    ]
  },
  {
    "id": 66,
    "name": "Migration",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Migration records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "migration_job_setup",
        "title": "Migration Job Setup Form",
        "purpose": "Capture and save migration job setup form data.",
        "fields": [
          {
            "key": "source_system_name",
            "label": "Source system name",
            "type": "text",
            "required": true,
            "note": "Name of the old HMIS being migrated from"
          },
          {
            "key": "source_type",
            "label": "Source type",
            "type": "select",
            "required": true,
            "options": [
              "Database",
              "CSV",
              "Excel",
              "JSON",
              "FHIR",
              "API"
            ],
            "note": "Database | CSV | Excel | JSON | FHIR | API"
          },
          {
            "key": "connection_method",
            "label": "Connection method",
            "type": "select",
            "required": true,
            "options": [
              "Direct DB connection",
              "File upload",
              "API endpoint"
            ],
            "note": "Direct DB connection | File upload | API endpoint"
          },
          {
            "key": "host_url",
            "label": "Host / URL",
            "type": "text",
            "required": false,
            "note": "Database host or API URL if direct connection"
          },
          {
            "key": "database_name",
            "label": "Database name",
            "type": "text",
            "required": false,
            "note": "Database name if direct DB connection"
          },
          {
            "key": "username",
            "label": "Username",
            "type": "text",
            "required": false,
            "note": "Read-only database username"
          },
          {
            "key": "password",
            "label": "Password",
            "type": "text",
            "required": false,
            "note": "Database password - encrypted immediately"
          },
          {
            "key": "port",
            "label": "Port",
            "type": "number",
            "required": false,
            "note": "Database port if non-default"
          },
          {
            "key": "upload_files",
            "label": "Upload files",
            "type": "file",
            "required": false,
            "note": "For CSV/Excel/JSON/FHIR file-based migration"
          },
          {
            "key": "test_connection",
            "label": "Test connection",
            "type": "text",
            "required": true,
            "note": "Verify source system is accessible before proceeding"
          }
        ]
      },
      {
        "id": "field_mapping",
        "title": "Field Mapping Form",
        "purpose": "Capture and save field mapping form data.",
        "fields": [
          {
            "key": "source_table",
            "label": "Source table",
            "type": "text",
            "required": true,
            "note": "Auto-populated from schema discovery"
          },
          {
            "key": "source_field",
            "label": "Source field",
            "type": "text",
            "required": true,
            "note": "Source field name and detected type"
          },
          {
            "key": "target_table",
            "label": "Target table",
            "type": "select",
            "required": true,
            "note": "Medilink target table"
          },
          {
            "key": "target_field",
            "label": "Target field",
            "type": "select",
            "required": true,
            "note": "Medilink target field"
          },
          {
            "key": "conflict_type",
            "label": "Conflict type",
            "type": "select",
            "required": true,
            "options": [
              "Direct match",
              "Type mismatch",
              "Source only",
              "Target only",
              "Semantic"
            ],
            "note": "Direct match | Type mismatch | Source only | Target only | Semantic"
          },
          {
            "key": "resolution",
            "label": "Resolution",
            "type": "select",
            "required": true,
            "options": [
              "Auto",
              "Manual",
              "AI assisted",
              "Custom function",
              "Discard",
              "Extend"
            ],
            "note": "Auto | Manual | AI assisted | Custom function | Discard | Extend"
          },
          {
            "key": "transform_function",
            "label": "Transform function",
            "type": "text",
            "required": false,
            "note": "Python or SQL transformation for Type 2 conflicts"
          },
          {
            "key": "lookup_table",
            "label": "Lookup table",
            "type": "text",
            "required": false,
            "note": "Value translation table for semantic conflicts e.g. 1Male, 2Female"
          }
        ]
      },
      {
        "id": "validation_report_review",
        "title": "Validation Report Review Form",
        "purpose": "Capture and save validation report review form data.",
        "fields": [
          {
            "key": "migration_job",
            "label": "Migration job",
            "type": "text",
            "required": true,
            "note": "Job being reviewed"
          },
          {
            "key": "error_record",
            "label": "Error record",
            "type": "text",
            "required": true,
            "note": "Source record with error"
          },
          {
            "key": "error_type",
            "label": "Error type",
            "type": "select",
            "required": true,
            "options": [
              "Validation",
              "Transformation",
              "Reference",
              "Duplicate",
              "Encoding"
            ],
            "note": "Validation | Transformation | Reference | Duplicate | Encoding"
          },
          {
            "key": "error_message",
            "label": "Error message",
            "type": "text",
            "required": true,
            "note": "Detailed error description"
          },
          {
            "key": "resolution_action",
            "label": "Resolution action",
            "type": "select",
            "required": true,
            "options": [
              "Fix source data",
              "Skip record",
              "Manual entry",
              "Map differently"
            ],
            "note": "Fix source data | Skip record | Manual entry | Map differently"
          },
          {
            "key": "resolution_notes",
            "label": "Resolution notes",
            "type": "text",
            "required": false,
            "note": "How this error was resolved"
          }
        ]
      },
      {
        "id": "migration_approval",
        "title": "Migration Approval Form",
        "purpose": "Capture and save migration approval form data.",
        "fields": [
          {
            "key": "migration_job",
            "label": "Migration job",
            "type": "text",
            "required": true,
            "note": "Job being approved for live migration"
          },
          {
            "key": "dry_run_summary",
            "label": "Dry run summary",
            "type": "select",
            "required": true,
            "options": [
              "Records passed",
              "Failed",
              "Skipped"
            ],
            "note": "Records passed | Failed | Skipped"
          },
          {
            "key": "snapshot_id",
            "label": "Snapshot ID",
            "type": "text",
            "required": true,
            "note": "Pre-migration database snapshot reference - for rollback"
          },
          {
            "key": "schedule_migration",
            "label": "Schedule migration",
            "type": "datetime-local",
            "required": true,
            "note": "When to run the live migration - typically overnight"
          },
          {
            "key": "migration_admin_approval",
            "label": "Migration admin approval",
            "type": "text",
            "required": true,
            "note": "Tenant migration administrator sign-off"
          },
          {
            "key": "medilink_engineer_approval",
            "label": "Medilink engineer approval",
            "type": "text",
            "required": true,
            "note": "Medilink co-approval - dual authorisation required"
          }
        ]
      }
    ]
  },
  {
    "id": 67,
    "name": "Quality Assurance",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Quality Assurance records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "incident_report",
        "title": "Incident Report Form",
        "purpose": "Capture and save incident report form data.",
        "fields": [
          {
            "key": "incident_date",
            "label": "Incident date",
            "type": "date",
            "required": true,
            "note": "Date incident occurred"
          },
          {
            "key": "incident_time",
            "label": "Incident time",
            "type": "time",
            "required": false,
            "note": "Approximate time if known"
          },
          {
            "key": "patient_involved",
            "label": "Patient involved",
            "type": "text",
            "required": false,
            "note": "Patient MRN - blank for staff-only incidents"
          },
          {
            "key": "location",
            "label": "Location",
            "type": "select",
            "required": true,
            "note": "Department or area where incident occurred"
          },
          {
            "key": "incident_type",
            "label": "Incident type",
            "type": "select",
            "required": true,
            "options": [
              "Medication error",
              "Fall",
              "Pressure injury",
              "Wrong site",
              "HAI",
              "Equipment failure",
              "Near miss",
              "Complaint"
            ],
            "note": "Medication error | Fall | Pressure injury | Wrong site | HAI | Equipment failure | Near miss | Complaint"
          },
          {
            "key": "severity",
            "label": "Severity",
            "type": "select",
            "required": true,
            "options": [
              "Near miss",
              "Minor",
              "Moderate",
              "Major",
              "Sentinel event"
            ],
            "note": "Near miss | Minor | Moderate | Major | Sentinel event"
          },
          {
            "key": "description",
            "label": "Description",
            "type": "textarea",
            "required": true,
            "note": "Detailed, factual account of what happened"
          },
          {
            "key": "immediate_actions_taken",
            "label": "Immediate actions taken",
            "type": "textarea",
            "required": true,
            "note": "What was done immediately after the incident"
          },
          {
            "key": "patient_outcome",
            "label": "Patient outcome",
            "type": "text",
            "required": false,
            "note": "Effect on patient if applicable"
          }
        ]
      },
      {
        "id": "root_cause_analysis_rca",
        "title": "Root Cause Analysis (RCA) Form",
        "purpose": "Capture and save root cause analysis (rca) form data.",
        "fields": [
          {
            "key": "incident",
            "label": "Incident",
            "type": "text",
            "required": true,
            "note": "Linked incident being investigated"
          },
          {
            "key": "rca_team_members",
            "label": "RCA team members",
            "type": "text",
            "required": true,
            "note": "All members of the investigation team"
          },
          {
            "key": "rca_methodology",
            "label": "RCA methodology",
            "type": "select",
            "required": true,
            "options": [
              "Fishbone",
              "5 Whys",
              "FMEA",
              "Fault tree",
              "London Protocol"
            ],
            "note": "Fishbone | 5 Whys | FMEA | Fault tree | London Protocol"
          },
          {
            "key": "event_timeline",
            "label": "Event timeline",
            "type": "text",
            "required": true,
            "note": "Chronological sequence of events - time, event, person"
          },
          {
            "key": "contributing_factors",
            "label": "Contributing factors",
            "type": "text",
            "required": true,
            "options": [
              "Per category: Patient",
              "Staff",
              "Environment",
              "Equipment",
              "Communication"
            ],
            "note": "Per category: Patient | Staff | Environment | Equipment | Communication"
          },
          {
            "key": "root_causes",
            "label": "Root causes",
            "type": "textarea",
            "required": true,
            "note": "Identified fundamental causes"
          },
          {
            "key": "recommendations",
            "label": "Recommendations",
            "type": "text",
            "required": true,
            "note": "Action, responsible person, due date, priority per recommendation"
          },
          {
            "key": "lessons_learned",
            "label": "Lessons learned",
            "type": "textarea",
            "required": true,
            "note": "Key learnings for system-wide sharing"
          }
        ]
      },
      {
        "id": "clinical_audit",
        "title": "Clinical Audit Form",
        "purpose": "Capture and save clinical audit form data.",
        "fields": [
          {
            "key": "audit_title",
            "label": "Audit title",
            "type": "text",
            "required": true,
            "note": "Name of the audit e.g. Hand Hygiene Compliance Audit"
          },
          {
            "key": "audit_topic",
            "label": "Audit topic",
            "type": "text",
            "required": true,
            "note": "Clinical area or process being audited"
          },
          {
            "key": "standard_or_criteria",
            "label": "Standard or criteria",
            "type": "textarea",
            "required": true,
            "note": "What standard is being measured against"
          },
          {
            "key": "sample_size",
            "label": "Sample size",
            "type": "number",
            "required": true,
            "note": "Number of records or observations in the audit"
          },
          {
            "key": "audit_period",
            "label": "Audit period",
            "type": "text",
            "required": true,
            "note": "Data collection period"
          },
          {
            "key": "audit_findings",
            "label": "Audit findings",
            "type": "text",
            "required": true,
            "note": "Per criterion: compliance %, numerator, denominator, notes"
          },
          {
            "key": "recommendations",
            "label": "Recommendations",
            "type": "textarea",
            "required": true,
            "note": "What needs to change based on findings"
          },
          {
            "key": "action_plan",
            "label": "Action plan",
            "type": "text",
            "required": true,
            "note": "Specific actions with owner and due date"
          },
          {
            "key": "re_audit_date",
            "label": "Re-audit date",
            "type": "date",
            "required": true,
            "note": "When to re-audit to measure improvement"
          }
        ]
      },
      {
        "id": "accreditation_checklist",
        "title": "Accreditation Checklist Form",
        "purpose": "Capture and save accreditation checklist form data.",
        "fields": [
          {
            "key": "accreditation_body",
            "label": "Accreditation body",
            "type": "select",
            "required": true,
            "options": [
              "KQMH",
              "JCI",
              "ISO 9001",
              "SafeCare",
              "WHO SARA"
            ],
            "note": "KQMH | JCI | ISO 9001 | SafeCare | WHO SARA"
          },
          {
            "key": "standard_code",
            "label": "Standard code",
            "type": "text",
            "required": true,
            "note": "Standard item code"
          },
          {
            "key": "requirement",
            "label": "Requirement",
            "type": "text",
            "required": true,
            "note": "Full standard requirement text"
          },
          {
            "key": "compliance_status",
            "label": "Compliance status",
            "type": "select",
            "required": true,
            "options": [
              "Compliant",
              "Partially compliant",
              "Non-compliant",
              "Not applicable"
            ],
            "note": "Compliant | Partially compliant | Non-compliant | Not applicable"
          },
          {
            "key": "evidence_description",
            "label": "Evidence description",
            "type": "textarea",
            "required": true,
            "note": "What evidence demonstrates compliance"
          },
          {
            "key": "evidence_documents",
            "label": "Evidence documents",
            "type": "text",
            "required": false,
            "note": "Upload supporting documents"
          },
          {
            "key": "gap_description",
            "label": "Gap description",
            "type": "textarea",
            "required": false,
            "note": "What is missing for full compliance - required if not compliant"
          },
          {
            "key": "target_compliance_date",
            "label": "Target compliance date",
            "type": "date",
            "required": false,
            "note": "When full compliance will be achieved"
          }
        ]
      }
    ]
  },
  {
    "id": 68,
    "name": "Paediatrics",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Paediatrics records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "growth_monitoring",
        "title": "Growth Monitoring Form",
        "purpose": "Capture and save growth monitoring form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Auto-filled - child patient"
          },
          {
            "key": "age_months",
            "label": "Age (months)",
            "type": "text",
            "required": true,
            "note": "Auto-calculated from date of birth"
          },
          {
            "key": "weight_kg",
            "label": "Weight (kg)",
            "type": "number",
            "required": true,
            "note": "Weight to 3 decimal places for infants"
          },
          {
            "key": "height_length_cm",
            "label": "Height / Length (cm)",
            "type": "number",
            "required": true,
            "note": "Recumbent length for under 2 years, standing height for 2"
          },
          {
            "key": "head_circumference_cm",
            "label": "Head circumference (cm)",
            "type": "number",
            "required": false,
            "note": "For children under 5 years"
          },
          {
            "key": "muac_cm",
            "label": "MUAC (cm)",
            "type": "number",
            "required": false,
            "note": "Mid-upper arm circumference - SAM screening"
          },
          {
            "key": "oedema_present",
            "label": "Oedema present",
            "type": "checkbox",
            "required": true,
            "note": "Bilateral pitting oedema - sign of kwashiorkor"
          },
          {
            "key": "weight_for_age_z_score",
            "label": "Weight-for-age z-score",
            "type": "text",
            "required": true,
            "note": "Auto-calculated from WHO Child Growth Standards"
          },
          {
            "key": "height_for_age_z_score",
            "label": "Height-for-age z-score",
            "type": "text",
            "required": true,
            "note": "Stunting indicator"
          },
          {
            "key": "weight_for_height_z_score",
            "label": "Weight-for-height z-score",
            "type": "text",
            "required": true,
            "note": "Wasting indicator"
          },
          {
            "key": "nutritional_status",
            "label": "Nutritional status",
            "type": "text",
            "required": true,
            "options": [
              "Normal",
              "Mild",
              "Moderate",
              "Severe malnutrition",
              "Overweight"
            ],
            "note": "Normal | Mild | Moderate | Severe malnutrition | Overweight"
          }
        ]
      },
      {
        "id": "immunisation_record",
        "title": "Immunisation Record Form",
        "purpose": "Capture and save immunisation record form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Child patient - auto-filled"
          },
          {
            "key": "vaccine",
            "label": "Vaccine",
            "type": "select",
            "required": true,
            "options": [
              "BCG",
              "OPV0",
              "HepB birth",
              "Penta",
              "PCV",
              "Rota",
              "MR",
              "Yellow Fever",
              "Others"
            ],
            "note": "BCG | OPV0 | HepB birth | Penta | PCV | Rota | MR | Yellow Fever | Others"
          },
          {
            "key": "dose_number",
            "label": "Dose number",
            "type": "select",
            "required": true,
            "options": [
              "Dose 1",
              "2",
              "3",
              "Booster per Kenya EPI schedule"
            ],
            "note": "Dose 1 | 2 | 3 | Booster per Kenya EPI schedule"
          },
          {
            "key": "date_administered",
            "label": "Date administered",
            "type": "date",
            "required": true,
            "note": "Date vaccine was given"
          },
          {
            "key": "batch_number",
            "label": "Batch number",
            "type": "text",
            "required": true,
            "note": "Vaccine batch for traceability"
          },
          {
            "key": "expiry_date",
            "label": "Expiry date",
            "type": "date",
            "required": true,
            "note": "Vaccine vial expiry date"
          },
          {
            "key": "administration_site",
            "label": "Administration site",
            "type": "select",
            "required": true,
            "options": [
              "Left deltoid",
              "Right anterolateral thigh",
              "Oral"
            ],
            "note": "Left deltoid | Right anterolateral thigh | Oral"
          },
          {
            "key": "route",
            "label": "Route",
            "type": "select",
            "required": true,
            "options": [
              "IM",
              "SC",
              "ID",
              "Oral",
              "Intranasal"
            ],
            "note": "IM | SC | ID | Oral | Intranasal"
          },
          {
            "key": "administered_by",
            "label": "Administered by",
            "type": "text",
            "required": true,
            "note": "Auto-filled - vaccinating nurse"
          },
          {
            "key": "adverse_reaction_noted",
            "label": "Adverse reaction noted",
            "type": "text",
            "required": false,
            "note": "Any immediate adverse events observed"
          }
        ]
      },
      {
        "id": "imci_assessment",
        "title": "IMCI Assessment Form",
        "purpose": "Capture and save imci assessment form data.",
        "fields": [
          {
            "key": "age_of_child",
            "label": "Age of child",
            "type": "text",
            "required": true,
            "note": "Auto-calculated - IMCI applies to 2 months to 5 years"
          },
          {
            "key": "danger_signs",
            "label": "Danger signs",
            "type": "text",
            "required": true,
            "note": "Cannot feed | Vomits everything | Convulsions | Lethargic/unconscious"
          },
          {
            "key": "main_symptoms",
            "label": "Main symptoms",
            "type": "text",
            "required": true,
            "note": "Cough | Diarrhoea | Fever | Ear problem | Malnutrition/anaemia"
          },
          {
            "key": "cough_duration_days",
            "label": "Cough duration (days)",
            "type": "number",
            "required": false,
            "note": "If cough present"
          },
          {
            "key": "diarrhoea_duration_days",
            "label": "Diarrhoea duration (days)",
            "type": "number",
            "required": false,
            "note": "If diarrhoea present"
          },
          {
            "key": "fever_duration_days",
            "label": "Fever duration (days)",
            "type": "number",
            "required": false,
            "note": "If fever present"
          },
          {
            "key": "malaria_rdt_result",
            "label": "Malaria RDT result",
            "type": "select",
            "required": false,
            "options": [
              "Positive",
              "Negative",
              "Not done"
            ],
            "note": "Positive | Negative | Not done"
          },
          {
            "key": "imci_classification",
            "label": "IMCI classification",
            "type": "text",
            "required": true,
            "note": "IMCI disease classification based on findings"
          },
          {
            "key": "treatment",
            "label": "Treatment",
            "type": "text",
            "required": true,
            "note": "IMCI standard treatment per classification"
          }
        ]
      }
    ]
  },
  {
    "id": 69,
    "name": "Home Care",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Home Care records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "home_care_plan",
        "title": "Home Care Plan Form",
        "purpose": "Capture and save home care plan form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Discharged patient - auto-filled"
          },
          {
            "key": "linked_discharge_summary",
            "label": "Linked discharge summary",
            "type": "text",
            "required": false,
            "note": "Auto-linked from discharge"
          },
          {
            "key": "assigned_nurse",
            "label": "Assigned nurse",
            "type": "select",
            "required": true,
            "note": "Primary home care nurse"
          },
          {
            "key": "start_date",
            "label": "Start date",
            "type": "date",
            "required": true,
            "note": "Home care commencement date"
          },
          {
            "key": "services_required",
            "label": "Services required",
            "type": "text",
            "required": true,
            "note": "Wound care | Medication | Physiotherapy | Palliative | Monitoring | Dialysis"
          },
          {
            "key": "visit_frequency",
            "label": "Visit frequency",
            "type": "select",
            "required": true,
            "options": [
              "Daily",
              "Alternate days",
              "Twice weekly",
              "Weekly"
            ],
            "note": "Daily | Alternate days | Twice weekly | Weekly"
          },
          {
            "key": "equipment_to_provide",
            "label": "Equipment to provide",
            "type": "text",
            "required": false,
            "note": "Equipment name, delivery date, return date"
          },
          {
            "key": "goals",
            "label": "Goals",
            "type": "textarea",
            "required": true,
            "note": "Recovery targets and measurable outcomes"
          },
          {
            "key": "emergency_escalation_plan",
            "label": "Emergency escalation plan",
            "type": "textarea",
            "required": true,
            "note": "Criteria for calling for help and contact numbers"
          }
        ]
      },
      {
        "id": "home_visit_record",
        "title": "Home Visit Record Form",
        "purpose": "Capture and save home visit record form data.",
        "fields": [
          {
            "key": "care_plan",
            "label": "Care plan",
            "type": "text",
            "required": true,
            "note": "Auto-linked plan"
          },
          {
            "key": "visit_date",
            "label": "Visit date",
            "type": "date",
            "required": true,
            "note": "Date of visit"
          },
          {
            "key": "gps_location",
            "label": "GPS location",
            "type": "text",
            "required": true,
            "note": "Auto-capture GPS at visit - confirms home location"
          },
          {
            "key": "visit_start_time",
            "label": "Visit start time",
            "type": "time",
            "required": true,
            "note": "Arrival time"
          },
          {
            "key": "visit_end_time",
            "label": "Visit end time",
            "type": "time",
            "required": true,
            "note": "Departure time"
          },
          {
            "key": "vital_signs",
            "label": "Vital signs",
            "type": "text",
            "required": true,
            "options": [
              "BP",
              "HR",
              "Temp",
              "SpO2",
              "Weight"
            ],
            "note": "BP | HR | Temp | SpO2 | Weight"
          },
          {
            "key": "clinical_findings",
            "label": "Clinical findings",
            "type": "textarea",
            "required": true,
            "note": "Assessment findings"
          },
          {
            "key": "interventions_performed",
            "label": "Interventions performed",
            "type": "textarea",
            "required": true,
            "note": "Care activities done - wound care, injections, monitoring"
          },
          {
            "key": "medications_given",
            "label": "Medications given",
            "type": "text",
            "required": false,
            "note": "Drugs administered during visit"
          },
          {
            "key": "patient_concerns",
            "label": "Patient concerns",
            "type": "text",
            "required": false,
            "note": "Issues raised by patient or caregiver"
          },
          {
            "key": "escalation_required",
            "label": "Escalation required",
            "type": "text",
            "required": true,
            "options": [
              "Yes - needs hospital",
              "No - continue at home"
            ],
            "note": "Yes - needs hospital | No - continue at home"
          },
          {
            "key": "escalation_reason",
            "label": "Escalation reason",
            "type": "text",
            "required": false,
            "note": "Clinical reason if escalation needed"
          }
        ]
      }
    ]
  },
  {
    "id": 70,
    "name": "Clinical Research",
    "premium": false,
    "stages": [
      {
        "id": "stage_1",
        "label": "Data Capture",
        "description": "Capture Clinical Research records from the documented HMIS form catalogue.",
        "vitalsCollected": "None",
        "servicesProvided": "Form submission and record persistence",
        "queueRouting": "As configured by workflow",
        "interModuleLinks": "Shared backend module action record"
      }
    ],
    "forms": [
      {
        "id": "research_protocol_registration",
        "title": "Research Protocol Registration Form",
        "purpose": "Capture and save research protocol registration form data.",
        "fields": [
          {
            "key": "protocol_number",
            "label": "Protocol number",
            "type": "text",
            "required": true,
            "note": "Unique protocol identifier"
          },
          {
            "key": "full_title",
            "label": "Full title",
            "type": "textarea",
            "required": true,
            "note": "Complete protocol title"
          },
          {
            "key": "short_title",
            "label": "Short title",
            "type": "text",
            "required": true,
            "note": "Abbreviated title for display"
          },
          {
            "key": "study_type",
            "label": "Study type",
            "type": "select",
            "required": true,
            "options": [
              "Interventional",
              "Observational",
              "Diagnostic",
              "Registry",
              "Survey"
            ],
            "note": "Interventional | Observational | Diagnostic | Registry | Survey"
          },
          {
            "key": "phase",
            "label": "Phase",
            "type": "select",
            "required": false,
            "options": [
              "I",
              "II",
              "III",
              "IV",
              "Not applicable - for clinical trials"
            ],
            "note": "I | II | III | IV | Not applicable - for clinical trials"
          },
          {
            "key": "sponsor",
            "label": "Sponsor",
            "type": "text",
            "required": true,
            "note": "Funding organisation or sponsor"
          },
          {
            "key": "principal_investigator",
            "label": "Principal investigator",
            "type": "select",
            "required": true,
            "note": "Select from qualified staff"
          },
          {
            "key": "irb_approval_number",
            "label": "IRB approval number",
            "type": "text",
            "required": true,
            "note": "Ethics committee approval reference"
          },
          {
            "key": "irb_approval_date",
            "label": "IRB approval date",
            "type": "date",
            "required": true,
            "note": "Date ethics approval was granted"
          },
          {
            "key": "irb_expiry_date",
            "label": "IRB expiry date",
            "type": "date",
            "required": true,
            "note": "Ethics approval expiry - system sends renewal alerts"
          },
          {
            "key": "target_enrolment",
            "label": "Target enrolment",
            "type": "number",
            "required": true,
            "note": "Number of participants to recruit"
          },
          {
            "key": "inclusion_criteria",
            "label": "Inclusion criteria",
            "type": "textarea",
            "required": true,
            "note": "Who may participate"
          },
          {
            "key": "exclusion_criteria",
            "label": "Exclusion criteria",
            "type": "textarea",
            "required": true,
            "note": "Who may not participate"
          }
        ]
      },
      {
        "id": "patient_enrolment",
        "title": "Patient Enrolment Form",
        "purpose": "Capture and save patient enrolment form data.",
        "fields": [
          {
            "key": "patient",
            "label": "Patient",
            "type": "text",
            "required": true,
            "note": "Patient MRN - check inclusion/exclusion criteria"
          },
          {
            "key": "protocol",
            "label": "Protocol",
            "type": "text",
            "required": true,
            "note": "Study being enrolled into"
          },
          {
            "key": "screen_date",
            "label": "Screen date",
            "type": "date",
            "required": true,
            "note": "Date screening was performed"
          },
          {
            "key": "screening_passed",
            "label": "Screening passed",
            "type": "text",
            "required": true,
            "options": [
              "Yes - enrol",
              "No - screen failure"
            ],
            "note": "Yes - enrol | No - screen failure"
          },
          {
            "key": "screen_failure_reason",
            "label": "Screen failure reason",
            "type": "text",
            "required": false,
            "note": "If failed - which criterion was not met"
          },
          {
            "key": "consent_record",
            "label": "Consent record",
            "type": "text",
            "required": true,
            "note": "Research consent must be recorded first"
          },
          {
            "key": "study_arm",
            "label": "Study arm",
            "type": "select",
            "required": false,
            "options": [
              "Treatment",
              "Placebo",
              "Control - for randomised trials"
            ],
            "note": "Treatment | Placebo | Control - for randomised trials"
          },
          {
            "key": "enrolment_date",
            "label": "Enrolment date",
            "type": "date",
            "required": true,
            "note": "Date patient officially enrolled"
          }
        ]
      },
      {
        "id": "adverse_event_report",
        "title": "Adverse Event Report Form",
        "purpose": "Capture and save adverse event report form data.",
        "fields": [
          {
            "key": "participant",
            "label": "Participant",
            "type": "text",
            "required": true,
            "note": "Study participant"
          },
          {
            "key": "ae_description",
            "label": "AE description",
            "type": "textarea",
            "required": true,
            "note": "Detailed description of adverse event"
          },
          {
            "key": "onset_date",
            "label": "Onset date",
            "type": "date",
            "required": true,
            "note": "When the AE began"
          },
          {
            "key": "ctcae_grade",
            "label": "CTCAE grade",
            "type": "select",
            "required": true,
            "options": [
              "Grade 1 (mild)",
              "2",
              "3",
              "4",
              "5 (death)"
            ],
            "note": "Grade 1 (mild) | 2 | 3 | 4 | 5 (death)"
          },
          {
            "key": "is_serious",
            "label": "Is serious",
            "type": "text",
            "required": true,
            "options": [
              "Yes (SAE)",
              "No (AE) - serious = hospitalisation, life-threatening, death, disability"
            ],
            "note": "Yes (SAE) | No (AE) - serious = hospitalisation, life-threatening, death, disability"
          },
          {
            "key": "sae_criteria_met",
            "label": "SAE criteria met",
            "type": "text",
            "required": false,
            "note": "Death | Life-threatening | Hospitalisation | Disability | Congenital"
          },
          {
            "key": "relatedness_to_study",
            "label": "Relatedness to study",
            "type": "select",
            "required": true,
            "options": [
              "Unrelated",
              "Unlikely",
              "Possible",
              "Probable",
              "Definite"
            ],
            "note": "Unrelated | Unlikely | Possible | Probable | Definite"
          },
          {
            "key": "action_taken",
            "label": "Action taken",
            "type": "select",
            "required": true,
            "options": [
              "None",
              "Dose reduced",
              "Drug stopped",
              "Treated symptomatically"
            ],
            "note": "None | Dose reduced | Drug stopped | Treated symptomatically"
          },
          {
            "key": "outcome",
            "label": "Outcome",
            "type": "select",
            "required": true,
            "options": [
              "Resolved",
              "Resolving",
              "Not resolved",
              "Fatal",
              "Unknown"
            ],
            "note": "Resolved | Resolving | Not resolved | Fatal | Unknown"
          },
          {
            "key": "reported_to_sponsor",
            "label": "Reported to sponsor",
            "type": "datetime",
            "required": false,
            "note": "When SAE was reported to study sponsor - required within 24h for SAEs"
          }
        ]
      }
    ]
  }
];

// src/modules/workflowCatalog.ts
var stageSet = (labels) => labels.map((label, i) => ({
  id: `stage_${i + 1}`,
  label,
  description: `${label} stage`,
  vitalsCollected: "None",
  servicesProvided: "-",
  queueRouting: "-",
  interModuleLinks: "-"
}));
var genderOptions = ["Male", "Female", "Other"];
var patientSearchFields = [
  { key: "search_reg_no", label: "Search Reg No", type: "text" },
  { key: "search_national_id", label: "Search National ID", type: "text" },
  { key: "search_phone", label: "Search Phone", type: "tel" },
  { key: "search_name", label: "Search Name", type: "text" }
];
var vitalsFields = [
  { key: "bp", label: "Blood Pressure", type: "text" },
  { key: "temperature", label: "Temperature", type: "text" },
  { key: "pulse", label: "Pulse", type: "text" },
  { key: "oxygen_saturation", label: "Oxygen Saturation", type: "text" },
  { key: "respiratory_rate", label: "Respiratory Rate", type: "text" },
  { key: "blood_sugar", label: "Blood Sugar", type: "text" },
  { key: "weight", label: "Weight", type: "text" },
  { key: "height", label: "Height", type: "text" }
];
var modules = [
  {
    id: 1,
    name: "Patient Registration",
    premium: false,
    stages: [
      {
        id: "stage_1",
        label: "Search Existing Patient",
        description: "Enter Reg No, National ID, Phone, or Name to avoid duplicates and auto-load matching profile.",
        vitalsCollected: "None",
        servicesProvided: "Auto-fill profile and duplicate check",
        queueRouting: "If existing, queue to OPD",
        interModuleLinks: "EHR history view"
      },
      {
        id: "stage_2",
        label: "New Patient Data Entry",
        description: "Fill personal details, emergency contacts, medical baseline, and upload profile photo/ID.",
        vitalsCollected: "None",
        servicesProvided: "Generate unique Reg No and QR code",
        queueRouting: "Auto-queue to OPD",
        interModuleLinks: "Create initial EHR patient record"
      },
      {
        id: "stage_3",
        label: "Verification & Consent",
        description: "Run duplicate/KYC checks and capture data sharing + communication consent for compliance.",
        vitalsCollected: "None",
        servicesProvided: "KYC verification and consent capture",
        queueRouting: "If complete, route to OPD",
        interModuleLinks: "Patient Portal access eligibility (premium)"
      },
      {
        id: "stage_4",
        label: "Assignment",
        description: "Set preferred hospital and physician, verify insurance, and assess urgency routing direction.",
        vitalsCollected: "None",
        servicesProvided: "Insurance verification and assignment",
        queueRouting: "Queue to Out-Patient or Emergency based on urgency",
        interModuleLinks: "Appointments module linkage"
      },
      {
        id: "stage_5",
        label: "Save & Notify",
        description: "Persist encrypted patient profile and send onboarding communications to patient/guardian.",
        vitalsCollected: "None",
        servicesProvided: "Send welcome SMS/email and print ID card",
        queueRouting: "Patient ready for care flow",
        interModuleLinks: "Main DB app sync and notifications"
      },
      {
        id: "stage_6",
        label: "Completion",
        description: "Close registration transaction and finalize routing token for next care touchpoint.",
        vitalsCollected: "None",
        servicesProvided: "-",
        queueRouting: "Direct queue to OPD",
        interModuleLinks: "Audit log entry"
      }
    ],
    forms: [
      {
        id: "new_patient_registration",
        title: "New Patient Registration Form",
        purpose: "Collect complete demographic and medical baseline details for new patient onboarding.",
        fields: [
          {
            key: "registration_type",
            label: "Registration Type",
            type: "select",
            required: true,
            options: ["NEW", "RETURNING", "EMERGENCY", "REFERRAL", "CORPORATE"]
          },
          { key: "patient_code", label: "Permanent MRN", type: "text", disabled: true, note: "Generated by backend after save" },
          { key: "full_name", label: "Full Name", type: "text", required: true },
          { key: "date_of_birth", label: "Date of Birth", type: "date", required: true },
          { key: "gender", label: "Gender", type: "select", options: genderOptions, required: true },
          { key: "national_id_passport", label: "National ID / Passport", type: "text" },
          { key: "phone", label: "Phone Number", type: "tel", required: true, note: "unique" },
          { key: "email", label: "Email", type: "email", note: "unique" },
          { key: "physical_address", label: "Physical Address", type: "text" },
          { key: "county", label: "County / Location", type: "text" },
          { key: "marital_status", label: "Marital Status", type: "text" },
          { key: "occupation", label: "Occupation", type: "text" },
          { key: "emergency_contact_name", label: "Emergency Contact Name", type: "text", required: true },
          { key: "emergency_contact_phone", label: "Emergency Contact Phone", type: "tel", required: true },
          { key: "emergency_contact_relationship", label: "Emergency Contact Relationship", type: "text" },
          { key: "blood_group", label: "Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Not Sure", "Unknown"] },
          { key: "allergies", label: "Allergies", type: "textarea" },
          { key: "chronic_conditions", label: "Chronic Conditions", type: "textarea" },
          { key: "current_medications", label: "Current Medications", type: "textarea" },
          { key: "past_medical_history", label: "Past Medical History", type: "textarea" },
          { key: "surgeries", label: "Surgeries", type: "textarea" },
          { key: "photo_url", label: "Patient Photo / Webcam Capture Reference", type: "text", note: "Attach uploaded photo URL or webcam capture reference for ID card and wristband" },
          {
            key: "vulnerability_flags",
            label: "Vulnerability Flags",
            type: "textarea",
            note: "Comma-separated: Elderly 70+, Pregnant, Disability, Requires interpreter, Requires wheelchair, Visual impairment, Hearing impairment, Latex allergy"
          },
          { key: "insurance_provider", label: "Insurance Provider", type: "text" },
          { key: "insurance_member_id", label: "Insurance Member ID", type: "text" },
          { key: "insurance_coverage_type", label: "Insurance Coverage Type", type: "text" },
          { key: "insurance_expiry", label: "Insurance Expiry Date", type: "date" },
          { key: "insurance_copay_percent", label: "Insurance Co-pay %", type: "number" },
          { key: "employer", label: "Employer (Corporate Cover)", type: "text" },
          { key: "preferred_hospital", label: "Preferred Hospital/Clinic", type: "text" },
          { key: "assigned_primary_physician", label: "Assigned Primary Physician", type: "text" },
          { key: "referral_source", label: "Referral Source", type: "text" },
          { key: "facility_link_note", label: "Facility Link Note", type: "textarea" },
          {
            key: "consultation_fee_paid",
            label: "Consultation Fee Paid (Billing Receipt)",
            type: "select",
            required: true,
            options: ["True", "False"]
          },
          { key: "consent_data_sharing", label: "Consent: Data Sharing", type: "checkbox", required: true },
          { key: "consent_marketing", label: "Consent: Marketing", type: "checkbox", required: true },
          { key: "consent_treatment", label: "Consent: Treatment", type: "checkbox" },
          { key: "consent_version", label: "Consent Version", type: "text" },
          { key: "consent_accepted_at", label: "Consent Accepted Date", type: "date" },
          {
            key: "portal_access_enabled",
            label: "Portal Access Enabled",
            type: "select",
            options: ["True", "False"]
          },
          { key: "portal_phone", label: "Portal SMS Phone", type: "tel", note: "Temporary patient PIN is sent to this phone after registration" },
          {
            key: "duplicate_override_reason",
            label: "Duplicate Override Reason",
            type: "textarea",
            note: "Required only when duplicate is detected"
          }
        ]
      },
      {
        id: "existing_patient_update",
        title: "Existing Patient Search/Update Form",
        purpose: "Open existing patient and update fields before routing to next module.",
        fields: [
          ...patientSearchFields,
          { key: "updated_profile_fields", label: "Updated Profile Fields", type: "textarea" },
          {
            key: "next_queue_route",
            label: "Next Queue Route",
            type: "select",
            options: ["Out-Patient", "Emergency"]
          }
        ]
      }
    ]
  },
  {
    id: 2,
    name: "In-Patient",
    premium: true,
    stages: stageSet(["Initiation", "Assessment", "Monitoring", "Treatment", "Discharge", "Completion"]),
    forms: [
      {
        id: "admission_form",
        title: "Admission Form",
        purpose: "Capture admission and bed allocation.",
        fields: [
          ...patientSearchFields,
          {
            key: "admission_type",
            label: "Admission Type",
            type: "select",
            required: true,
            options: ["ELECTIVE", "EMERGENCY", "REFERRAL", "DIRECT"]
          },
          { key: "admission_reason", label: "Admission Reason", type: "textarea", required: true },
          { key: "admitting_doctor", label: "Admitting Doctor", type: "text", required: true },
          { key: "admission_datetime", label: "Admission Date/Time", type: "datetime-local", required: true },
          { key: "expected_length_of_stay", label: "Expected Length of Stay (days)", type: "number" },
          { key: "initial_diagnosis", label: "Initial Diagnosis", type: "textarea", required: true },
          ...vitalsFields,
          { key: "ward_selection", label: "Ward Selection", type: "text", required: true },
          { key: "bed_selection", label: "Bed Selection", type: "text", required: true },
          {
            key: "payment_mode",
            label: "Payment Mode",
            type: "select",
            options: ["CASH", "INSURANCE", "CORPORATE", "M-PESA"]
          },
          { key: "initial_deposit", label: "Initial Deposit", type: "number" },
          { key: "insurance_check", label: "Insurance Check", type: "checkbox" }
        ]
      },
      {
        id: "daily_care_plan",
        title: "Daily Care Plan Form",
        purpose: "Daily inpatient monitoring and nursing plan.",
        fields: [
          { key: "inpatient_id", label: "Admission / Inpatient ID", type: "text" },
          { key: "patient_pick", label: "Patient Selection", type: "text", required: true },
          ...vitalsFields,
          { key: "medication_schedule", label: "Medication Schedule", type: "textarea" },
          { key: "nursing_notes", label: "Nursing Notes", type: "textarea" },
          { key: "diet_plan", label: "Diet Plan", type: "text" },
          { key: "daily_charge_description", label: "Daily Charge Description", type: "text" },
          { key: "charge_quantity", label: "Charge Quantity", type: "number" },
          { key: "charge_unit_price", label: "Charge Unit Price", type: "number" },
          { key: "transfer_to_bed", label: "Transfer To Bed ID", type: "text" },
          { key: "transfer_reason", label: "Transfer Reason", type: "textarea" },
          { key: "request_discharge", label: "Request Discharge", type: "checkbox" }
        ]
      },
      {
        id: "discharge_form",
        title: "Discharge Form",
        purpose: "Close inpatient journey with summary and follow-up.",
        fields: [
          { key: "inpatient_id", label: "Admission / Inpatient ID", type: "text" },
          { key: "discharge_datetime", label: "Discharge Date/Time", type: "datetime-local", required: true },
          { key: "final_diagnosis", label: "Final Diagnosis", type: "textarea", required: true },
          { key: "discharge_summary", label: "Discharge Summary", type: "textarea", required: true },
          {
            key: "outcome",
            label: "Outcome",
            type: "select",
            options: ["RECOVERED", "REFERRED", "DECEASED", "ABSCONDED"]
          },
          { key: "request_discharge_only", label: "Request Discharge Only", type: "checkbox" },
          { key: "force_discharge", label: "Force Discharge (Admin Override)", type: "checkbox" },
          { key: "follow_up_appointment", label: "Follow-up Appointment", type: "datetime-local" },
          { key: "medications_on_discharge", label: "Medications on Discharge", type: "textarea" },
          { key: "billing_summary", label: "Billing Summary", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 4,
    name: "Appointments",
    premium: false,
    stages: [
      {
        id: "stage_1",
        label: "Booking Initiation",
        description: "Search patient and doctor, then pick an available slot from calendar suggestions.",
        vitalsCollected: "None",
        servicesProvided: "AI slot suggestion",
        queueRouting: "Add to doctor's calendar",
        interModuleLinks: "EHR context"
      },
      {
        id: "stage_2",
        label: "Confirmation",
        description: "Confirm booking details and dispatch appointment confirmation via SMS/email.",
        vitalsCollected: "None",
        servicesProvided: "-",
        queueRouting: "Real-time slot update",
        interModuleLinks: "Patient Portal"
      },
      {
        id: "stage_3",
        label: "Reminder",
        description: "Trigger 24-hour reminder notifications (ring/vibrate and SMS) before appointment time.",
        vitalsCollected: "None",
        servicesProvided: "-",
        queueRouting: "-",
        interModuleLinks: "Pusher notification"
      },
      {
        id: "stage_4",
        label: "Check-in",
        description: "Mark patient as attended at reception and capture quick reception vitals if needed.",
        vitalsCollected: "Basic vitals at reception",
        servicesProvided: "-",
        queueRouting: "Queue to Consultation",
        interModuleLinks: "Out-Patient module"
      },
      {
        id: "stage_5",
        label: "Completion",
        description: "Finalize appointment status and handle no-show follow-up or billing handoff where required.",
        vitalsCollected: "None",
        servicesProvided: "Reschedule if no-show",
        queueRouting: "Queue to Billing if fee",
        interModuleLinks: "Audit log"
      }
    ],
    forms: [
      {
        id: "new_appointment",
        title: "New Appointment Form",
        purpose: "Create appointment from patient + doctor availability with optimized slot selection.",
        fields: [
          ...patientSearchFields,
          { key: "doctor_selection", label: "Doctor Selection", type: "text", required: true },
          { key: "date_time", label: "Date & Time", type: "datetime-local", required: true },
          { key: "appointment_type", label: "Appointment Type", type: "select", required: true, options: ["In-person", "Telemedicine", "Follow-up"] },
          { key: "reason", label: "Reason", type: "textarea" },
          { key: "ai_slot_suggestion", label: "Use AI Slot Suggestion", type: "checkbox" },
          { key: "insurance_prepayment", label: "Insurance / Pre-payment", type: "checkbox" },
          { key: "send_confirmation_sms_email", label: "Send SMS/Email Confirmation", type: "checkbox" },
          { key: "portal_booking", label: "Booked via Patient Portal", type: "checkbox" }
        ]
      },
      {
        id: "appointment_followup",
        title: "Reminder, Check-in & Completion Form",
        purpose: "Manage reminders, attendance check-in, no-show reschedule, and routing to consultation/billing.",
        fields: [
          { key: "appointment_id", label: "Appointment ID", type: "text", required: true },
          { key: "send_24h_reminder", label: "Send 24h Reminder", type: "checkbox" },
          {
            key: "attendance_status",
            label: "Attendance Status",
            type: "select",
            options: ["Attended", "No Show", "Cancelled"]
          },
          { key: "checkin_vitals", label: "Basic Reception Vitals", type: "textarea" },
          {
            key: "next_route",
            label: "Next Route",
            type: "select",
            options: ["Out-Patient Consultation", "In-Patient Admission", "Billing"]
          },
          { key: "billable_fee", label: "Appointment Fee Applicable", type: "checkbox" },
          { key: "new_datetime", label: "New Date/Time", type: "datetime-local" },
          { key: "status_notes", label: "Status / Reschedule Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 36,
    name: "Out-Patient Management (Doctor Consultation)",
    premium: false,
    stages: [
      {
        id: "stage_1",
        label: "Patient Call",
        description: "Call next token from OPD queue and search patient profile before starting consultation.",
        vitalsCollected: "Update vitals",
        servicesProvided: "Review history",
        queueRouting: "-",
        interModuleLinks: "EHR"
      },
      {
        id: "stage_2",
        label: "Consultation",
        description: "Examine patient, establish diagnosis, and define treatment plan for non-admitted care.",
        vitalsCollected: "Full vitals",
        servicesProvided: "Treatment plan",
        queueRouting: "Request lab/pharmacy",
        interModuleLinks: "Queue to Lab or Pharmacy"
      },
      {
        id: "stage_3",
        label: "Prescription",
        description: "Generate medication order and dispensing instructions based on consultation outcome.",
        vitalsCollected: "None",
        servicesProvided: "-",
        queueRouting: "Queue to Pharmacy",
        interModuleLinks: "Pharmacy"
      },
      {
        id: "stage_4",
        label: "Follow-up",
        description: "Plan follow-up schedule and route patient to appointment booking for continuity of care.",
        vitalsCollected: "None",
        servicesProvided: "-",
        queueRouting: "Queue to Appointments",
        interModuleLinks: "Appointments"
      },
      {
        id: "stage_5",
        label: "Completion",
        description: "Save consultation outputs to record, trigger billing path, and notify completion events.",
        vitalsCollected: "None",
        servicesProvided: "-",
        queueRouting: "Queue to Billing",
        interModuleLinks: "Audit log, notification"
      }
    ],
    forms: [
      {
        id: "opd_patient_call",
        title: "OPD Queue Call Form",
        purpose: "Token-based OPD queue call, patient matching, and rapid pre-consult review.",
        fields: [
          { key: "opd_token", label: "OPD Token Number", type: "text", required: true },
          { key: "visit_id", label: "Visit ID (optional)", type: "text" },
          { key: "doctor_id", label: "Doctor ID (optional)", type: "text" },
          ...patientSearchFields,
          { key: "arrival_confirmed", label: "Arrival Confirmed", type: "checkbox", required: true },
          { key: "queue_position", label: "Queue Position", type: "number" },
          { key: "history_snapshot", label: "History Snapshot", type: "textarea" },
          { key: "updated_vitals", label: "Updated Vitals", type: "textarea" }
        ]
      },
      {
        id: "opd_consultation_prescription",
        title: "Consultation, Prescription & Follow-up Form",
        purpose: "Capture doctor consultation, create prescription, and route to lab/pharmacy/appointments.",
        fields: [
          { key: "visit_id", label: "Visit ID (optional)", type: "text" },
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "opd_token", label: "OPD Token (optional)", type: "text" },
          ...vitalsFields,
          { key: "clinical_examination", label: "Clinical Examination", type: "textarea", required: true },
          { key: "diagnosis", label: "Diagnosis", type: "textarea", required: true },
          { key: "treatment_plan", label: "Treatment Plan", type: "textarea", required: true },
          { key: "prescription", label: "Prescription", type: "textarea" },
          { key: "lab_test_name", label: "Lab Test Name", type: "text" },
          { key: "radiology_test_name", label: "Radiology Test Name", type: "text" },
          { key: "consultation_fee", label: "Consultation Fee", type: "number" },
          { key: "consultation_fee_paid", label: "Consultation Fee Paid", type: "checkbox" },
          {
            key: "payment_category",
            label: "Payment Category",
            type: "select",
            options: ["Cash", "Insurance", "Corporate"]
          },
          { key: "referral_type", label: "Referral Type", type: "text" },
          { key: "referral_facility", label: "Referral Facility", type: "text" },
          { key: "followup_datetime", label: "Follow-up Date/Time", type: "datetime-local" },
          {
            key: "next_queue_route",
            label: "Next Queue Route",
            type: "select",
            options: [
              "None",
              "Laboratory",
              "Radiology",
              "Pharmacy",
              "Back to Doctor",
              "Admit to IPD",
              "Refer Externally",
              "Discharge",
              "Billing"
            ]
          },
          { key: "completion_notes", label: "Completion Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 37,
    name: "Maternity (Obstetrics)",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "ANC Registration",
        description: "Register pregnancy, baseline risk, and estimated due date.",
        vitalsCollected: "ANC baseline vitals",
        servicesProvided: "Pregnancy intake + risk stratification",
        queueRouting: "Route to ANC follow-up",
        interModuleLinks: "Registration, EMR, Laboratory, Radiology"
      },
      {
        id: "stage_2",
        label: "ANC Follow-up",
        description: "Capture ANC visits, maternal-fetal monitoring, and evolving risk factors.",
        vitalsCollected: "BP, weight, fundal height, fetal heart rate",
        servicesProvided: "ANC continuity care",
        queueRouting: "Route to lab/radiology/doctor",
        interModuleLinks: "Laboratory, Radiology, EMR"
      },
      {
        id: "stage_3",
        label: "Labor Monitoring",
        description: "Track labor progression and partograph-style observations.",
        vitalsCollected: "Maternal and fetal labor observations",
        servicesProvided: "Labor surveillance",
        queueRouting: "Escalate to delivery or emergency",
        interModuleLinks: "Nursing, Emergency, In-Patient"
      },
      {
        id: "stage_4",
        label: "Delivery & Newborn",
        description: "Document delivery events and auto-link newborn records.",
        vitalsCollected: "Delivery outcome and APGAR",
        servicesProvided: "Delivery documentation + newborn linkage",
        queueRouting: "Route to postnatal/NICU/billing",
        interModuleLinks: "EMR, Billing, In-Patient"
      },
      {
        id: "stage_5",
        label: "Postnatal & Complications",
        description: "Capture postnatal review, maternal/neonatal complications, and follow-up.",
        vitalsCollected: "Postnatal maternal and neonatal checks",
        servicesProvided: "Postnatal stabilization and discharge readiness",
        queueRouting: "Queue to nursing/lab/pharmacy/billing",
        interModuleLinks: "Nursing, Laboratory, Pharmacy, Billing"
      }
    ],
    forms: [
      {
        id: "maternity_pregnancy_registration",
        title: "Pregnancy Registration Form",
        purpose: "Create ANC pregnancy record with EDD, gravidity/parity, and risk profile.",
        fields: [
          ...patientSearchFields,
          { key: "mother_patient_id", label: "Mother Patient ID", type: "text", required: true },
          { key: "lmp_date", label: "Last Menstrual Period (LMP)", type: "date" },
          { key: "estimated_due_date", label: "Estimated Due Date", type: "date" },
          { key: "gestational_age_weeks", label: "Gestational Age (Weeks)", type: "number" },
          { key: "gravidity", label: "Gravidity", type: "number" },
          { key: "parity", label: "Parity", type: "number" },
          {
            key: "risk_level",
            label: "Risk Level",
            type: "select",
            options: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK"]
          },
          { key: "risk_factors", label: "Risk Factors (comma separated)", type: "textarea" },
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "notes", label: "Notes", type: "textarea" },
          {
            key: "next_queue_route",
            label: "Queue to Next Stage",
            type: "select",
            options: ["None", "Laboratory", "Radiology", "Nursing", "Out-Patient Management (Doctor Consultation)", "Emergency", "Billing"]
          }
        ]
      },
      {
        id: "maternity_anc_visit",
        title: "ANC Visit Form",
        purpose: "Capture ANC follow-up findings and ongoing maternal risk.",
        fields: [
          { key: "pregnancy_id", label: "Pregnancy ID", type: "text", required: true },
          { key: "visit_date", label: "Visit Date", type: "date" },
          { key: "gestational_age_weeks", label: "Gestational Age (Weeks)", type: "number" },
          { key: "weight_kg", label: "Weight (Kg)", type: "number" },
          { key: "bp_systolic", label: "BP Systolic", type: "number" },
          { key: "bp_diastolic", label: "BP Diastolic", type: "number" },
          { key: "fundal_height_cm", label: "Fundal Height (cm)", type: "number" },
          { key: "fetal_heart_rate", label: "Fetal Heart Rate", type: "number" },
          { key: "lab_summary", label: "Lab Summary", type: "textarea" },
          { key: "ultrasound_summary", label: "Ultrasound Summary", type: "textarea" },
          { key: "supplements", label: "Supplements", type: "textarea" },
          {
            key: "risk_level",
            label: "Risk Level",
            type: "select",
            options: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK"]
          },
          { key: "risk_factors", label: "Risk Factors", type: "textarea" },
          { key: "notes", label: "Visit Notes", type: "textarea" },
          {
            key: "next_queue_route",
            label: "Queue to Next Stage",
            type: "select",
            options: ["None", "Laboratory", "Radiology", "Nursing", "Out-Patient Management (Doctor Consultation)", "In-Patient", "Emergency", "Billing"]
          }
        ]
      },
      {
        id: "maternity_labor_delivery",
        title: "Labor, Delivery & Newborn Form",
        purpose: "Document labor timeline, delivery details, and newborn outcomes.",
        fields: [
          { key: "pregnancy_id", label: "Pregnancy ID", type: "text", required: true },
          { key: "labor_id", label: "Labor ID (optional)", type: "text" },
          { key: "admission_time", label: "Labor Admission Time", type: "datetime-local" },
          { key: "labor_onset_time", label: "Labor Onset Time", type: "datetime-local" },
          { key: "membrane_rupture_time", label: "Membrane Rupture Time", type: "datetime-local" },
          { key: "midwife_name", label: "Midwife/Nurse Name", type: "text" },
          { key: "delivery_date_time", label: "Delivery Date/Time", type: "datetime-local" },
          {
            key: "mode_of_delivery",
            label: "Mode of Delivery",
            type: "select",
            options: ["VAGINAL", "ASSISTED", "C_SECTION"]
          },
          { key: "delivering_doctor_id", label: "Delivering Doctor ID", type: "text" },
          { key: "estimated_blood_loss_ml", label: "Estimated Blood Loss (ml)", type: "number" },
          { key: "complications", label: "Complications", type: "textarea" },
          { key: "newborn_first_name", label: "Newborn First Name", type: "text" },
          { key: "newborn_last_name", label: "Newborn Last Name", type: "text" },
          { key: "newborn_sex", label: "Newborn Sex", type: "select", options: ["MALE", "FEMALE", "OTHER"] },
          { key: "birth_weight_kg", label: "Birth Weight (Kg)", type: "number" },
          { key: "newborn_length_cm", label: "Length (cm)", type: "number" },
          { key: "head_circumference_cm", label: "Head Circumference (cm)", type: "number" },
          { key: "apgar1", label: "APGAR (1 min)", type: "number" },
          { key: "apgar5", label: "APGAR (5 min)", type: "number" },
          { key: "nicu_transfer", label: "NICU Transfer", type: "checkbox" },
          { key: "newborn_notes", label: "Newborn Notes", type: "textarea" },
          {
            key: "next_queue_route",
            label: "Queue to Next Stage",
            type: "select",
            options: ["None", "Nursing", "In-Patient", "Laboratory", "Pharmacy", "Billing", "Emergency"]
          }
        ]
      },
      {
        id: "maternity_postnatal_complication",
        title: "Postnatal & Complication Form",
        purpose: "Record postnatal reviews and maternal/neonatal complications with severity.",
        fields: [
          { key: "pregnancy_id", label: "Pregnancy ID", type: "text", required: true },
          { key: "mother_patient_id", label: "Mother Patient ID", type: "text" },
          { key: "baby_patient_id", label: "Baby Patient ID", type: "text" },
          { key: "review_date_time", label: "Review Date/Time", type: "datetime-local" },
          { key: "uterine_status", label: "Uterine Status", type: "text" },
          { key: "bleeding_status", label: "Bleeding Status", type: "text" },
          { key: "breastfeeding_status", label: "Breastfeeding Status", type: "text" },
          { key: "maternal_vitals", label: "Maternal Vitals", type: "textarea" },
          { key: "neonatal_vitals", label: "Neonatal Vitals", type: "textarea" },
          { key: "discharge_ready", label: "Discharge Ready", type: "checkbox" },
          { key: "follow_up_date", label: "Follow-up Date", type: "date" },
          { key: "complication_subject", label: "Complication Subject", type: "select", options: ["MATERNAL", "NEONATAL"] },
          { key: "complication_type", label: "Complication Type", type: "text" },
          { key: "complication_severity", label: "Complication Severity", type: "select", options: ["LOW", "MODERATE", "HIGH", "CRITICAL"] },
          { key: "complication_occurred_at", label: "Complication Date/Time", type: "datetime-local" },
          { key: "notes", label: "Notes", type: "textarea" },
          {
            key: "next_queue_route",
            label: "Queue to Next Stage",
            type: "select",
            options: ["None", "Nursing", "Laboratory", "Pharmacy", "In-Patient", "Emergency", "Billing"]
          }
        ]
      }
    ]
  },
  {
    id: 38,
    name: "ICU (Intensive Care Unit)",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "ICU Admission",
        description: "Register ICU transfer source, diagnosis, severity score, and bed activation.",
        vitalsCollected: "Initial critical baseline",
        servicesProvided: "Critical care admission activation",
        queueRouting: "Route to ICU monitoring",
        interModuleLinks: "Emergency, In-Patient, OT"
      },
      {
        id: "stage_2",
        label: "Continuous Monitoring",
        description: "Capture high-frequency ICU vitals and trigger deterioration alerts.",
        vitalsCollected: "HR, BP, RR, SpO2, Temp, CVP, ICP, urine, glucose",
        servicesProvided: "High-acuity bedside monitoring",
        queueRouting: "Escalate alerts to ICU team",
        interModuleLinks: "Nursing, EMR, AI Analytics"
      },
      {
        id: "stage_3",
        label: "Ventilator & Infusions",
        description: "Track ventilator settings and infusion changes with full audit trail.",
        vitalsCollected: "Ventilation and infusion parameters",
        servicesProvided: "Organ support documentation",
        queueRouting: "Route to pharmacy/lab as needed",
        interModuleLinks: "Pharmacy, Laboratory, Billing"
      },
      {
        id: "stage_4",
        label: "Daily Rounds & Scoring",
        description: "Record ICU progress notes and severity scores (SOFA/APACHE II/NEWS).",
        vitalsCollected: "Score-linked progression data",
        servicesProvided: "Multidisciplinary care review",
        queueRouting: "Route to intervention updates",
        interModuleLinks: "EMR, Laboratory, Radiology"
      },
      {
        id: "stage_5",
        label: "Disposition",
        description: "Transfer to ward/step-down, discharge, transfer, or mortuary outcome.",
        vitalsCollected: "Stability at transfer/discharge",
        servicesProvided: "Outcome closure and legal handoff",
        queueRouting: "Route to next clinical or billing stage",
        interModuleLinks: "In-Patient, Billing, Mortuary"
      }
    ],
    forms: [
      {
        id: "icu_admission",
        title: "ICU Admission Form",
        purpose: "Create ICU admission from ER/OT/Ward with severity and ventilator context.",
        fields: [
          ...patientSearchFields,
          { key: "inpatient_id", label: "In-Patient ID (optional)", type: "text" },
          { key: "patient_id", label: "Patient ID", type: "text", required: true },
          {
            key: "source",
            label: "Admission Source",
            type: "select",
            required: true,
            options: ["ER", "WARD", "OT", "NICU", "CARDIAC", "SEPSIS", "OTHER"]
          },
          { key: "primary_diagnosis", label: "Primary Diagnosis", type: "textarea", required: true },
          { key: "reason_for_admission", label: "Reason for ICU Admission", type: "textarea", required: true },
          { key: "severity_score", label: "Severity Score Type", type: "select", options: ["SOFA", "APACHE_II", "GCS", "NEWS", "qSOFA"] },
          { key: "severity_value", label: "Severity Score Value", type: "number" },
          { key: "mechanical_ventilation", label: "Mechanical Ventilation Required", type: "checkbox" },
          { key: "ventilation_status", label: "Ventilation Status", type: "select", options: ["OFF", "INTUBATED", "WEANING", "EXTUBATED"] },
          { key: "infection_status", label: "Infection Status", type: "text" },
          { key: "isolation_required", label: "Isolation Required", type: "checkbox" },
          { key: "bed_location", label: "ICU Bed Location", type: "text" },
          { key: "admitted_at", label: "Admitted At", type: "datetime-local" },
          {
            key: "next_queue_route",
            label: "Queue to Next Stage",
            type: "select",
            options: ["None", "Nursing", "Laboratory", "Pharmacy", "Radiology", "Billing"]
          }
        ]
      },
      {
        id: "icu_vitals_monitoring",
        title: "ICU Vital Monitoring Form",
        purpose: "Record high-frequency ICU vitals with alert-sensitive parameters.",
        fields: [
          { key: "icu_admission_id", label: "ICU Admission ID", type: "text", required: true },
          { key: "heart_rate", label: "Heart Rate", type: "number" },
          { key: "bp_systolic", label: "BP Systolic", type: "number" },
          { key: "bp_diastolic", label: "BP Diastolic", type: "number" },
          { key: "respiratory_rate", label: "Respiratory Rate", type: "number" },
          { key: "oxygen_saturation", label: "Oxygen Saturation", type: "number" },
          { key: "temperature", label: "Temperature", type: "number" },
          { key: "cvp", label: "Central Venous Pressure (CVP)", type: "number" },
          { key: "icp", label: "Intracranial Pressure (ICP)", type: "number" },
          { key: "urine_output", label: "Urine Output (ml)", type: "number" },
          { key: "blood_glucose", label: "Blood Glucose", type: "number" },
          { key: "pain_score", label: "Pain Score", type: "number" },
          { key: "recorded_at", label: "Recorded At", type: "datetime-local" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "icu_ventilator_management",
        title: "ICU Ventilator Management Form",
        purpose: "Capture ventilator settings and weaning progress.",
        fields: [
          { key: "icu_admission_id", label: "ICU Admission ID", type: "text", required: true },
          { key: "ventilation_status", label: "Ventilation Status", type: "select", options: ["OFF", "INTUBATED", "WEANING", "EXTUBATED"], required: true },
          { key: "mode", label: "Ventilation Mode", type: "text" },
          { key: "fio2", label: "FiO2", type: "number" },
          { key: "peep", label: "PEEP", type: "number" },
          { key: "tidal_volume", label: "Tidal Volume", type: "number" },
          { key: "respiratory_rate", label: "Respiratory Rate", type: "number" },
          { key: "peak_pressure", label: "Peak Pressure", type: "number" },
          { key: "plateau_pressure", label: "Plateau Pressure", type: "number" },
          { key: "weaning_plan", label: "Weaning Plan", type: "textarea" },
          { key: "recorded_at", label: "Recorded At", type: "datetime-local" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "icu_infusion_management",
        title: "ICU Infusion Management Form",
        purpose: "Track infusion medication rates, changes, and bedside accountability.",
        fields: [
          { key: "icu_admission_id", label: "ICU Admission ID", type: "text", required: true },
          { key: "medication", label: "Medication", type: "text", required: true },
          { key: "infusion_type", label: "Infusion Type", type: "text" },
          { key: "rate", label: "Infusion Rate", type: "number", required: true },
          { key: "unit", label: "Unit", type: "text" },
          { key: "start_time", label: "Start Time", type: "datetime-local" },
          { key: "stop_time", label: "Stop Time", type: "datetime-local" },
          { key: "dose_change_reason", label: "Dose Change Reason", type: "textarea" },
          { key: "pump_type", label: "Pump Type", type: "text" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "icu_scoring",
        title: "ICU Scoring Form",
        purpose: "Update ICU severity scoring for deterioration and mortality risk.",
        fields: [
          { key: "icu_admission_id", label: "ICU Admission ID", type: "text", required: true },
          { key: "score_type", label: "Score Type", type: "select", options: ["SOFA", "APACHE_II", "GCS", "NEWS", "qSOFA"], required: true },
          { key: "score_value", label: "Score Value", type: "number", required: true },
          { key: "recorded_at", label: "Recorded At", type: "datetime-local" },
          { key: "notes", label: "Interpretation Notes", type: "textarea" }
        ]
      },
      {
        id: "icu_progress_note",
        title: "ICU Daily Progress Form",
        purpose: "Record multidisciplinary ICU daily rounds and care plans.",
        fields: [
          { key: "icu_admission_id", label: "ICU Admission ID", type: "text", required: true },
          { key: "progress_note", label: "Progress Note", type: "textarea", required: true },
          { key: "lab_summary", label: "Lab Summary", type: "textarea" },
          { key: "imaging_summary", label: "Imaging Summary", type: "textarea" },
          { key: "organ_review", label: "Organ System Review", type: "textarea" },
          { key: "medication_changes", label: "Medication Changes", type: "textarea" },
          { key: "nutrition_plan", label: "Nutrition Plan", type: "textarea" },
          { key: "dvt_prophylaxis", label: "DVT Prophylaxis", type: "text" },
          { key: "pressure_sore_risk", label: "Pressure Sore Risk", type: "text" },
          { key: "code_status", label: "Code Status", type: "text" },
          { key: "consultant_note", label: "Consultant Note", type: "textarea" },
          { key: "note_time", label: "Note Time", type: "datetime-local" }
        ]
      },
      {
        id: "icu_disposition",
        title: "ICU Disposition Form",
        purpose: "Close ICU admission with transfer/discharge/death outcomes.",
        fields: [
          { key: "icu_admission_id", label: "ICU Admission ID", type: "text", required: true },
          { key: "outcome", label: "Outcome", type: "select", options: ["STEP_DOWN", "WARD", "HOME", "TRANSFERRED", "MORTUARY", "DECEASED"], required: true },
          { key: "condition_at_discharge", label: "Condition at Discharge", type: "textarea" },
          { key: "final_diagnosis", label: "Final Diagnosis", type: "textarea" },
          { key: "transfer_destination", label: "Transfer Destination", type: "text" },
          { key: "disposed_at", label: "Disposition Time", type: "datetime-local" },
          { key: "notes", label: "Disposition Notes", type: "textarea" },
          {
            key: "next_queue_route",
            label: "Queue to Next Stage",
            type: "select",
            options: ["None", "In-Patient", "Nursing", "Billing", "Mortuary", "Emergency"]
          }
        ]
      }
    ]
  },
  {
    id: 39,
    name: "Financial Accounting & General Ledger",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "COA & Cost Centers",
        description: "Maintain chart of accounts hierarchy and cost-center structure per facility.",
        vitalsCollected: "None",
        servicesProvided: "Account governance",
        queueRouting: "Finance setup queue",
        interModuleLinks: "Billing, Inventory, Procurement, HR"
      },
      {
        id: "stage_2",
        label: "Journal Posting",
        description: "Post balanced double-entry journals with module references and approval context.",
        vitalsCollected: "None",
        servicesProvided: "General ledger posting",
        queueRouting: "Posting and approval queue",
        interModuleLinks: "Billing, Insurance, Payroll, Procurement"
      },
      {
        id: "stage_3",
        label: "AP / AR Operations",
        description: "Capture supplier liabilities and receivable obligations with aging visibility.",
        vitalsCollected: "None",
        servicesProvided: "Receivables and payables control",
        queueRouting: "Collections and payments queue",
        interModuleLinks: "Billing, Insurance, Procurement"
      },
      {
        id: "stage_4",
        label: "Bank & Cash",
        description: "Manage bank ledgers, cash movements, and reconciliation-ready transaction history.",
        vitalsCollected: "None",
        servicesProvided: "Treasury operations",
        queueRouting: "Reconciliation queue",
        interModuleLinks: "Billing, POS, M-Pesa"
      },
      {
        id: "stage_5",
        label: "Budget & Statements",
        description: "Track budgets and generate trial balance, P&L, and balance sheet snapshots.",
        vitalsCollected: "None",
        servicesProvided: "Financial reporting",
        queueRouting: "Executive reporting queue",
        interModuleLinks: "Reporting, AI Analytics"
      }
    ],
    forms: [
      {
        id: "finance_coa_account",
        title: "Chart of Account Setup Form",
        purpose: "Create or update chart-of-account entries tied to account type and cost center.",
        fields: [
          { key: "account_code", label: "Account Code", type: "text", required: true },
          { key: "account_name", label: "Account Name", type: "text", required: true },
          {
            key: "account_type",
            label: "Account Type",
            type: "select",
            required: true,
            options: ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]
          },
          { key: "parent_account_code", label: "Parent Account Code", type: "text" },
          { key: "cost_center", label: "Cost Center", type: "text" },
          { key: "is_active", label: "Is Active", type: "checkbox" },
          { key: "shared_corporate", label: "Shared Corporate Account", type: "checkbox" }
        ]
      },
      {
        id: "finance_journal_entry",
        title: "Journal Entry Posting Form",
        purpose: "Post debit/credit journal entries with strict balancing and module traceability.",
        fields: [
          { key: "journal_number", label: "Journal Number", type: "text" },
          { key: "journal_date", label: "Journal Date", type: "date" },
          { key: "description", label: "Description", type: "textarea" },
          { key: "reference_module", label: "Reference Module", type: "text" },
          { key: "reference_id", label: "Reference ID", type: "text" },
          { key: "debit_account_code", label: "Debit Account Code", type: "text", required: true },
          { key: "credit_account_code", label: "Credit Account Code", type: "text", required: true },
          { key: "amount", label: "Amount", type: "number", required: true },
          { key: "cost_center", label: "Cost Center", type: "text" },
          { key: "status", label: "Status", type: "select", options: ["POSTED", "DRAFT", "REVERSED"] }
        ]
      },
      {
        id: "finance_ap_invoice",
        title: "AP Supplier Invoice Form",
        purpose: "Capture payable supplier invoices and due-date commitments.",
        fields: [
          { key: "supplier_id", label: "Supplier ID", type: "text" },
          { key: "supplier_name", label: "Supplier Name", type: "text", required: true },
          { key: "invoice_number", label: "Invoice Number", type: "text" },
          { key: "amount", label: "Invoice Amount", type: "number", required: true },
          { key: "currency", label: "Currency", type: "text" },
          { key: "due_date", label: "Due Date", type: "date", required: true },
          { key: "cost_center", label: "Cost Center", type: "text" },
          { key: "status", label: "Status", type: "select", options: ["OPEN", "PENDING", "PAID", "OVERDUE"] },
          { key: "description", label: "Description", type: "textarea" }
        ]
      },
      {
        id: "finance_ap_payment",
        title: "AP Payment Voucher Form",
        purpose: "Record supplier payments against AP invoices with method and references.",
        fields: [
          { key: "invoice_id", label: "Invoice ID", type: "text", required: true },
          { key: "amount", label: "Payment Amount", type: "number", required: true },
          {
            key: "method",
            label: "Payment Method",
            type: "select",
            options: ["BANK_TRANSFER", "CASH", "CARD", "MOBILE_MONEY", "CHEQUE"]
          },
          { key: "transaction_ref", label: "Transaction Reference", type: "text" },
          { key: "paid_at", label: "Paid At", type: "datetime-local" },
          { key: "allow_over_payment", label: "Allow Overpayment", type: "checkbox" }
        ]
      },
      {
        id: "finance_ar_record",
        title: "Accounts Receivable Record Form",
        purpose: "Register receivable records for insurance, corporate, or patient payers.",
        fields: [
          { key: "patient_id", label: "Patient ID", type: "text" },
          { key: "bill_id", label: "Bill ID", type: "text" },
          { key: "payer_type", label: "Payer Type", type: "select", options: ["INSURANCE", "CORPORATE", "SELF_PAY"] },
          { key: "payer_name", label: "Payer Name", type: "text" },
          { key: "amount", label: "Amount", type: "number", required: true },
          { key: "status", label: "Status", type: "select", options: ["PENDING", "PARTIAL", "PAID", "OVERDUE"] },
          { key: "due_date", label: "Due Date", type: "date" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "finance_budget_plan",
        title: "Budget Planning Form",
        purpose: "Create departmental budgets with fiscal-year and cost-center tracking.",
        fields: [
          { key: "budget_name", label: "Budget Name", type: "text", required: true },
          { key: "fiscal_year", label: "Fiscal Year", type: "number", required: true },
          { key: "amount", label: "Budget Amount", type: "number", required: true },
          { key: "cost_center", label: "Cost Center", type: "text" },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "status", label: "Status", type: "select", options: ["DRAFT", "APPROVED", "LOCKED", "CLOSED"] },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "finance_bank_account",
        title: "Bank Account Setup Form",
        purpose: "Register bank and cash-drawer accounts for transaction posting.",
        fields: [
          { key: "account_name", label: "Account Name", type: "text", required: true },
          { key: "account_number", label: "Account Number", type: "text", required: true },
          { key: "bank_name", label: "Bank Name", type: "text", required: true },
          { key: "currency", label: "Currency", type: "text" },
          { key: "is_cash_drawer", label: "Is Cash Drawer", type: "checkbox" },
          { key: "is_active", label: "Is Active", type: "checkbox" }
        ]
      },
      {
        id: "finance_bank_transaction",
        title: "Bank/Cash Transaction Form",
        purpose: "Post bank and cash movement transactions for treasury and reconciliation.",
        fields: [
          { key: "bank_account_id", label: "Bank Account ID", type: "text", required: true },
          {
            key: "transaction_type",
            label: "Transaction Type",
            type: "select",
            required: true,
            options: ["CREDIT", "DEBIT", "TRANSFER"]
          },
          { key: "amount", label: "Amount", type: "number", required: true },
          { key: "method", label: "Method", type: "select", options: ["BANK", "CASH", "CARD", "MOBILE_MONEY"] },
          { key: "reference_no", label: "Reference Number", type: "text" },
          { key: "description", label: "Description", type: "textarea" },
          { key: "from_account_id", label: "From Account ID", type: "text" },
          { key: "to_account_id", label: "To Account ID", type: "text" },
          { key: "transaction_date", label: "Transaction Date", type: "datetime-local" }
        ]
      },
      {
        id: "finance_fiscal_period_lock",
        title: "Fiscal Period Lock Form",
        purpose: "Lock or unlock fiscal posting windows for accounting control and compliance.",
        fields: [
          { key: "from_date", label: "From Date", type: "date", required: true },
          { key: "to_date", label: "To Date", type: "date", required: true },
          { key: "locked", label: "Locked", type: "checkbox" },
          { key: "reason", label: "Reason", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 40,
    name: "Workforce Planning & Optimization",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "Shift & Schedule Planning",
        description: "Define shift templates, rotational rosters, and on-call patterns with conflict control.",
        vitalsCollected: "None",
        servicesProvided: "Shift template and assignment orchestration",
        queueRouting: "Roster planning queue",
        interModuleLinks: "HR, Doctor Management, Nursing, ICU, OT, Emergency"
      },
      {
        id: "stage_2",
        label: "Demand Forecasting",
        description: "Forecast staffing demand using historical volume, peak periods, and emergency pressure.",
        vitalsCollected: "None",
        servicesProvided: "Demand prediction and staffing recommendations",
        queueRouting: "Forecast review queue",
        interModuleLinks: "Queue, In-Patient, Out-Patient, Emergency, AI Analytics"
      },
      {
        id: "stage_3",
        label: "Utilization & Skills",
        description: "Track productivity and allocate certified staff to the right unit and acuity level.",
        vitalsCollected: "None",
        servicesProvided: "Utilization metrics and skill-based allocation",
        queueRouting: "Allocation optimization queue",
        interModuleLinks: "Nursing, ICU, OT, HR Credentialing"
      },
      {
        id: "stage_4",
        label: "Burnout & Performance Risk",
        description: "Identify burnout and performance risk from overtime, attendance, and quality outcomes.",
        vitalsCollected: "None",
        servicesProvided: "Risk scoring and mitigation planning",
        queueRouting: "HR intervention queue",
        interModuleLinks: "HR, Patient Feedback, AI Analytics"
      },
      {
        id: "stage_5",
        label: "Cost & Optimization",
        description: "Analyze workforce cost-to-service ratios and optimize deployment with governance controls.",
        vitalsCollected: "None",
        servicesProvided: "Cost analytics and optimization actions",
        queueRouting: "Executive workforce review queue",
        interModuleLinks: "Billing, Financial Accounting, Reporting"
      }
    ],
    forms: [
      {
        id: "workforce_shift_template",
        title: "Shift Template Form",
        purpose: "Create reusable shift templates with staffing thresholds and rotation rules.",
        fields: [
          { key: "template_name", label: "Template Name", type: "text", required: true },
          { key: "department_id", label: "Department ID", type: "text", required: true },
          { key: "shift_type", label: "Shift Type", type: "select", options: ["DAY", "EVENING", "NIGHT", "ON_CALL"], required: true },
          { key: "start_time", label: "Start Time", type: "time", required: true },
          { key: "end_time", label: "End Time", type: "time", required: true },
          { key: "rotation_pattern", label: "Rotation Pattern", type: "text", note: "e.g. 4-on-2-off" },
          { key: "min_staff_required", label: "Min Staff Required", type: "number" },
          { key: "max_staff_allowed", label: "Max Staff Allowed", type: "number" },
          { key: "active_days", label: "Active Days", type: "text", note: "Comma separated weekdays" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "workforce_shift_assignment",
        title: "Shift Assignment Form",
        purpose: "Assign staff to shifts with overlap checks, leave awareness, and overtime controls.",
        fields: [
          { key: "staff_id", label: "Staff ID", type: "text", required: true },
          { key: "department_id", label: "Department ID", type: "text", required: true },
          { key: "shift_template_id", label: "Shift Template ID", type: "text", required: true },
          { key: "assignment_date", label: "Assignment Date", type: "date", required: true },
          { key: "on_call", label: "On-call Assignment", type: "checkbox" },
          { key: "allow_overlap_override", label: "Allow Overlap Override", type: "checkbox" },
          { key: "override_reason", label: "Override Reason", type: "textarea" },
          { key: "overtime_approved", label: "Overtime Approved", type: "checkbox" },
          { key: "overtime_minutes", label: "Overtime Minutes", type: "number" },
          { key: "approved_by", label: "Approved By", type: "text" }
        ]
      },
      {
        id: "workforce_demand_forecast",
        title: "Staffing Demand Forecast Form",
        purpose: "Capture staffing demand assumptions and AI-informed recommendations.",
        fields: [
          { key: "forecast_date", label: "Forecast Date", type: "date", required: true },
          { key: "department_id", label: "Department ID", type: "text", required: true },
          { key: "historical_window_days", label: "Historical Window (days)", type: "number" },
          { key: "expected_patient_volume", label: "Expected Patient Volume", type: "number" },
          { key: "peak_hour_factor", label: "Peak Hour Factor", type: "number" },
          { key: "emergency_load_factor", label: "Emergency Load Factor", type: "number" },
          { key: "seasonal_factor", label: "Seasonal Factor", type: "number" },
          { key: "recommended_staff_count", label: "Recommended Staff Count", type: "number" },
          { key: "recommendation_source", label: "Recommendation Source", type: "select", options: ["MANUAL", "AI", "HYBRID"] },
          { key: "recommendation_notes", label: "Recommendation Notes", type: "textarea" }
        ]
      },
      {
        id: "workforce_utilization_record",
        title: "Staff Utilization Record Form",
        purpose: "Record staff productivity and workload metrics per shift or reporting interval.",
        fields: [
          { key: "staff_id", label: "Staff ID", type: "text", required: true },
          { key: "department_id", label: "Department ID", type: "text", required: true },
          { key: "shift_date", label: "Shift Date", type: "date", required: true },
          { key: "hours_worked", label: "Hours Worked", type: "number", required: true },
          { key: "patients_handled", label: "Patients Handled", type: "number" },
          { key: "procedures_performed", label: "Procedures Performed", type: "number" },
          { key: "idle_minutes", label: "Idle Minutes", type: "number" },
          { key: "overtime_minutes", label: "Overtime Minutes", type: "number" },
          { key: "productivity_score", label: "Productivity Score", type: "number" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "workforce_skill_allocation",
        title: "Skill & Certification Allocation Form",
        purpose: "Capture staff skill profile and certification constraints for safe deployment.",
        fields: [
          { key: "staff_id", label: "Staff ID", type: "text", required: true },
          { key: "skill_name", label: "Skill Name", type: "text", required: true },
          { key: "specialization", label: "Specialization", type: "text" },
          { key: "certification_name", label: "Certification Name", type: "text" },
          { key: "certification_expiry", label: "Certification Expiry", type: "date" },
          { key: "competency_level", label: "Competency Level", type: "select", options: ["BASIC", "INTERMEDIATE", "ADVANCED", "EXPERT"] },
          { key: "authorized_departments", label: "Authorized Departments", type: "textarea", note: "Comma separated departments" },
          { key: "restricted_departments", label: "Restricted Departments", type: "textarea" },
          { key: "allocation_notes", label: "Allocation Notes", type: "textarea" }
        ]
      },
      {
        id: "workforce_burnout_risk",
        title: "Burnout & Risk Assessment Form",
        purpose: "Assess burnout risk from overtime, shift load, and attendance signals.",
        fields: [
          { key: "staff_id", label: "Staff ID", type: "text", required: true },
          { key: "assessment_date", label: "Assessment Date", type: "date", required: true },
          { key: "consecutive_shift_days", label: "Consecutive Shift Days", type: "number" },
          { key: "overtime_hours_30d", label: "Overtime Hours (30d)", type: "number" },
          { key: "sick_leave_days_90d", label: "Sick Leave Days (90d)", type: "number" },
          { key: "burnout_risk_score", label: "Burnout Risk Score", type: "number" },
          { key: "risk_level", label: "Risk Level", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], required: true },
          { key: "recommended_action", label: "Recommended Action", type: "textarea" },
          { key: "follow_up_date", label: "Follow-up Date", type: "date" }
        ]
      },
      {
        id: "workforce_performance_snapshot",
        title: "Performance Optimization Snapshot Form",
        purpose: "Aggregate quality, productivity, attendance, and feedback into actionable scoring.",
        fields: [
          { key: "staff_id", label: "Staff ID", type: "text", required: true },
          { key: "period_start", label: "Period Start", type: "date", required: true },
          { key: "period_end", label: "Period End", type: "date", required: true },
          { key: "attendance_score", label: "Attendance Score", type: "number" },
          { key: "productivity_score", label: "Productivity Score", type: "number" },
          { key: "patient_feedback_score", label: "Patient Feedback Score", type: "number" },
          { key: "clinical_outcome_score", label: "Clinical Outcome Score", type: "number" },
          { key: "revenue_contribution", label: "Revenue Contribution", type: "number" },
          { key: "overall_performance_score", label: "Overall Performance Score", type: "number" },
          { key: "incentive_eligible", label: "Incentive Eligible", type: "checkbox" },
          { key: "promotion_recommendation", label: "Promotion Recommendation", type: "textarea" }
        ]
      },
      {
        id: "workforce_cost_analysis",
        title: "Workforce Cost Analysis Form",
        purpose: "Analyze workforce cost and efficiency per department with optimization guidance.",
        fields: [
          { key: "department_id", label: "Department ID", type: "text", required: true },
          { key: "analysis_period_start", label: "Analysis Start", type: "date", required: true },
          { key: "analysis_period_end", label: "Analysis End", type: "date", required: true },
          { key: "salary_cost", label: "Salary Cost", type: "number", required: true },
          { key: "overtime_cost", label: "Overtime Cost", type: "number" },
          { key: "total_patients", label: "Total Patients", type: "number" },
          { key: "total_procedures", label: "Total Procedures", type: "number" },
          { key: "department_revenue", label: "Department Revenue", type: "number" },
          { key: "cost_per_patient", label: "Cost per Patient", type: "number" },
          { key: "staff_to_revenue_ratio", label: "Staff-to-Revenue Ratio", type: "number" },
          { key: "optimization_notes", label: "Optimization Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 41,
    name: "ICT (Information & Communication Technology)",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "Asset & License Registry",
        description: "Register IT assets, software licenses, assignments, lifecycle state, and renewal controls.",
        vitalsCollected: "None",
        servicesProvided: "Asset and software governance",
        queueRouting: "ICT onboarding and assignment queue",
        interModuleLinks: "Facility Maintenance, User Management, Helpdesk"
      },
      {
        id: "stage_2",
        label: "Infrastructure Monitoring",
        description: "Track server uptime, CPU, memory, storage, bandwidth, and network device health in real time.",
        vitalsCollected: "None",
        servicesProvided: "System and network observability",
        queueRouting: "Monitoring alert triage queue",
        interModuleLinks: "Reporting, Security and Audit, External Integrations"
      },
      {
        id: "stage_3",
        label: "Cybersecurity Oversight",
        description: "Capture security events, failed logins, suspicious sessions, and policy violations with response actions.",
        vitalsCollected: "None",
        servicesProvided: "Threat monitoring and containment",
        queueRouting: "Security incident response queue",
        interModuleLinks: "User Management and Security, Helpdesk, Audit logs"
      },
      {
        id: "stage_4",
        label: "Backup & Disaster Recovery",
        description: "Run and verify backups, monitor failures, and document disaster recovery drills with RPO/RTO tracking.",
        vitalsCollected: "None",
        servicesProvided: "Backup assurance and recovery readiness",
        queueRouting: "Backup verification queue",
        interModuleLinks: "Infrastructure operations, Compliance and Reporting"
      },
      {
        id: "stage_5",
        label: "IT Support & Governance",
        description: "Manage IT incidents, SLA performance, configuration changes, and multi-facility risk scoring.",
        vitalsCollected: "None",
        servicesProvided: "Service management and governance controls",
        queueRouting: "IT ticket escalation queue",
        interModuleLinks: "Helpdesk, Workforce Planning, Executive dashboards"
      }
    ],
    forms: [
      {
        id: "ict_asset_registry",
        title: "IT Asset Registry Form",
        purpose: "Track hardware and software assets, ownership, lifecycle state, and maintenance metadata.",
        fields: [
          { key: "asset_id", label: "Asset ID", type: "text", required: true },
          {
            key: "asset_type",
            label: "Asset Type",
            type: "select",
            required: true,
            options: [
              "SERVER",
              "DESKTOP",
              "LAPTOP",
              "TABLET",
              "PRINTER",
              "ROUTER",
              "SWITCH",
              "FIREWALL",
              "BIOMETRIC_DEVICE",
              "CCTV_SYSTEM",
              "MEDICAL_NETWORK_DEVICE",
              "SOFTWARE_LICENSE"
            ]
          },
          { key: "asset_name", label: "Asset Name", type: "text", required: true },
          { key: "serial_number", label: "Serial Number", type: "text" },
          { key: "ip_address", label: "IP Address", type: "text" },
          { key: "mac_address", label: "MAC Address", type: "text" },
          { key: "location", label: "Location", type: "text" },
          { key: "assigned_user", label: "Assigned User", type: "text" },
          { key: "purchase_date", label: "Purchase Date", type: "date" },
          { key: "warranty_expiry", label: "Warranty Expiry", type: "date" },
          { key: "maintenance_schedule", label: "Maintenance Schedule", type: "text" },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["ACTIVE", "UNDER_MAINTENANCE", "DECOMMISSIONED", "LOST", "RETIRED"]
          },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "ict_network_monitor_log",
        title: "Network & Infrastructure Monitor Form",
        purpose: "Log infrastructure performance, utilization metrics, and threshold-based alerts by facility.",
        fields: [
          { key: "monitor_time", label: "Monitor Time", type: "datetime-local", required: true },
          { key: "facility_zone", label: "Facility Zone", type: "text" },
          { key: "server_name", label: "Server Name", type: "text" },
          { key: "uptime_percent", label: "Uptime %", type: "number" },
          { key: "cpu_usage_percent", label: "CPU Usage %", type: "number" },
          { key: "memory_usage_percent", label: "Memory Usage %", type: "number" },
          { key: "disk_usage_percent", label: "Disk Usage %", type: "number" },
          { key: "network_traffic_mbps", label: "Network Traffic (Mbps)", type: "number" },
          { key: "bandwidth_usage_percent", label: "Bandwidth Usage %", type: "number" },
          { key: "response_time_ms", label: "Response Time (ms)", type: "number" },
          {
            key: "alert_type",
            label: "Alert Type",
            type: "select",
            options: ["NONE", "SERVER_DOWN", "HIGH_CPU", "LOW_STORAGE", "SUSPICIOUS_TRAFFIC", "DDOS_ATTEMPT"]
          },
          { key: "alert_details", label: "Alert Details", type: "textarea" }
        ]
      },
      {
        id: "ict_security_event",
        title: "Cybersecurity Event Form",
        purpose: "Capture security incidents, account abuse patterns, and mitigation actions with audit evidence.",
        fields: [
          { key: "event_time", label: "Event Time", type: "datetime-local", required: true },
          {
            key: "event_type",
            label: "Event Type",
            type: "select",
            required: true,
            options: [
              "FAILED_LOGIN",
              "SUSPICIOUS_LOGIN",
              "BRUTE_FORCE",
              "PRIVILEGE_MISUSE",
              "UNUSUAL_DATA_TRANSFER",
              "UNAUTHORIZED_DEVICE",
              "MALWARE_ALERT"
            ]
          },
          { key: "username", label: "Username", type: "text" },
          { key: "user_id", label: "User ID", type: "text" },
          { key: "device_id", label: "Device ID", type: "text" },
          { key: "ip_address", label: "IP Address", type: "text" },
          { key: "attempt_count", label: "Attempt Count", type: "number" },
          {
            key: "severity",
            label: "Severity",
            type: "select",
            options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
          },
          { key: "mitigation_action", label: "Mitigation Action", type: "textarea" },
          { key: "blocked", label: "IP/Account Blocked", type: "checkbox" },
          { key: "resolved", label: "Resolved", type: "checkbox" }
        ]
      },
      {
        id: "ict_backup_log",
        title: "Backup & Recovery Log Form",
        purpose: "Track backup schedules, execution outcomes, restore readiness, and disaster recovery tests.",
        fields: [
          { key: "backup_job_id", label: "Backup Job ID", type: "text", required: true },
          { key: "backup_time", label: "Backup Time", type: "datetime-local", required: true },
          { key: "backup_scope", label: "Backup Scope", type: "text", note: "DB, files, configs, full stack" },
          { key: "backup_location", label: "Backup Location", type: "text", required: true },
          { key: "backup_size_mb", label: "Backup Size (MB)", type: "number" },
          {
            key: "backup_status",
            label: "Backup Status",
            type: "select",
            options: ["SUCCESS", "FAILED", "PARTIAL"],
            required: true
          },
          { key: "failure_reason", label: "Failure Reason", type: "textarea" },
          { key: "restore_tested", label: "Restore Tested", type: "checkbox" },
          { key: "restore_test_date", label: "Restore Test Date", type: "date" },
          { key: "rpo_minutes", label: "RPO (minutes)", type: "number" },
          { key: "rto_minutes", label: "RTO (minutes)", type: "number" }
        ]
      },
      {
        id: "ict_license_management",
        title: "Software License Management Form",
        purpose: "Manage software license allocations, compliance status, renewal planning, and usage tracking.",
        fields: [
          { key: "license_id", label: "License ID", type: "text", required: true },
          { key: "software_name", label: "Software Name", type: "text", required: true },
          { key: "vendor", label: "Vendor", type: "text" },
          { key: "license_type", label: "License Type", type: "text" },
          { key: "total_seats", label: "Total Seats", type: "number", required: true },
          { key: "allocated_seats", label: "Allocated Seats", type: "number" },
          { key: "facility_allocation", label: "Facility Allocation", type: "textarea" },
          { key: "issue_date", label: "Issue Date", type: "date" },
          { key: "expiry_date", label: "Expiry Date", type: "date" },
          { key: "renewal_reminder_days", label: "Renewal Reminder (days)", type: "number" },
          { key: "compliance_alert", label: "Compliance Alert", type: "checkbox" }
        ]
      },
      {
        id: "ict_device_access_log",
        title: "User Device Access Tracking Form",
        purpose: "Log user-to-device activity, unauthorized device access, and forensic tracking markers.",
        fields: [
          { key: "log_time", label: "Log Time", type: "datetime-local", required: true },
          { key: "user_id", label: "User ID", type: "text", required: true },
          { key: "username", label: "Username", type: "text" },
          { key: "device_id", label: "Device ID", type: "text", required: true },
          { key: "device_type", label: "Device Type", type: "text" },
          { key: "mac_address", label: "MAC Address", type: "text" },
          { key: "ip_address", label: "IP Address", type: "text" },
          { key: "login_source", label: "Login Source", type: "select", options: ["LOCAL", "REMOTE", "VPN"] },
          { key: "usb_activity", label: "USB Activity Detected", type: "checkbox" },
          { key: "authorized_device", label: "Authorized Device", type: "checkbox" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "ict_incident_ticket",
        title: "ICT Incident Ticket Form",
        purpose: "Create and manage ICT incidents with severity, SLA deadlines, assignment, and resolution timeline.",
        fields: [
          { key: "ticket_id", label: "Ticket ID", type: "text", required: true },
          { key: "category", label: "Category", type: "select", options: ["NETWORK", "HARDWARE", "SOFTWARE", "SECURITY", "BACKUP", "ACCESS"] },
          { key: "incident_title", label: "Incident Title", type: "text", required: true },
          { key: "description", label: "Description", type: "textarea", required: true },
          { key: "reported_by", label: "Reported By", type: "text" },
          { key: "assigned_to", label: "Assigned To", type: "text" },
          { key: "severity", label: "Severity", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], required: true },
          { key: "sla_due_at", label: "SLA Due At", type: "datetime-local" },
          { key: "status", label: "Status", type: "select", options: ["OPEN", "IN_PROGRESS", "PENDING", "RESOLVED", "CLOSED"] },
          { key: "resolution_summary", label: "Resolution Summary", type: "textarea" },
          { key: "downtime_minutes", label: "Downtime (minutes)", type: "number" }
        ]
      },
      {
        id: "ict_configuration_change",
        title: "System Configuration Change Form",
        purpose: "Log configuration changes, approvals, rollback plans, and post-change validation evidence.",
        fields: [
          { key: "change_id", label: "Change ID", type: "text", required: true },
          { key: "system_component", label: "System Component", type: "text", required: true },
          { key: "change_type", label: "Change Type", type: "select", options: ["CONFIG_UPDATE", "PATCH", "VERSION_UPGRADE", "SECURITY_POLICY", "NETWORK_CHANGE"] },
          { key: "requested_by", label: "Requested By", type: "text" },
          { key: "approved_by", label: "Approved By", type: "text" },
          { key: "implementation_time", label: "Implementation Time", type: "datetime-local" },
          { key: "rollback_plan", label: "Rollback Plan", type: "textarea" },
          { key: "post_change_validation", label: "Post-change Validation", type: "textarea" },
          { key: "risk_level", label: "Risk Level", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
          { key: "change_status", label: "Change Status", type: "select", options: ["PLANNED", "IMPLEMENTED", "ROLLED_BACK", "FAILED"] }
        ]
      }
    ]
  },
  {
    id: 42,
    name: "Nursing Administration (Matron)",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "Workforce Governance",
        description: "Centralize nurse visibility, shift approvals, leave governance, and safe staffing thresholds.",
        vitalsCollected: "None",
        servicesProvided: "Nursing workforce oversight",
        queueRouting: "Roster approval and reassignment queue",
        interModuleLinks: "Nursing Management, HR, Workforce Planning"
      },
      {
        id: "stage_2",
        label: "Ward Supervision",
        description: "Monitor ward occupancy, cleanliness checks, equipment readiness, and isolation compliance.",
        vitalsCollected: "None",
        servicesProvided: "Ward and unit command supervision",
        queueRouting: "Ward review and corrective action queue",
        interModuleLinks: "Bed/Ward, Facility Maintenance, Inventory"
      },
      {
        id: "stage_3",
        label: "Care Quality Control",
        description: "Track medication administration, vitals compliance, documentation completeness, and care plan adherence.",
        vitalsCollected: "Nursing compliance metrics",
        servicesProvided: "Patient care quality governance",
        queueRouting: "Clinical exception follow-up queue",
        interModuleLinks: "Nursing Management, EHR, ICU, Emergency, Maternity"
      },
      {
        id: "stage_4",
        label: "Incident & Infection Oversight",
        description: "Review nursing incidents, risk escalations, infection trends, and preventive action performance.",
        vitalsCollected: "Incident risk and infection indicators",
        servicesProvided: "Risk and infection control oversight",
        queueRouting: "Incident escalation and IPC action queue",
        interModuleLinks: "Patient Feedback, Quality Assurance, Infection Control"
      },
      {
        id: "stage_5",
        label: "Performance & Competency",
        description: "Evaluate competency, certification validity, training compliance, and performance scorecards.",
        vitalsCollected: "None",
        servicesProvided: "Nursing performance and training governance",
        queueRouting: "Performance review and training assignment queue",
        interModuleLinks: "HR, Workforce Planning, Patient Feedback"
      },
      {
        id: "stage_6",
        label: "Command Review",
        description: "Run matron command dashboard for unresolved risks, staffing pressure, and governance closure actions.",
        vitalsCollected: "Command center KPIs",
        servicesProvided: "Operational command and governance closure",
        queueRouting: "Executive escalation queue",
        interModuleLinks: "Reporting & Analytics, Executive dashboards"
      }
    ],
    forms: [
      {
        id: "matron_shift_governance",
        title: "Shift Governance Form",
        purpose: "Approve shifts, overtime, leave, and emergency reassignments with staffing safety controls.",
        fields: [
          { key: "department_id", label: "Department / Ward", type: "text", required: true },
          { key: "shift_date", label: "Shift Date", type: "date", required: true },
          { key: "nurse_id", label: "Nurse ID", type: "text", required: true },
          { key: "shift_type", label: "Shift Type", type: "select", options: ["DAY", "EVENING", "NIGHT", "ON_CALL"], required: true },
          { key: "overtime_minutes", label: "Overtime Minutes", type: "number" },
          { key: "leave_request", label: "Leave Request", type: "checkbox" },
          { key: "approved", label: "Approved", type: "checkbox" },
          { key: "approval_notes", label: "Approval Notes", type: "textarea" }
        ]
      },
      {
        id: "matron_ratio_monitor",
        title: "Nurse-to-Patient Ratio Monitor Form",
        purpose: "Capture and validate nurse-to-patient ratios by unit with threshold breach alerts.",
        fields: [
          { key: "unit_name", label: "Unit Name", type: "select", options: ["ICU", "WARD", "EMERGENCY", "MATERNITY"], required: true },
          { key: "on_duty_nurses", label: "On-duty Nurses", type: "number", required: true },
          { key: "active_patients", label: "Active Patients", type: "number", required: true },
          { key: "safe_threshold", label: "Safe Ratio Threshold", type: "text", note: "e.g. 1:2, 1:4" },
          { key: "breach_flag", label: "Threshold Breached", type: "checkbox" },
          { key: "escalation_required", label: "Escalation Required", type: "checkbox" },
          { key: "action_taken", label: "Action Taken", type: "textarea" }
        ]
      },
      {
        id: "matron_ward_supervision",
        title: "Ward Supervision Audit Form",
        purpose: "Review ward readiness including cleanliness, equipment status, and supply sufficiency.",
        fields: [
          { key: "ward_id", label: "Ward ID", type: "text", required: true },
          { key: "occupancy_rate", label: "Occupancy Rate %", type: "number" },
          { key: "cleanliness_score", label: "Cleanliness Score", type: "number" },
          { key: "equipment_availability", label: "Equipment Availability", type: "select", options: ["GOOD", "LIMITED", "CRITICAL"] },
          { key: "isolation_compliance", label: "Isolation Compliance", type: "select", options: ["COMPLIANT", "PARTIAL", "NON_COMPLIANT"] },
          { key: "ppe_stock_status", label: "PPE Stock Status", type: "select", options: ["SUFFICIENT", "LOW", "OUT_OF_STOCK"] },
          { key: "audit_notes", label: "Audit Notes", type: "textarea" }
        ]
      },
      {
        id: "matron_care_quality_review",
        title: "Patient Care Quality Review Form",
        purpose: "Track medication timing, vital-sign compliance, and nursing documentation completeness.",
        fields: [
          { key: "ward_id", label: "Ward ID", type: "text", required: true },
          { key: "review_date", label: "Review Date", type: "date", required: true },
          { key: "missed_medication_alerts", label: "Missed Medication Alerts", type: "number" },
          { key: "late_medication_alerts", label: "Late Medication Alerts", type: "number" },
          { key: "missing_vitals_alerts", label: "Missing Vitals Alerts", type: "number" },
          { key: "documentation_gap_count", label: "Documentation Gap Count", type: "number" },
          { key: "high_risk_unattended", label: "Unattended High-risk Patients", type: "number" },
          { key: "corrective_actions", label: "Corrective Actions", type: "textarea" }
        ]
      },
      {
        id: "matron_incident_escalation",
        title: "Nursing Incident Escalation Form",
        purpose: "Escalate medication, fall, negligence, and documentation incidents with tracked actions.",
        fields: [
          { key: "incident_id", label: "Incident ID", type: "text", required: true },
          { key: "incident_type", label: "Incident Type", type: "select", options: ["MEDICATION_ERROR", "PATIENT_FALL", "DOCUMENTATION_ERROR", "NEGLECT_REPORT", "AGGRESSION_EVENT", "EQUIPMENT_MISUSE"], required: true },
          { key: "ward_id", label: "Ward ID", type: "text" },
          { key: "severity", label: "Severity", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], required: true },
          { key: "reviewed_by", label: "Reviewed By", type: "text" },
          { key: "escalated_to_matron", label: "Escalated to Matron", type: "checkbox" },
          { key: "corrective_action", label: "Corrective Action", type: "textarea" },
          { key: "resolution_status", label: "Resolution Status", type: "select", options: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] }
        ]
      },
      {
        id: "matron_infection_control",
        title: "Infection Control Oversight Form",
        purpose: "Track infection indicators, PPE compliance, and intervention plans by ward.",
        fields: [
          { key: "ward_id", label: "Ward ID", type: "text", required: true },
          { key: "reporting_period", label: "Reporting Period", type: "text", note: "e.g. 2026-W09" },
          { key: "hai_rate", label: "Hospital-acquired Infection Rate", type: "number" },
          { key: "isolation_patients", label: "Isolation Patients", type: "number" },
          { key: "hand_hygiene_score", label: "Hand Hygiene Score", type: "number" },
          { key: "sterilization_compliance", label: "Sterilization Compliance", type: "number" },
          { key: "ppe_non_compliance_count", label: "PPE Non-compliance Count", type: "number" },
          { key: "cluster_alert", label: "Infection Cluster Alert", type: "checkbox" },
          { key: "intervention_plan", label: "Intervention Plan", type: "textarea" }
        ]
      },
      {
        id: "matron_training_competency",
        title: "Training & Competency Tracking Form",
        purpose: "Track nurse certifications, expiry alerts, and mandatory training completion.",
        fields: [
          { key: "nurse_id", label: "Nurse ID", type: "text", required: true },
          { key: "license_valid_until", label: "License Valid Until", type: "date" },
          { key: "icu_certification", label: "ICU Certification", type: "checkbox" },
          { key: "cpr_bls_acls_valid_until", label: "CPR/BLS/ACLS Valid Until", type: "date" },
          { key: "continuing_education_credits", label: "Continuing Education Credits", type: "number" },
          { key: "training_due", label: "Training Due", type: "checkbox" },
          { key: "renewal_alert_sent", label: "Renewal Alert Sent", type: "checkbox" },
          { key: "competency_notes", label: "Competency Notes", type: "textarea" }
        ]
      },
      {
        id: "matron_performance_governance",
        title: "Nursing Performance Governance Form",
        purpose: "Compute nurse performance, promotion readiness, and disciplinary risk indicators.",
        fields: [
          { key: "nurse_id", label: "Nurse ID", type: "text", required: true },
          { key: "attendance_score", label: "Attendance Score", type: "number" },
          { key: "documentation_accuracy", label: "Documentation Accuracy", type: "number" },
          { key: "incident_involvement_score", label: "Incident Involvement Score", type: "number" },
          { key: "patient_feedback_score", label: "Patient Feedback Score", type: "number" },
          { key: "punctuality_score", label: "Shift Punctuality Score", type: "number" },
          { key: "overall_performance_score", label: "Overall Performance Score", type: "number" },
          { key: "promotion_eligible", label: "Promotion Eligible", type: "checkbox" },
          { key: "disciplinary_risk", label: "Disciplinary Risk", type: "select", options: ["LOW", "MEDIUM", "HIGH"] },
          { key: "incentive_eligible", label: "Incentive Eligible", type: "checkbox" }
        ]
      },
      {
        id: "matron_supply_oversight",
        title: "Nursing Resource & Supply Oversight Form",
        purpose: "Monitor ward-level nursing consumables and crash cart readiness with shortage alerts.",
        fields: [
          { key: "ward_id", label: "Ward ID", type: "text", required: true },
          { key: "ppe_level", label: "PPE Level", type: "select", options: ["ADEQUATE", "LOW", "CRITICAL"] },
          { key: "syringe_level", label: "Syringe Level", type: "select", options: ["ADEQUATE", "LOW", "CRITICAL"] },
          { key: "iv_set_level", label: "IV Set Level", type: "select", options: ["ADEQUATE", "LOW", "CRITICAL"] },
          { key: "crash_cart_status", label: "Crash Cart Status", type: "select", options: ["READY", "NEEDS_RESTOCK", "UNAVAILABLE"] },
          { key: "below_threshold", label: "Below Threshold", type: "checkbox" },
          { key: "procurement_request_raised", label: "Procurement Request Raised", type: "checkbox" },
          { key: "supply_notes", label: "Supply Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 43,
    name: "Head Doctor (Medical Director)",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "Clinical Governance",
        description: "Manage clinical policies, protocol ownership, and policy rollout accountability.",
        vitalsCollected: "Governance adoption indicators",
        servicesProvided: "Protocol and policy command control",
        queueRouting: "Clinical protocol publication queue",
        interModuleLinks: "EMR, Pharmacy, Quality Assurance"
      },
      {
        id: "stage_2",
        label: "Doctor Oversight",
        description: "Track doctor profiles, privileges, licensing validity, and workload pressure signals.",
        vitalsCollected: "Doctor workforce and license metrics",
        servicesProvided: "Medical workforce governance",
        queueRouting: "Doctor profile and privilege review queue",
        interModuleLinks: "HR, Doctor Management, Workforce Planning"
      },
      {
        id: "stage_3",
        label: "Risk & Safety Monitoring",
        description: "Capture mortality reviews, complications, and clinical risk alerts for rapid intervention.",
        vitalsCollected: "Complication and mortality indicators",
        servicesProvided: "Clinical safety intelligence",
        queueRouting: "Clinical risk escalation queue",
        interModuleLinks: "ICU, Emergency, OT, Infection Control"
      },
      {
        id: "stage_4",
        label: "Medication Governance",
        description: "Control restricted drug approvals and high-risk prescribing oversight with auditable decisions.",
        vitalsCollected: "Restricted medication risk indicators",
        servicesProvided: "Prescription governance",
        queueRouting: "Restricted drug approval queue",
        interModuleLinks: "Pharmacy, EMR, Billing"
      },
      {
        id: "stage_5",
        label: "M&M Governance",
        description: "Schedule and document mortality and morbidity review meetings with recommendations.",
        vitalsCollected: "M&M closure and action compliance",
        servicesProvided: "Mortality and morbidity governance",
        queueRouting: "M&M action follow-up queue",
        interModuleLinks: "Quality Assurance, Clinical Research, Reporting"
      },
      {
        id: "stage_6",
        label: "Performance Command",
        description: "Publish doctor and department outcomes for clinical strategy, accountability, and improvement.",
        vitalsCollected: "Outcome and performance KPIs",
        servicesProvided: "Executive clinical command review",
        queueRouting: "Executive escalation and corrective action queue",
        interModuleLinks: "Reporting, AI Analytics, Executive Dashboard"
      }
    ],
    forms: [
      {
        id: "medical_director_doctor_profile",
        title: "Doctor Profile Governance Form",
        purpose: "Register and govern doctor clinical profile, credentials, and leadership designation.",
        fields: [
          { key: "staff_id", label: "Staff ID", type: "text", required: true },
          { key: "specialization", label: "Specialization", type: "text" },
          { key: "license_number", label: "License Number", type: "text" },
          { key: "license_valid_until", label: "License Valid Until", type: "date" },
          { key: "credential_verified", label: "Credential Verified", type: "checkbox" },
          { key: "privilege_scope", label: "Privilege Scope", type: "text" },
          { key: "is_head_doctor", label: "Head Doctor", type: "checkbox" },
          { key: "status", label: "Status", type: "select", options: ["ACTIVE", "SUSPENDED", "INACTIVE"] },
          { key: "workload_score", label: "Workload Score", type: "number" }
        ]
      },
      {
        id: "medical_director_doctor_privilege",
        title: "Doctor Privilege Assignment Form",
        purpose: "Assign and maintain scoped clinical privileges and high-risk prescribing permissions.",
        fields: [
          { key: "doctor_profile_id", label: "Doctor Profile ID", type: "text", note: "Use Doctor Profile ID or Staff ID" },
          { key: "staff_id", label: "Staff ID", type: "text" },
          { key: "privilege_code", label: "Privilege Code", type: "text", required: true },
          { key: "privilege_name", label: "Privilege Name", type: "text", required: true },
          { key: "scope", label: "Scope", type: "text" },
          { key: "can_operate", label: "Can Operate", type: "checkbox" },
          { key: "can_prescribe_restricted", label: "Can Prescribe Restricted Drugs", type: "checkbox" },
          { key: "valid_until", label: "Valid Until", type: "date" },
          { key: "status", label: "Status", type: "select", options: ["ACTIVE", "SUSPENDED", "EXPIRED"] }
        ]
      },
      {
        id: "medical_director_clinical_protocol",
        title: "Clinical Protocol Form",
        purpose: "Create and govern treatment protocols with effective periods and rollout status control.",
        fields: [
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "protocol_code", label: "Protocol Code", type: "text", required: true },
          { key: "title", label: "Protocol Title", type: "text", required: true },
          { key: "category", label: "Category", type: "text" },
          { key: "status", label: "Status", type: "select", options: ["DRAFT", "ACTIVE", "ARCHIVED"] },
          { key: "current_version", label: "Current Version", type: "number" },
          { key: "effective_from", label: "Effective From", type: "date" },
          { key: "effective_to", label: "Effective To", type: "date" }
        ]
      },
      {
        id: "medical_director_protocol_version",
        title: "Protocol Version Form",
        purpose: "Publish protocol versions, change logs, and approval metadata with version traceability.",
        fields: [
          { key: "protocol_id", label: "Protocol ID", type: "text", required: true },
          { key: "version_label", label: "Version Label", type: "text", required: true },
          { key: "content_url", label: "Content URL", type: "text" },
          { key: "summary", label: "Summary", type: "textarea" },
          { key: "change_log", label: "Change Log", type: "textarea" },
          { key: "is_current", label: "Set As Current", type: "checkbox" },
          { key: "approved_at", label: "Approved At", type: "datetime-local" }
        ]
      },
      {
        id: "medical_director_mortality_review",
        title: "Mortality Review Form",
        purpose: "Record mortality case details, review status, recommendations, and corrective action plans.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "primary_doctor_id", label: "Primary Doctor ID", type: "text" },
          { key: "reviewer_staff_id", label: "Reviewer Staff ID", type: "text" },
          { key: "death_date", label: "Death Date", type: "date" },
          { key: "outcome_category", label: "Outcome Category", type: "text" },
          { key: "review_status", label: "Review Status", type: "select", options: ["OPEN", "UNDER_REVIEW", "COMPLETED", "CLOSED"] },
          { key: "case_summary", label: "Case Summary", type: "textarea", required: true },
          { key: "recommendations", label: "Recommendations", type: "textarea" },
          { key: "action_items", label: "Action Items", type: "textarea" },
          { key: "mmr_meeting_id", label: "MMR Meeting ID", type: "text" }
        ]
      },
      {
        id: "medical_director_complication_report",
        title: "Complication Report Form",
        purpose: "Capture major complications, severity, intervention details, and close-loop resolution status.",
        fields: [
          ...patientSearchFields,
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "complication_type", label: "Complication Type", type: "text", required: true },
          { key: "severity", label: "Severity", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], required: true },
          { key: "status", label: "Status", type: "select", options: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] },
          { key: "occurred_at", label: "Occurred At", type: "datetime-local" },
          { key: "case_summary", label: "Case Summary", type: "textarea", required: true },
          { key: "action_taken", label: "Action Taken", type: "textarea" },
          { key: "resolved_at", label: "Resolved At", type: "datetime-local" }
        ]
      },
      {
        id: "medical_director_clinical_risk_alert",
        title: "Clinical Risk Alert Form",
        purpose: "Raise clinical risk alerts, attach severity and source context, and trigger governance response.",
        fields: [
          ...patientSearchFields,
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "alert_type", label: "Alert Type", type: "text", required: true },
          { key: "severity", label: "Severity", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], required: true },
          { key: "risk_score", label: "Risk Score", type: "number" },
          { key: "source_module", label: "Source Module", type: "text" },
          { key: "description", label: "Description", type: "textarea", required: true },
          { key: "status", label: "Status", type: "select", options: ["OPEN", "IN_PROGRESS", "ACKNOWLEDGED", "RESOLVED", "CLOSED"] },
          { key: "detected_at", label: "Detected At", type: "datetime-local" }
        ]
      },
      {
        id: "medical_director_restricted_drug_approval",
        title: "Restricted Drug Approval Form",
        purpose: "Control restricted medication requests with decision notes and accountable authorization.",
        fields: [
          ...patientSearchFields,
          { key: "prescription_id", label: "Prescription ID", type: "text" },
          { key: "requesting_doctor_id", label: "Requesting Doctor ID", type: "text" },
          { key: "drug_name", label: "Drug Name", type: "text", required: true },
          { key: "reason", label: "Reason", type: "textarea" },
          { key: "status", label: "Status", type: "select", options: ["PENDING", "APPROVED", "REJECTED"], required: true },
          { key: "decision_note", label: "Decision Note", type: "textarea" },
          { key: "requested_at", label: "Requested At", type: "datetime-local" },
          { key: "decided_at", label: "Decided At", type: "datetime-local" }
        ]
      },
      {
        id: "medical_director_mmr_meeting",
        title: "M&M Review Meeting Form",
        purpose: "Schedule morbidity and mortality review meetings and capture outcomes for implementation.",
        fields: [
          { key: "meeting_date", label: "Meeting Date", type: "datetime-local", required: true },
          { key: "title", label: "Meeting Title", type: "text", required: true },
          { key: "status", label: "Status", type: "select", options: ["SCHEDULED", "COMPLETED", "CANCELLED"] },
          { key: "chair_staff_id", label: "Chair Staff ID", type: "text" },
          { key: "minutes", label: "Minutes", type: "textarea" },
          { key: "recommendations", label: "Recommendations", type: "textarea" }
        ]
      },
      {
        id: "medical_director_performance_score",
        title: "Doctor Performance Score Form",
        purpose: "Record doctor outcome and compliance indicators for governance scorecards.",
        fields: [
          { key: "doctor_profile_id", label: "Doctor Profile ID", type: "text", note: "Use Doctor Profile ID or Staff ID" },
          { key: "staff_id", label: "Staff ID", type: "text" },
          { key: "metric_period", label: "Metric Period", type: "text", note: "e.g. 2026-Q1" },
          { key: "metric_date", label: "Metric Date", type: "date" },
          { key: "diagnosis_accuracy", label: "Diagnosis Accuracy", type: "number" },
          { key: "treatment_outcome_score", label: "Treatment Outcome Score", type: "number" },
          { key: "readmission_rate", label: "Readmission Rate", type: "number" },
          { key: "complication_rate", label: "Complication Rate", type: "number" },
          { key: "mortality_rate", label: "Mortality Rate", type: "number" },
          { key: "prescription_compliance_score", label: "Prescription Compliance Score", type: "number" },
          { key: "overall_score", label: "Overall Score", type: "number" },
          { key: "risk_flag", label: "Risk Flag", type: "text" }
        ]
      },
      {
        id: "medical_director_outcome_metric",
        title: "Clinical Outcome Metric Form",
        purpose: "Capture department and doctor clinical outcomes for longitudinal trend analysis.",
        fields: [
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "metric_date", label: "Metric Date", type: "date" },
          { key: "metric_type", label: "Metric Type", type: "text", required: true },
          { key: "metric_value", label: "Metric Value", type: "number", required: true },
          { key: "metric_unit", label: "Metric Unit", type: "text" },
          { key: "period_type", label: "Period Type", type: "text" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "medical_director_critical_case_alert",
        title: "Critical Case Alert Form",
        purpose: "Escalate critical cases to medical command with severity and assignment tracking.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "alert_type", label: "Alert Type", type: "text", required: true },
          { key: "severity", label: "Severity", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], required: true },
          { key: "source_module", label: "Source Module", type: "text" },
          { key: "description", label: "Description", type: "textarea", required: true },
          { key: "status", label: "Status", type: "select", options: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] },
          { key: "assigned_to_staff_id", label: "Assigned To Staff ID", type: "text" },
          { key: "triggered_at", label: "Triggered At", type: "datetime-local" }
        ]
      }
    ]
  },
  {
    id: 44,
    name: "Revenue Cycle Management (Advanced)",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "Eligibility & Pre-Auth",
        description: "Validate insurance eligibility, enforce coverage limits, and track pre-authorizations before claim risk propagates.",
        vitalsCollected: "Coverage validity and pre-auth readiness",
        servicesProvided: "Eligibility and payer clearance control",
        queueRouting: "Pre-authorization review queue",
        interModuleLinks: "Patient Registration, Insurance, Billing"
      },
      {
        id: "stage_2",
        label: "Charge Capture",
        description: "Ingest billable events from EMR, Lab, Radiology, Pharmacy, OT, and Bed Management into a controlled charge engine.",
        vitalsCollected: "Charge completeness and quality checks",
        servicesProvided: "Event-driven charge capture",
        queueRouting: "Charge validation queue",
        interModuleLinks: "EMR, Lab, Radiology, Pharmacy, OT, Bed Management"
      },
      {
        id: "stage_3",
        label: "Coding & Validation",
        description: "Assign diagnosis/procedure coding, validate medical necessity, and audit coding integrity prior to claim submission.",
        vitalsCollected: "Coding completeness and compatibility",
        servicesProvided: "Coding governance and compliance checks",
        queueRouting: "Coding review queue",
        interModuleLinks: "EMR, Clinical Documentation, Quality Assurance"
      },
      {
        id: "stage_4",
        label: "Claim Lifecycle",
        description: "Create claims, enforce state-machine transitions, submit to payer, and record responses with immutable status history.",
        vitalsCollected: "Claim state and reimbursement progress",
        servicesProvided: "Claim orchestration engine",
        queueRouting: "Claims operations queue",
        interModuleLinks: "Insurance, Billing, External Integration"
      },
      {
        id: "stage_5",
        label: "Denial & Reconciliation",
        description: "Track denials, appeals, resubmissions, remittances, and payment allocations to close leakage and AR gaps.",
        vitalsCollected: "Denial rates, aging, and payment match health",
        servicesProvided: "Denial and reconciliation management",
        queueRouting: "Revenue officer remediation queue",
        interModuleLinks: "Insurance, Accounting, External Integration"
      },
      {
        id: "stage_6",
        label: "Revenue Intelligence",
        description: "Publish KPI metrics, profitability, collection efficiency, and leakage signals for executive financial command.",
        vitalsCollected: "RCM KPI and risk intelligence",
        servicesProvided: "Revenue analytics and optimization",
        queueRouting: "Executive finance review queue",
        interModuleLinks: "Reporting, AI Analytics, Accounting"
      }
    ],
    forms: [
      {
        id: "rcm_insurance_policy",
        title: "Insurance Policy Form",
        purpose: "Register or update insurance policy context used by RCM eligibility and claims workflows.",
        fields: [
          ...patientSearchFields,
          { key: "insurance_provider", label: "Insurance Provider", type: "text", required: true },
          { key: "policy_number", label: "Policy Number", type: "text", required: true },
          { key: "coverage_type", label: "Coverage Type", type: "text" },
          { key: "status", label: "Status", type: "select", options: ["ACTIVE", "INACTIVE", "EXPIRED"] },
          { key: "valid_from", label: "Valid From", type: "date" },
          { key: "valid_to", label: "Valid To", type: "date" },
          { key: "copay_percent", label: "Co-pay %", type: "number" },
          { key: "deductible_amount", label: "Deductible Amount", type: "number" }
        ]
      },
      {
        id: "rcm_eligibility_check",
        title: "Eligibility Check Form",
        purpose: "Record payer eligibility verification results and coverage response payloads.",
        fields: [
          ...patientSearchFields,
          { key: "policy_id", label: "Policy ID", type: "text" },
          { key: "check_status", label: "Check Status", type: "select", required: true, options: ["PENDING", "ELIGIBLE", "INELIGIBLE", "PARTIAL"] },
          { key: "warning_message", label: "Warning Message", type: "textarea" },
          { key: "request_payload", label: "Request Payload (JSON)", type: "textarea" },
          { key: "response_payload", label: "Response Payload (JSON)", type: "textarea" },
          { key: "checked_at", label: "Checked At", type: "datetime-local" }
        ]
      },
      {
        id: "rcm_pre_authorization",
        title: "Pre-Authorization Form",
        purpose: "Track payer pre-authorization requests, decisions, and validity windows.",
        fields: [
          ...patientSearchFields,
          { key: "policy_id", label: "Policy ID", type: "text" },
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "request_number", label: "Request Number", type: "text" },
          { key: "request_status", label: "Request Status", type: "select", required: true, options: ["REQUESTED", "APPROVED", "REJECTED", "EXPIRED", "CANCELLED"] },
          { key: "service_code", label: "Service Code", type: "text" },
          { key: "procedure_code", label: "Procedure Code", type: "text" },
          { key: "reason", label: "Reason", type: "textarea" },
          { key: "requested_amount", label: "Requested Amount", type: "number" },
          { key: "approved_amount", label: "Approved Amount", type: "number" },
          { key: "requested_at", label: "Requested At", type: "datetime-local" },
          { key: "approved_at", label: "Approved At", type: "datetime-local" },
          { key: "expires_at", label: "Expires At", type: "datetime-local" }
        ]
      },
      {
        id: "rcm_captured_charge",
        title: "Captured Charge Form",
        purpose: "Ingest charge events from clinical modules into RCM charge engine.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "module_source", label: "Module Source", type: "select", required: true, options: ["EMR", "LAB", "RADIOLOGY", "PHARMACY", "OT", "BED_MANAGEMENT", "EMERGENCY", "ICU"] },
          { key: "service_code", label: "Service Code", type: "text" },
          { key: "department", label: "Department", type: "text" },
          { key: "payer_type", label: "Payer Type", type: "select", options: ["CASH", "INSURANCE", "CORPORATE", "MIXED"] },
          { key: "quantity", label: "Quantity", type: "number" },
          { key: "unit_amount", label: "Unit Amount", type: "number", required: true },
          { key: "total_amount", label: "Total Amount", type: "number" },
          { key: "charge_status", label: "Charge Status", type: "select", options: ["CAPTURED", "PENDING_REVIEW", "VALIDATED", "REJECTED"] },
          { key: "event_payload", label: "Event Payload (JSON)", type: "textarea" }
        ]
      },
      {
        id: "rcm_coding_assignment",
        title: "Coding Assignment Form",
        purpose: "Assign diagnosis/procedure coding and validate coding readiness for claims.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "claim_id", label: "Claim ID", type: "text" },
          { key: "primary_diagnosis_code", label: "Primary Diagnosis Code", type: "text" },
          { key: "secondary_diagnosis_codes", label: "Secondary Diagnosis Codes (JSON/CSV)", type: "textarea" },
          { key: "procedure_codes", label: "Procedure Codes (JSON/CSV)", type: "textarea" },
          { key: "coding_status", label: "Coding Status", type: "select", options: ["DRAFT", "REVIEWED", "VALIDATED"] },
          { key: "medical_necessity_note", label: "Medical Necessity Note", type: "textarea" },
          { key: "coder_id", label: "Coder ID", type: "text" }
        ]
      },
      {
        id: "rcm_claim",
        title: "Claim Draft Form",
        purpose: "Generate claim draft from captured charges and initialize lifecycle state tracking.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "policy_id", label: "Policy ID", type: "text" },
          { key: "claim_number", label: "Claim Number", type: "text" },
          { key: "payer_name", label: "Payer Name", type: "text" },
          { key: "payer_type", label: "Payer Type", type: "select", options: ["INSURANCE", "CORPORATE", "GOVERNMENT", "OTHER"] },
          { key: "captured_charge_ids", label: "Captured Charge IDs (comma separated)", type: "textarea" },
          { key: "total_billed", label: "Total Billed", type: "number" },
          { key: "denial_risk_score", label: "Denial Risk Score", type: "number" }
        ]
      },
      {
        id: "rcm_claim_transition",
        title: "Claim State Transition Form",
        purpose: "Move claim through the controlled RCM state machine with required audit reasoning.",
        fields: [
          { key: "claim_id", label: "Claim ID", type: "text", required: true },
          { key: "status", label: "Target Status", type: "select", required: true, options: ["DRAFT", "READY_FOR_REVIEW", "SUBMITTED", "ACCEPTED", "PAID", "PARTIALLY_PAID", "DENIED", "UNDER_APPEAL", "CLOSED"] },
          { key: "reason", label: "Transition Reason", type: "textarea" },
          { key: "override_transition", label: "Override Transition", type: "checkbox" }
        ]
      },
      {
        id: "rcm_claim_denial",
        title: "Claim Denial Form",
        purpose: "Capture denial reasons and categorize denial workflow for remediation and appeal.",
        fields: [
          { key: "claim_id", label: "Claim ID", type: "text", required: true },
          { key: "response_id", label: "Claim Response ID", type: "text" },
          { key: "denial_reason_id", label: "Denial Reason ID", type: "text" },
          { key: "denial_category", label: "Denial Category", type: "text" },
          { key: "denial_details", label: "Denial Details", type: "textarea" },
          { key: "denied_amount", label: "Denied Amount", type: "number" },
          { key: "denied_at", label: "Denied At", type: "datetime-local" }
        ]
      },
      {
        id: "rcm_appeal",
        title: "Appeal Record Form",
        purpose: "Manage denial appeals with lifecycle tracking and documented corrective evidence.",
        fields: [
          { key: "claim_id", label: "Claim ID", type: "text", required: true },
          { key: "denial_id", label: "Denial ID", type: "text" },
          { key: "appeal_status", label: "Appeal Status", type: "select", options: ["OPEN", "IN_PROGRESS", "UNDER_REVIEW", "APPROVED", "REJECTED", "CLOSED"] },
          { key: "appeal_notes", label: "Appeal Notes", type: "textarea" },
          { key: "filed_at", label: "Filed At", type: "datetime-local" },
          { key: "resolved_at", label: "Resolved At", type: "datetime-local" }
        ]
      },
      {
        id: "rcm_remittance_payment",
        title: "Remittance & Payment Allocation Form",
        purpose: "Post remittance advice and allocate received payments to claims for reconciliation.",
        fields: [
          { key: "claim_id", label: "Claim ID", type: "text" },
          { key: "payer_name", label: "Payer Name", type: "text" },
          { key: "remittance_number", label: "Remittance Number", type: "text", required: true },
          { key: "payment_date", label: "Payment Date", type: "date" },
          { key: "total_paid_amount", label: "Total Paid Amount", type: "number", required: true },
          { key: "allocation_amount", label: "Allocation Amount", type: "number" },
          { key: "allocation_status", label: "Allocation Status", type: "select", options: ["POSTED", "PARTIAL", "UNMATCHED"] },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "rcm_revenue_metric",
        title: "Revenue Metric Form",
        purpose: "Store RCM KPI metrics and executive revenue intelligence snapshots.",
        fields: [
          { key: "metric_date", label: "Metric Date", type: "date", required: true },
          { key: "metric_key", label: "Metric Key", type: "text", required: true },
          { key: "metric_value", label: "Metric Value", type: "number", required: true },
          { key: "metric_unit", label: "Metric Unit", type: "text" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 45,
    name: "Cost Accounting & Department Profitability",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "Cost Classification",
        description: "Define cost centers and categories for direct, indirect, and capital cost governance.",
        vitalsCollected: "Cost structure readiness",
        servicesProvided: "Cost governance foundation",
        queueRouting: "Finance setup queue",
        interModuleLinks: "Finance Accounting, HR, Inventory, Facility"
      },
      {
        id: "stage_2",
        label: "Cost Capture",
        description: "Capture departmental and service-linked costs with period and facility context.",
        vitalsCollected: "Cost completeness and tagging quality",
        servicesProvided: "Direct and overhead cost capture",
        queueRouting: "Cost validation queue",
        interModuleLinks: "Pharmacy, Lab, OT, ICU, Nursing, Procurement"
      },
      {
        id: "stage_3",
        label: "Overhead Allocation",
        description: "Allocate shared overhead using activity-based cost drivers and approved rules.",
        vitalsCollected: "Allocation driver utilization",
        servicesProvided: "Activity-based costing",
        queueRouting: "Allocation approval queue",
        interModuleLinks: "Facility, ICT, Admin, HR"
      },
      {
        id: "stage_4",
        label: "Service Costing",
        description: "Compute true service-level cost and margin for procedures, tests, and inpatient days.",
        vitalsCollected: "Unit cost and margin signals",
        servicesProvided: "Service-level profitability analytics",
        queueRouting: "Pricing review queue",
        interModuleLinks: "Billing, Revenue Cycle, Insurance, Reporting"
      },
      {
        id: "stage_5",
        label: "Department Profitability",
        description: "Publish department-level profitability snapshots with net margin and cost-to-revenue KPIs.",
        vitalsCollected: "Department margin health",
        servicesProvided: "Department profitability reporting",
        queueRouting: "Executive finance queue",
        interModuleLinks: "Executive Dashboard, Accounting, Reporting"
      },
      {
        id: "stage_6",
        label: "Optimization",
        description: "Record pricing recommendations and optimization actions for strategic financial improvement.",
        vitalsCollected: "Optimization impact tracking",
        servicesProvided: "Pricing and margin optimization",
        queueRouting: "Decision implementation queue",
        interModuleLinks: "AI Analytics, Revenue Cycle, Billing"
      }
    ],
    forms: [
      {
        id: "cost_center_setup",
        title: "Cost Center Setup Form",
        purpose: "Register or update departmental cost centers used for profitability and allocation rules.",
        fields: [
          { key: "code", label: "Cost Center Code", type: "text", required: true },
          { key: "name", label: "Cost Center Name", type: "text", required: true },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "department_name", label: "Department Name", type: "text" },
          {
            key: "type",
            label: "Cost Center Type",
            type: "select",
            options: ["CLINICAL", "SUPPORT", "ADMIN"]
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["ACTIVE", "INACTIVE"]
          },
          { key: "description", label: "Description", type: "textarea" }
        ]
      },
      {
        id: "cost_category_setup",
        title: "Cost Category Setup Form",
        purpose: "Define direct, indirect, and capital cost categories for consistent accounting classification.",
        fields: [
          { key: "code", label: "Category Code", type: "text", required: true },
          { key: "name", label: "Category Name", type: "text", required: true },
          {
            key: "classification",
            label: "Classification",
            type: "select",
            options: ["DIRECT", "INDIRECT", "CAPITAL"],
            required: true
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["ACTIVE", "INACTIVE"]
          },
          { key: "description", label: "Description", type: "textarea" }
        ]
      },
      {
        id: "cost_entry",
        title: "Cost Entry Form",
        purpose: "Capture period-based cost entries linked to cost center, service, and department context.",
        fields: [
          { key: "period_date", label: "Period Date", type: "date", required: true },
          { key: "period_month", label: "Period Month", type: "number" },
          { key: "period_year", label: "Period Year", type: "number" },
          { key: "cost_center_id", label: "Cost Center ID", type: "text" },
          { key: "cost_center_code", label: "Cost Center Code", type: "text" },
          { key: "cost_category_id", label: "Cost Category ID", type: "text" },
          {
            key: "classification",
            label: "Classification",
            type: "select",
            options: ["DIRECT", "INDIRECT", "CAPITAL"]
          },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "department_name", label: "Department Name", type: "text" },
          { key: "service_code", label: "Service Code", type: "text" },
          { key: "service_name", label: "Service Name", type: "text" },
          { key: "quantity", label: "Quantity", type: "number" },
          { key: "unit_cost", label: "Unit Cost", type: "number" },
          { key: "amount", label: "Amount", type: "number", required: true },
          { key: "vendor_id", label: "Vendor ID", type: "text" },
          { key: "vendor_name", label: "Vendor Name", type: "text" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "overhead_allocation",
        title: "Overhead Allocation Form",
        purpose: "Allocate shared overhead cost using source-target cost centers and activity drivers.",
        fields: [
          { key: "period_date", label: "Period Date", type: "date", required: true },
          { key: "source_cost_center_id", label: "Source Cost Center ID", type: "text" },
          { key: "source_cost_center_code", label: "Source Cost Center Code", type: "text" },
          { key: "target_cost_center_id", label: "Target Cost Center ID", type: "text" },
          { key: "target_cost_center_code", label: "Target Cost Center Code", type: "text" },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "department_name", label: "Department Name", type: "text" },
          {
            key: "driver_type",
            label: "Cost Driver Type",
            type: "select",
            options: ["MACHINE_HOURS", "PATIENT_VOLUME", "NURSING_HOURS", "SQUARE_METER", "MANUAL"],
            required: true
          },
          { key: "driver_value", label: "Driver Value", type: "number" },
          { key: "allocation_amount", label: "Allocation Amount", type: "number", required: true },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "service_costing",
        title: "Service Costing Form",
        purpose: "Record service-level revenue/cost values and calculate true margin per service line.",
        fields: [
          { key: "period_date", label: "Period Date", type: "date", required: true },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "department_name", label: "Department Name", type: "text" },
          { key: "cost_center_id", label: "Cost Center ID", type: "text" },
          { key: "service_id", label: "Service ID", type: "text" },
          { key: "service_code", label: "Service Code", type: "text", required: true },
          { key: "service_name", label: "Service Name", type: "text", required: true },
          { key: "volume_count", label: "Volume Count", type: "number" },
          { key: "revenue_amount", label: "Revenue / Billed Amount", type: "number", required: true },
          { key: "direct_cost", label: "Direct Cost", type: "number", required: true },
          { key: "allocated_overhead", label: "Allocated Overhead", type: "number", required: true },
          { key: "total_cost", label: "Total Cost (optional override)", type: "number" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "department_profitability",
        title: "Department Profitability Form",
        purpose: "Store department margin snapshots for executive profitability comparison and trend tracking.",
        fields: [
          { key: "period_start", label: "Period Start", type: "date", required: true },
          { key: "period_end", label: "Period End", type: "date", required: true },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "department_name", label: "Department Name", type: "text", required: true },
          { key: "cost_center_id", label: "Cost Center ID", type: "text" },
          { key: "revenue_amount", label: "Revenue Amount", type: "number", required: true },
          { key: "direct_cost", label: "Direct Cost", type: "number", required: true },
          { key: "allocated_overhead", label: "Allocated Overhead", type: "number", required: true },
          { key: "cases_count", label: "Cases Count", type: "number" },
          { key: "cost_per_case", label: "Cost per Case", type: "number" },
          { key: "revenue_per_case", label: "Revenue per Case", type: "number" },
          { key: "occupancy_rate", label: "Occupancy Rate (%)", type: "number" },
          { key: "staff_cost_ratio", label: "Staff Cost Ratio (%)", type: "number" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "pricing_recommendation",
        title: "Pricing Recommendation Form",
        purpose: "Capture pricing optimization actions and expected margin impact for strategic review.",
        fields: [
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "department_name", label: "Department Name", type: "text" },
          { key: "service_code", label: "Service Code", type: "text", required: true },
          { key: "service_name", label: "Service Name", type: "text", required: true },
          { key: "current_price", label: "Current Price", type: "number", required: true },
          { key: "recommended_price", label: "Recommended Price", type: "number", required: true },
          { key: "expected_margin_impact_percent", label: "Expected Margin Impact (%)", type: "number" },
          { key: "confidence_score", label: "Confidence Score", type: "number" },
          { key: "reason", label: "Reason", type: "textarea" },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["OPEN", "APPROVED", "IMPLEMENTED", "REJECTED"]
          }
        ]
      }
    ]
  },
  {
    id: 46,
    name: "Strategic Planning & Executive Dashboard",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "KPI Governance",
        description: "Define enterprise KPI catalogue, ownership, targets, and thresholds for executive monitoring.",
        vitalsCollected: "Target benchmarks and risk thresholds",
        servicesProvided: "KPI definition and target governance",
        queueRouting: "Executive KPI setup queue",
        interModuleLinks: "Finance, Clinical Governance, HR, Operations"
      },
      {
        id: "stage_2",
        label: "Performance Aggregation",
        description: "Ingest KPI values and aggregate cross-module performance for executive-level intelligence.",
        vitalsCollected: "Financial, clinical, operational KPI values",
        servicesProvided: "Performance aggregation and trend tracking",
        queueRouting: "Executive analytics queue",
        interModuleLinks: "Billing, RCM, EMR, ICU, OT, Workforce"
      },
      {
        id: "stage_3",
        label: "Risk & Compliance Oversight",
        description: "Capture strategic risks, compliance concerns, and alert escalation signals for leadership action.",
        vitalsCollected: "Risk severity and compliance flags",
        servicesProvided: "Risk logging and governance escalation",
        queueRouting: "Executive risk queue",
        interModuleLinks: "Quality Assurance, Legal, Infection Control, Security"
      },
      {
        id: "stage_4",
        label: "Forecasting & Simulation",
        description: "Generate predictive forecasts and strategic what-if simulations to support planning decisions.",
        vitalsCollected: "Forecast confidence and scenario impact metrics",
        servicesProvided: "Forecasting and scenario modeling",
        queueRouting: "Strategy simulation queue",
        interModuleLinks: "AI Analytics, Financial Accounting, Capacity Planning"
      },
      {
        id: "stage_5",
        label: "Multi-Facility Benchmarking",
        description: "Record facility rankings and benchmark branch-level performance for strategic prioritization.",
        vitalsCollected: "Facility scores and comparative deltas",
        servicesProvided: "Facility ranking and benchmarking",
        queueRouting: "Group strategy review queue",
        interModuleLinks: "Corporate HQ Dashboard, Reporting"
      },
      {
        id: "stage_6",
        label: "Executive Action Tracking",
        description: "Track strategic goals, executive notes, and action closure against target outcomes.",
        vitalsCollected: "Goal progress and action completion",
        servicesProvided: "Executive decision tracking",
        queueRouting: "Board review queue",
        interModuleLinks: "All enterprise modules"
      }
    ],
    forms: [
      {
        id: "strategic_kpi_definition",
        title: "Strategic KPI Definition Form",
        purpose: "Define standardized strategic KPIs used by executives for performance monitoring.",
        fields: [
          { key: "code", label: "KPI Code", type: "text", required: true },
          { key: "name", label: "KPI Name", type: "text", required: true },
          {
            key: "category",
            label: "Category",
            type: "select",
            options: ["FINANCIAL", "CLINICAL", "OPERATIONAL", "WORKFORCE", "RISK", "COMPLIANCE"]
          },
          { key: "domain", label: "Domain", type: "text" },
          { key: "unit", label: "Unit", type: "text" },
          {
            key: "target_direction",
            label: "Target Direction",
            type: "select",
            options: ["HIGHER_IS_BETTER", "LOWER_IS_BETTER", "RANGE_TARGET"]
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["ACTIVE", "INACTIVE", "ARCHIVED"]
          },
          { key: "description", label: "Description", type: "textarea" }
        ]
      },
      {
        id: "strategic_kpi_target",
        title: "Strategic KPI Target Form",
        purpose: "Assign period-based KPI targets with warning and critical thresholds for leadership governance.",
        fields: [
          { key: "kpi_definition_id", label: "KPI Definition ID", type: "text" },
          { key: "period_start", label: "Period Start", type: "date", required: true },
          { key: "period_end", label: "Period End", type: "date", required: true },
          { key: "target_value", label: "Target Value", type: "number", required: true },
          { key: "warning_threshold", label: "Warning Threshold", type: "number" },
          { key: "critical_threshold", label: "Critical Threshold", type: "number" },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["ACTIVE", "PAUSED", "CLOSED"]
          },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "strategic_kpi_value",
        title: "Strategic KPI Value Form",
        purpose: "Capture measured KPI values and trend context used in the executive dashboard.",
        fields: [
          { key: "kpi_definition_id", label: "KPI Definition ID", type: "text" },
          { key: "metric_date", label: "Metric Date", type: "date", required: true },
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "department_name", label: "Department Name", type: "text" },
          { key: "current_value", label: "Current Value", type: "number", required: true },
          { key: "target_value", label: "Target Value", type: "number" },
          {
            key: "trend_direction",
            label: "Trend Direction",
            type: "select",
            options: ["UP", "DOWN", "STABLE"]
          },
          {
            key: "risk_level",
            label: "Risk Level",
            type: "select",
            options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
          },
          { key: "source_module", label: "Source Module", type: "text" },
          { key: "metadata", label: "Metadata (JSON)", type: "textarea" }
        ]
      },
      {
        id: "strategic_goal",
        title: "Strategic Goal Form",
        purpose: "Record strategic goals, ownership, target values, and progress for board-level tracking.",
        fields: [
          { key: "goal_code", label: "Goal Code", type: "text" },
          { key: "title", label: "Goal Title", type: "text", required: true },
          { key: "domain", label: "Domain", type: "text" },
          { key: "owner_role", label: "Owner Role", type: "text" },
          { key: "start_date", label: "Start Date", type: "date" },
          { key: "end_date", label: "End Date", type: "date" },
          { key: "target_value", label: "Target Value", type: "number" },
          { key: "current_value", label: "Current Value", type: "number" },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["ACTIVE", "ON_TRACK", "AT_RISK", "DELAYED", "COMPLETED", "CANCELLED"]
          },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "strategic_facility_ranking",
        title: "Facility Ranking Form",
        purpose: "Capture facility ranking snapshots for cross-branch strategic benchmarking.",
        fields: [
          { key: "ranking_date", label: "Ranking Date", type: "date", required: true },
          { key: "metric_key", label: "Metric Key", type: "text", required: true },
          { key: "rank_position", label: "Rank Position", type: "number", required: true },
          { key: "score", label: "Score", type: "number", required: true },
          { key: "comparative_value", label: "Comparative Value", type: "number" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "strategic_forecasting_model",
        title: "Forecasting Model Form",
        purpose: "Store executive forecast outputs with confidence and horizon for planning actions.",
        fields: [
          { key: "model_name", label: "Model Name", type: "text", required: true },
          { key: "metric_key", label: "Metric Key", type: "text", required: true },
          { key: "forecast_date", label: "Forecast Date", type: "date", required: true },
          { key: "horizon_days", label: "Horizon Days", type: "number" },
          { key: "predicted_value", label: "Predicted Value", type: "number", required: true },
          { key: "confidence_score", label: "Confidence Score", type: "number" },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["ACTIVE", "REVIEW", "ARCHIVED"]
          },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "strategic_scenario_simulation",
        title: "Scenario Simulation Form",
        purpose: "Run and capture strategic what-if simulations for executive decision support.",
        fields: [
          { key: "scenario_name", label: "Scenario Name", type: "text", required: true },
          { key: "assumption_payload", label: "Assumptions (JSON)", type: "textarea" },
          { key: "projected_revenue_impact", label: "Projected Revenue Impact", type: "number" },
          { key: "projected_cost_impact", label: "Projected Cost Impact", type: "number" },
          { key: "projected_margin_impact", label: "Projected Margin Impact", type: "number" },
          { key: "projected_risk_score", label: "Projected Risk Score", type: "number" },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["DRAFT", "REVIEW", "APPROVED", "IMPLEMENTED", "REJECTED"]
          }
        ]
      },
      {
        id: "strategic_risk_alert",
        title: "Strategic Risk Alert Form",
        purpose: "Capture strategic and compliance risk alerts requiring executive oversight.",
        fields: [
          { key: "alert_type", label: "Alert Type", type: "text", required: true },
          {
            key: "severity",
            label: "Severity",
            type: "select",
            options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED", "CLOSED"]
          },
          { key: "description", label: "Description", type: "textarea", required: true },
          { key: "source_module", label: "Source Module", type: "text" },
          { key: "risk_score", label: "Risk Score", type: "number" },
          { key: "detected_at", label: "Detected At", type: "datetime-local" }
        ]
      },
      {
        id: "executive_note",
        title: "Executive Note Form",
        purpose: "Document executive directives, observations, and strategic follow-up notes.",
        fields: [
          {
            key: "note_type",
            label: "Note Type",
            type: "select",
            options: ["STRATEGIC", "FINANCIAL", "CLINICAL", "RISK", "COMPLIANCE", "GOVERNANCE"]
          },
          { key: "title", label: "Title", type: "text" },
          { key: "message", label: "Message", type: "textarea", required: true },
          { key: "linked_entity_type", label: "Linked Entity Type", type: "text" },
          { key: "linked_entity_id", label: "Linked Entity ID", type: "text" },
          {
            key: "priority",
            label: "Priority",
            type: "select",
            options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["OPEN", "IN_PROGRESS", "ON_HOLD", "RESOLVED", "CLOSED"]
          },
          { key: "author_role", label: "Author Role", type: "text" }
        ]
      }
    ]
  },
  {
    id: 47,
    name: "System Orchestration Architecture",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "Ownership Guardrails",
        description: "Define module data ownership boundaries so each domain owns writes to its own records.",
        vitalsCollected: "Entity ownership registry and scope context",
        servicesProvided: "Ownership validation and enforcement",
        queueRouting: "Architecture governance queue",
        interModuleLinks: "EMR, RCM, Cost Accounting, HR, Pharmacy"
      },
      {
        id: "stage_2",
        label: "Synchronous Contracts",
        description: "Configure real-time service contracts for validations such as eligibility, stock, and bed checks.",
        vitalsCollected: "Contract route health and latency",
        servicesProvided: "Synchronous service integration",
        queueRouting: "Service contract queue",
        interModuleLinks: "Insurance, Inventory, Bed Management"
      },
      {
        id: "stage_3",
        label: "Event Publication",
        description: "Publish domain events from operational modules into the orchestration outbox/event stream.",
        vitalsCollected: "Event payload quality and publish time",
        servicesProvided: "Event outbox publishing",
        queueRouting: "Event outbox queue",
        interModuleLinks: "All operational modules"
      },
      {
        id: "stage_4",
        label: "Reaction Processing",
        description: "Process pending events and trigger subscribed reactions across financial and analytics domains.",
        vitalsCollected: "Processed/failed reaction counts",
        servicesProvided: "Asynchronous reaction execution",
        queueRouting: "Reaction worker queue",
        interModuleLinks: "RCM, Cost Accounting, Analytics"
      },
      {
        id: "stage_5",
        label: "Failure Recovery",
        description: "Reprocess failed events, enforce retry discipline, and preserve immutable reaction logs.",
        vitalsCollected: "Retry attempts and failure reasons",
        servicesProvided: "Replay and error recovery",
        queueRouting: "Incident remediation queue",
        interModuleLinks: "Audit, Helpdesk, Security"
      },
      {
        id: "stage_6",
        label: "Executive Signal Feed",
        description: "Publish orchestration outcomes to KPI, AI, and executive dashboards without direct cross-module writes.",
        vitalsCollected: "KPI freshness and risk alert latency",
        servicesProvided: "Cross-layer strategic signal delivery",
        queueRouting: "Executive analytics queue",
        interModuleLinks: "Strategic Dashboard, AI Analytics"
      }
    ],
    forms: [
      {
        id: "orchestration_event_publish",
        title: "Orchestration Event Publish Form",
        purpose: "Publish a domain event through the orchestration layer with explicit ownership and scope metadata.",
        fields: [
          { key: "facility_id", label: "Facility ID", type: "text", required: true },
          { key: "tenant_id", label: "Tenant ID", type: "text" },
          { key: "department_id", label: "Department ID", type: "text" },
          {
            key: "event_type",
            label: "Event Type",
            type: "select",
            required: true,
            options: [
              "PATIENT_REGISTERED",
              "INSURANCE_VERIFIED",
              "VISIT_CREATED",
              "CONSULTATION_COMPLETED",
              "LAB_REQUESTED",
              "LAB_RESULT_COMPLETED",
              "PATIENT_ADMITTED",
              "BED_ALLOCATED",
              "SURGERY_COMPLETED",
              "PATIENT_DISCHARGED",
              "CLAIM_SUBMITTED",
              "CLAIM_APPROVED",
              "PAYMENT_RECEIVED",
              "CLAIM_DENIED"
            ]
          },
          {
            key: "source_module",
            label: "Source Module",
            type: "select",
            required: true,
            options: [
              "PATIENT_REGISTRATION",
              "EMR",
              "LABORATORY",
              "RADIOLOGY",
              "PHARMACY",
              "INPATIENT",
              "OT",
              "EMERGENCY",
              "ICU",
              "RCM",
              "COST_ACCOUNTING",
              "ANALYTICS",
              "ORCHESTRATION"
            ]
          },
          { key: "data_owner", label: "Data Owner", type: "text" },
          { key: "entity_type", label: "Entity Type", type: "text" },
          { key: "entity_id", label: "Entity ID", type: "text" },
          { key: "patient_id", label: "Patient ID", type: "text" },
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "payload_json", label: "Payload (JSON)", type: "textarea" },
          {
            key: "process_async",
            label: "Process Async",
            type: "select",
            options: ["true", "false"]
          },
          {
            key: "bypass_ownership_rule",
            label: "Bypass Ownership Rule",
            type: "select",
            options: ["false", "true"]
          }
        ]
      },
      {
        id: "orchestration_process_pending",
        title: "Orchestration Process Pending Form",
        purpose: "Trigger pending event processing for a facility and capture throughput for operations monitoring.",
        fields: [
          { key: "facility_id", label: "Facility ID", type: "text", required: true },
          { key: "limit", label: "Batch Limit", type: "number" }
        ]
      },
      {
        id: "orchestration_reprocess_event",
        title: "Orchestration Reprocess Event Form",
        purpose: "Replay a specific event by ID to recover from downstream failures without data mutation shortcuts.",
        fields: [
          { key: "facility_id", label: "Facility ID", type: "text", required: true },
          { key: "event_id", label: "Event ID", type: "text", required: true }
        ]
      },
      {
        id: "orchestration_list_events",
        title: "Orchestration Event Query Form",
        purpose: "Query orchestration events by facility, type, and status for governance and troubleshooting.",
        fields: [
          { key: "facility_id", label: "Facility ID", type: "text", required: true },
          { key: "event_type", label: "Event Type", type: "text" },
          { key: "status", label: "Status", type: "text" },
          { key: "limit", label: "Result Limit", type: "number" }
        ]
      }
    ]
  },
  {
    id: 5,
    name: "Bed/Ward Management",
    premium: true,
    stages: stageSet(["Initiation", "Allocation", "Monitoring", "Transfer", "Discharge", "Completion"]),
    forms: [
      {
        id: "bed_allocation",
        title: "Bed Allocation Form",
        purpose: "Allocate bed/ward to patient.",
        fields: [
          ...patientSearchFields,
          { key: "ward", label: "Ward", type: "text", required: true },
          { key: "bed", label: "Bed", type: "text", required: true },
          { key: "allocation_reason", label: "Allocation Reason", type: "textarea" }
        ]
      },
      {
        id: "bed_transfer",
        title: "Bed Transfer Form",
        purpose: "Move patient from one bed/ward to another.",
        fields: [
          ...patientSearchFields,
          { key: "from_bed", label: "From Bed/Ward", type: "text", required: true },
          { key: "to_bed", label: "To Bed/Ward", type: "text", required: true },
          { key: "reason", label: "Transfer Reason", type: "textarea", required: true }
        ]
      },
      {
        id: "cleaning_maintenance",
        title: "Cleaning/Maintenance Request Form",
        purpose: "Raise ward/bed maintenance tasks.",
        fields: [
          { key: "bed_or_ward_id", label: "Bed/Ward ID", type: "text", required: true },
          { key: "issue_description", label: "Issue Description", type: "textarea", required: true },
          { key: "priority", label: "Priority", type: "select", options: ["low", "medium", "high"], required: true }
        ]
      }
    ]
  },
  {
    id: 6,
    name: "EHR / Medical Records",
    premium: true,
    stages: stageSet(["Initiation", "View", "Add Entry", "Share", "Update", "Completion"]),
    forms: [
      {
        id: "ehr_clinical_encounter",
        title: "Clinical Encounter Form",
        purpose: "Capture clinical encounter details.",
        fields: [
          ...patientSearchFields,
          { key: "chief_complaint", label: "Chief Complaint", type: "text", required: true, note: "Reason for visit in patient's own words" },
          { key: "history_of_presenting_illness", label: "History of Presenting Illness", type: "textarea", required: true, note: "Onset, duration, severity, progression, and associated symptoms" },
          { key: "past_medical_history", label: "Past Medical History", type: "textarea" },
          { key: "past_surgical_history", label: "Past Surgical History", type: "textarea" },
          { key: "family_history", label: "Family History", type: "textarea" },
          { key: "social_history", label: "Social History", type: "textarea" },
          { key: "review_of_systems", label: "Review of Systems", type: "textarea" },
          { key: "physical_examination", label: "Physical Examination", type: "textarea", required: true },
          { key: "assessment_impression", label: "Assessment / Impression", type: "textarea", required: true },
          { key: "plan", label: "Plan", type: "textarea", required: true }
        ]
      },
      {
        id: "ehr_diagnosis_entry",
        title: "Diagnosis Entry Form",
        purpose: "Capture diagnosis entry details.",
        fields: [
          ...patientSearchFields,
          { key: "icd_10_code", label: "ICD-10 Code", type: "text", required: true, note: "Searchable ICD-10 code and description" },
          { key: "diagnosis_type", label: "Diagnosis Type", type: "select", required: true, options: ["Principal", "Secondary", "Complication", "Comorbidity"] },
          { key: "status", label: "Status", type: "select", required: true, options: ["Provisional", "Confirmed", "Differential", "Ruled out"] },
          { key: "onset_date", label: "Onset Date", type: "date" },
          { key: "is_chronic", label: "Is Chronic", type: "checkbox", note: "Add to patient's problem list if chronic" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "ehr_vital_signs",
        title: "Vital Signs Form",
        purpose: "Capture vital signs details.",
        fields: [
          ...patientSearchFields,
          ...vitalsFields,
          { key: "pain_score_0_10", label: "Pain Score (0-10)", type: "number" },
          { key: "blood_glucose_mmol_l", label: "Blood Glucose (mmol/L)", type: "number" },
          { key: "urine_output_ml", label: "Urine Output (mL)", type: "number" }
        ]
      },
      {
        id: "ehr_progress_note",
        title: "Progress Note Form",
        purpose: "Capture SOAP progress note details.",
        fields: [
          ...patientSearchFields,
          { key: "note_date_time", label: "Note Date/Time", type: "datetime-local", required: true, note: "Auto-filled with current timestamp if configured by facility" },
          { key: "soap_subjective", label: "SOAP - Subjective", type: "textarea", required: true },
          { key: "soap_objective", label: "SOAP - Objective", type: "textarea", required: true },
          { key: "soap_assessment", label: "SOAP - Assessment", type: "textarea", required: true },
          { key: "soap_plan", label: "SOAP - Plan", type: "textarea", required: true }
        ]
      },
      {
        id: "ehr_clinical_order",
        title: "Clinical Order Form",
        purpose: "Capture clinical orders and route them to the correct downstream module.",
        fields: [
          ...patientSearchFields,
          {
            key: "order_type",
            label: "Order Type",
            type: "select",
            required: true,
            options: ["Lab", "Radiology", "Referral", "Diet", "Procedure", "Nursing", "Physiotherapy"],
            note: "Select the receiving department for this clinical order"
          },
          {
            key: "priority",
            label: "Priority",
            type: "select",
            required: true,
            options: ["Routine", "Urgent", "STAT"]
          },
          {
            key: "clinical_indication",
            label: "Clinical Indication",
            type: "textarea",
            required: true,
            note: "Reason for the order"
          },
          {
            key: "special_instructions",
            label: "Special Instructions",
            type: "textarea",
            note: "Additional instructions for the receiving department"
          }
        ]
      }
    ]
  },
  {
    id: 7,
    name: "Nursing Management",
    premium: true,
    stages: stageSet(["Initiation", "Vitals Check", "Medication", "Notes", "Handover", "Completion"]),
    forms: [
      {
        id: "nursing_rounds",
        title: "Nursing Rounds Form",
        purpose: "Capture vitals and nursing actions.",
        fields: [
          { key: "patient_from_ward", label: "Patient (Ward list)", type: "text", required: true },
          ...vitalsFields,
          { key: "pain_score", label: "Pain Score", type: "number" },
          { key: "prescription_id", label: "Prescription ID (for MAR)", type: "text" },
          {
            key: "medication_status",
            label: "Medication Status",
            type: "select",
            options: ["SCHEDULED", "GIVEN", "MISSED", "DELAYED", "REFUSED"]
          },
          { key: "med_route", label: "Medication Route", type: "select", options: ["ORAL", "IV", "IM", "SC", "TOPICAL", "OTHER"] },
          { key: "med_dose", label: "Medication Dose", type: "text" },
          { key: "scheduled_time", label: "Scheduled Time", type: "datetime-local" },
          { key: "actual_time", label: "Actual Administration Time", type: "datetime-local" },
          { key: "missed_dose_reason", label: "Missed Dose Reason", type: "textarea" },
          { key: "med_admin", label: "Medication Administration", type: "textarea" },
          { key: "nursing_notes", label: "Nursing Notes", type: "textarea" },
          { key: "wound_care", label: "Wound Care / Dressing", type: "textarea" },
          { key: "oral_intake_ml", label: "Oral Intake (ml)", type: "number" },
          { key: "iv_intake_ml", label: "IV Intake (ml)", type: "number" },
          { key: "urine_output_ml", label: "Urine Output (ml)", type: "number" },
          { key: "stool_output_ml", label: "Stool Output (ml)", type: "number" },
          { key: "drain_output_ml", label: "Drain Output (ml)", type: "number" },
          { key: "vomit_output_ml", label: "Vomit Output (ml)", type: "number" },
          { key: "intake_output_notes", label: "Intake / Output Notes", type: "textarea" },
          { key: "nursing_diagnosis", label: "Nursing Diagnosis", type: "textarea" },
          { key: "care_goal", label: "Care Goal", type: "textarea" },
          { key: "intervention", label: "Intervention", type: "textarea" },
          { key: "evaluation", label: "Evaluation", type: "textarea" }
        ]
      },
      {
        id: "shift_handover",
        title: "Shift Handover Form",
        purpose: "Shift transition summary.",
        fields: [
          {
            key: "nurse_name",
            label: "Incoming Nurse Name",
            type: "text",
            required: true,
            note: "Select from hospital nurses or type full name"
          },
          { key: "critical_patients", label: "Critical Patients", type: "textarea" },
          { key: "pending_tasks", label: "Pending Tasks", type: "textarea" },
          { key: "vitals_trends", label: "Vitals Trends", type: "textarea" },
          { key: "notes", label: "Handover Notes", type: "textarea" },
          { key: "acknowledged", label: "Incoming Nurse Acknowledged", type: "select", options: ["true", "false"] }
        ]
      },
      {
        id: "incident_report",
        title: "Nursing Incident Report",
        purpose: "Record medication errors, falls, adverse events, and safety incidents.",
        fields: [
          ...patientSearchFields,
          { key: "incident_category", label: "Incident Category", type: "select", required: true, options: ["Medication Error", "Patient Fall", "Adverse Reaction", "Equipment Failure", "Needle Stick", "Other"] },
          { key: "incident_severity", label: "Severity", type: "select", required: true, options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
          { key: "incident_status", label: "Status", type: "select", options: ["OPEN", "UNDER_REVIEW", "RESOLVED"] },
          { key: "incident_description", label: "Description", type: "textarea", required: true },
          { key: "action_taken", label: "Immediate Action Taken", type: "textarea" }
        ]
      },
      {
        id: "nursing_task",
        title: "Nursing Task Assignment",
        purpose: "Create and assign bedside tasks to incoming or active shift nurses.",
        fields: [
          ...patientSearchFields,
          { key: "task_title", label: "Task Title", type: "text", required: true },
          { key: "task_details", label: "Task Details", type: "textarea", required: true },
          { key: "task_priority", label: "Priority", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
          { key: "task_status", label: "Task Status", type: "select", options: ["PENDING", "IN_PROGRESS", "COMPLETED"] },
          { key: "task_due_at", label: "Due Date/Time", type: "datetime-local" },
          { key: "nurse_name", label: "Assigned Nurse", type: "text", note: "Type or pick nurse name" }
        ]
      }
    ]
  },
  {
    id: 8,
    name: "Laboratory",
    premium: true,
    stages: stageSet(["Order", "Sample Collection", "In Process", "Result Entry", "Verification", "Release"]),
    forms: [
      {
        id: "lab_test_request",
        title: "Lab Order Form",
        purpose: "Capture lab order details.",
        fields: [
          { key: "patient", label: "Patient", type: "text", required: true, note: "Auto-filled from encounter" },
          { key: "ordering_doctor", label: "Ordering doctor", type: "text", required: true, note: "Auto-filled from encounter" },
          { key: "tests_requested", label: "Tests requested", type: "text", required: true, note: "Multi-select from test catalogue with category and sample type" },
          { key: "priority", label: "Priority", type: "select", required: true, note: "Routine | Urgent | STAT", options: ["Routine", "Urgent", "STAT"] },
          { key: "clinical_indication", label: "Clinical indication", type: "text", required: true, note: "Why these tests are being ordered" },
          { key: "special_instructions", label: "Special instructions", type: "text", note: "e.g. Fasting, timed specimen, specific time" }
        ]
      },
      {
        id: "lab_sample_collection",
        title: "Specimen Collection Form",
        purpose: "Capture specimen collection details.",
        fields: [
          { key: "patient", label: "Patient", type: "text", required: true, note: "Auto-filled from lab order" },
          { key: "request_id", label: "Lab Request ID", type: "text", required: true },
          { key: "test_s_ordered", label: "Test(s) ordered", type: "text", required: true, note: "List of ordered tests" },
          { key: "specimen_type", label: "Specimen type", type: "select", required: true, note: "Auto-filled based on test - blood, urine, swab", options: ["Blood", "Urine", "Swab", "Stool", "Sputum", "CSF", "Tissue", "Other"] },
          { key: "tube_type", label: "Tube type", type: "select", required: true, note: "Colour-coded tube e.g. EDTA purple, SST gold", options: ["EDTA Purple", "SST Gold", "Plain Red", "Citrate Blue", "Fluoride Grey", "Heparin Green", "Sterile Container", "Swab Tube"] },
          { key: "volume_collected_ml", label: "Volume collected (mL)", type: "number", required: true, note: "Actual volume collected" },
          { key: "collection_time", label: "Collection time", type: "datetime-local", required: true, note: "Exact time of collection" },
          { key: "collected_by", label: "Collected by", type: "text", required: true, note: "Auto-filled - logged in phlebotomist" },
          { key: "specimen_condition", label: "Specimen condition", type: "select", required: true, note: "Adequate | Haemolysed | Clotted | Insufficient | Wrong tube", options: ["Adequate", "Haemolysed", "Clotted", "Insufficient", "Wrong tube"] },
          { key: "print_barcode_label", label: "Print barcode label", type: "select", required: true, note: "Auto-generates barcode label for tube", options: ["Print now", "Print later", "Already printed"] }
        ]
      },
      {
        id: "lab_result_entry",
        title: "Result Entry Form",
        purpose: "Capture result entry details.",
        fields: [
          { key: "request_id", label: "Lab Request ID", type: "text", required: true },
          { key: "specimen_barcode", label: "Specimen barcode", type: "text", required: true, note: "Scan or type specimen barcode" },
          { key: "analyte_name", label: "Analyte name", type: "text", required: true, note: "Auto-filled from test definition" },
          { key: "result_value", label: "Result value", type: "text", required: true, note: "Numeric or text result" },
          { key: "result_unit", label: "Result unit", type: "text", required: true, note: "Auto-filled from test definition" },
          { key: "reference_range", label: "Reference range", type: "text", required: true, note: "Auto-calculated from patient age and gender" },
          { key: "interpretation", label: "Interpretation", type: "select", required: true, note: "Auto-flagged: Normal | Low | High | Critical - editable", options: ["Normal", "Low", "High", "Critical"] },
          { key: "analyser_id", label: "Analyser ID", type: "select", note: "Instrument that produced the result", options: ["Manual Entry", "Haematology Analyser", "Biochemistry Analyser", "Microbiology Bench", "External Reference Lab"] },
          { key: "technician_notes", label: "Technician notes", type: "textarea", note: "Comments on result quality or methodology" },
          { key: "critical_value_alert", label: "Critical value alert", type: "select", required: true, note: "Auto-triggers alert if critical threshold crossed", options: ["No alert", "Notify ordering doctor", "Escalate critical alert"] }
        ]
      },
      {
        id: "lab_quality_control",
        title: "Quality Control Form",
        purpose: "Capture quality control details.",
        fields: [
          { key: "instrument", label: "Instrument", type: "select", required: true, note: "Analyser being quality controlled", options: ["Haematology Analyser", "Biochemistry Analyser", "Microbiology Incubator", "Centrifuge", "Microscope", "Manual Bench"] },
          { key: "test_analyte", label: "Test / analyte", type: "select", required: true, note: "Test being QC'd", options: ["Full Blood Count", "Malaria Parasites", "Glucose", "Creatinine", "ALT/AST", "Urinalysis", "Culture & Sensitivity"] },
          { key: "qc_level", label: "QC level", type: "select", required: true, note: "Level 1 (low) | Level 2 (normal) | Level 3 (high)", options: ["Level 1 (low)", "Level 2 (normal)", "Level 3 (high)"] },
          { key: "expected_value", label: "Expected value", type: "text", required: true, note: "Target value from QC lot insert" },
          { key: "measured_value", label: "Measured value", type: "number", required: true, note: "Result obtained on QC material" },
          { key: "westgard_rule_violated", label: "Westgard rule violated", type: "select", required: true, note: "Auto-checked against Westgard rules", options: ["None", "1-2s", "1-3s", "2-2s", "R-4s", "4-1s", "10x"] },
          { key: "qc_result", label: "QC result", type: "select", required: true, note: "Pass | Fail - auto-determined", options: ["Pass", "Fail", "Repeat required"] },
          { key: "action_taken", label: "Action taken", type: "textarea", note: "Required if QC fails - recalibration, repeat, engineer call" }
        ]
      }
    ]
  },
  {
    id: 9,
    name: "Radiology & Imaging",
    premium: true,
    stages: stageSet([
      "Order Intake",
      "Scheduling",
      "Acquisition",
      "Reporting",
      "Critical Alerts",
      "Completion"
    ]),
    forms: [
      {
        id: "imaging_request",
        title: "Imaging Request Form",
        purpose: "Create radiology order with urgency, indication, and modality planning.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID (optional)", type: "text" },
          {
            key: "imaging_type",
            label: "Imaging Type",
            type: "select",
            options: ["X-RAY", "CT", "MRI", "ULTRASOUND", "MAMMOGRAPHY", "FLUOROSCOPY", "INTERVENTIONAL"],
            required: true
          },
          { key: "body_region", label: "Body Part/Region", type: "text" },
          { key: "clinical_indication", label: "Clinical Indication", type: "textarea" },
          { key: "urgency", label: "Urgency", type: "select", options: ["ROUTINE", "URGENT", "STAT"] },
          { key: "contrast_required", label: "Contrast Required", type: "checkbox" },
          { key: "contrast_type", label: "Contrast Type", type: "text" },
          { key: "special_instructions", label: "Special Instructions", type: "textarea" },
          { key: "provisional_diagnosis", label: "Provisional Diagnosis", type: "text" },
          { key: "order_source", label: "Order Source", type: "select", options: ["EMERGENCY", "OPD", "IPD", "ICU", "MATERNITY", "SURGERY", "OTHER"] },
          { key: "modality_id", label: "Preferred Modality ID", type: "text" },
          { key: "schedule_at", label: "Preferred Schedule Time", type: "datetime-local" }
        ]
      },
      {
        id: "imaging_schedule",
        title: "Imaging Scheduling Form",
        purpose: "Allocate modality, technician, and scan slot while preventing conflicts.",
        fields: [
          ...patientSearchFields,
          { key: "request_id", label: "Request ID", type: "text", required: true },
          { key: "modality_id", label: "Modality ID", type: "text" },
          { key: "modality_type", label: "Modality Type", type: "select", options: ["X-RAY", "CT", "MRI", "ULTRASOUND", "MAMMOGRAPHY", "FLUOROSCOPY", "INTERVENTIONAL"] },
          { key: "technician_id", label: "Technician ID", type: "text" },
          { key: "scheduled_at", label: "Scheduled Date/Time", type: "datetime-local", required: true },
          { key: "estimated_duration_minutes", label: "Estimated Duration (minutes)", type: "number" },
          { key: "contrast_prep_required", label: "Contrast Prep Required", type: "checkbox" },
          { key: "fasting_required", label: "Fasting Required", type: "checkbox" },
          { key: "prep_notes", label: "Preparation Notes", type: "textarea" },
          { key: "schedule_status", label: "Schedule Status", type: "select", options: ["SCHEDULED", "RESCHEDULED", "CANCELLED"] }
        ]
      },
      {
        id: "imaging_status_transition",
        title: "Order Status Transition Form",
        purpose: "Move request through performed/reported/verified/completed workflow with audit notes.",
        fields: [
          ...patientSearchFields,
          { key: "request_id", label: "Request ID", type: "text", required: true },
          {
            key: "request_status",
            label: "Next Status",
            type: "select",
            options: ["REQUESTED", "SCHEDULED", "PERFORMED", "REPORTED", "VERIFIED", "COMPLETED", "CANCELLED"],
            required: true
          },
          { key: "transition_notes", label: "Transition Notes", type: "textarea" }
        ]
      },
      {
        id: "imaging_modality_setup",
        title: "Modality Setup Form",
        purpose: "Register/update machine, room, and utilization readiness.",
        fields: [
          { key: "modality_name", label: "Modality Name", type: "text", required: true },
          { key: "modality_type", label: "Modality Type", type: "select", options: ["X-RAY", "CT", "MRI", "ULTRASOUND", "MAMMOGRAPHY", "FLUOROSCOPY", "INTERVENTIONAL"], required: true },
          { key: "machine_serial_number", label: "Machine Serial Number", type: "text" },
          { key: "room_name", label: "Room Name", type: "text" },
          { key: "machine_status", label: "Machine Status", type: "select", options: ["AVAILABLE", "IN_USE", "MAINTENANCE", "OUT_OF_SERVICE"] },
          { key: "maintenance_status", label: "Maintenance Status", type: "select", options: ["OK", "DUE", "OVERDUE", "DOWN"] },
          { key: "technician_id", label: "Assigned Technician ID", type: "text" },
          { key: "modality_notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "imaging_study_metadata",
        title: "Study/PACS Metadata Form",
        purpose: "Store study identifiers and viewer details for PACS workflow.",
        fields: [
          ...patientSearchFields,
          { key: "request_id", label: "Request ID", type: "text", required: true },
          { key: "pacs_study_uid", label: "PACS Study UID", type: "text" },
          { key: "pacs_series_uid", label: "PACS Series UID", type: "text" },
          { key: "study_modality_type", label: "Modality Type", type: "select", options: ["X-RAY", "CT", "MRI", "ULTRASOUND", "MAMMOGRAPHY", "FLUOROSCOPY", "INTERVENTIONAL"] },
          { key: "image_count", label: "Image Count", type: "number" },
          { key: "study_status", label: "Study Status", type: "select", options: ["AVAILABLE", "PENDING_UPLOAD", "ARCHIVED"] },
          { key: "viewer_url", label: "Viewer URL", type: "text" },
          { key: "viewer_access_token", label: "Viewer Access Token", type: "text" }
        ]
      },
      {
        id: "imaging_critical_alert",
        title: "Critical Finding Alert Form",
        purpose: "Log critical findings and notification acknowledgements.",
        fields: [
          ...patientSearchFields,
          { key: "request_id", label: "Request ID", type: "text", required: true },
          { key: "alert_severity", label: "Alert Severity", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
          { key: "alert_type", label: "Alert Type", type: "text" },
          { key: "alert_message", label: "Alert Message", type: "textarea", required: true },
          { key: "notified_doctor_id", label: "Notified Doctor ID", type: "text" },
          { key: "acknowledged", label: "Acknowledged", type: "checkbox" }
        ]
      },
      {
        id: "imaging_report_entry",
        title: "Imaging Report Entry Form",
        purpose: "Capture findings, impression, recommendations, and optional AI metadata.",
        fields: [
          ...patientSearchFields,
          { key: "request_id", label: "Request ID", type: "text", required: true },
          { key: "report_status", label: "Report Status", type: "select", options: ["DRAFT", "REPORTED", "VERIFIED", "AMENDED"] },
          { key: "technique", label: "Technique", type: "text" },
          { key: "contrast_used", label: "Contrast Used", type: "text" },
          { key: "upload_images", label: "Upload Images", type: "file" },
          {
            key: "upload_scan_document_photo",
            label: "Upload Scan Document/Photo",
            type: "file",
            note: "JPG, PNG, PDF, DOC/DOCX"
          },
          { key: "report_findings", label: "Report Findings", type: "textarea", required: true },
          { key: "impression", label: "Impression/Diagnosis", type: "textarea" },
          { key: "recommendations", label: "Recommendations", type: "textarea" },
          { key: "critical_findings", label: "Critical Findings", type: "checkbox" },
          { key: "critical_type", label: "Critical Type", type: "text" },
          { key: "critical_message", label: "Critical Message", type: "textarea" },
          { key: "ai_model_version", label: "AI Model Version", type: "text" },
          { key: "ai_confidence", label: "AI Confidence", type: "number" },
          { key: "ai_output", label: "AI Output", type: "textarea" },
          { key: "radiologist_notes", label: "Radiologist Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 10,
    name: "Pharmacy",
    premium: false,
    stages: stageSet([
      "Prescription Queue",
      "Clinical Review",
      "Dispensing",
      "Stock & Compliance",
      "Billing Sync",
      "Completion"
    ]),
    forms: [
      {
        id: "pharmacy_prescription_order",
        title: "Prescription Order Intake Form",
        purpose: "Capture or receive prescription order linked to visit and patient.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "doctor_id", label: "Doctor ID (optional)", type: "text" },
          { key: "medication", label: "Medication", type: "text", required: true },
          { key: "dosage", label: "Dosage", type: "text", required: true },
          { key: "frequency", label: "Frequency", type: "text", required: true },
          { key: "duration", label: "Duration", type: "text", required: true },
          { key: "prescription_quantity", label: "Requested Quantity", type: "number" },
          { key: "insurance_eligible", label: "Insurance Eligible", type: "checkbox" },
          { key: "requires_prescription", label: "Prescription Required", type: "checkbox" },
          { key: "controlled_status", label: "Controlled Drug", type: "checkbox" },
          { key: "notes", label: "Clinical Notes", type: "textarea" }
        ]
      },
      {
        id: "pharmacy_prescription_review",
        title: "Prescription Review & Safety Check Form",
        purpose: "Review prescription before dispensing and capture safety flags.",
        fields: [
          ...patientSearchFields,
          { key: "prescription_id", label: "Prescription ID", type: "text", required: true },
          {
            key: "review_status",
            label: "Review Decision",
            type: "select",
            options: ["IN_REVIEW", "CANCELLED"],
            required: true
          },
          { key: "interaction_flag", label: "Interaction Risk Flag", type: "checkbox" },
          { key: "allergy_flag", label: "Allergy Risk Flag", type: "checkbox" },
          { key: "notes", label: "Review Notes", type: "textarea" }
        ]
      },
      {
        id: "pharmacy_dispense",
        title: "Dispensing & Billing Form",
        purpose: "Dispense medicine using FEFO batch logic, deduct stock, and sync billing.",
        fields: [
          ...patientSearchFields,
          { key: "prescription_id", label: "Prescription ID", type: "text", required: true },
          { key: "medicine_id", label: "Medicine Batch ID", type: "text" },
          { key: "medicine_name", label: "Medicine Name", type: "text" },
          { key: "quantity", label: "Dispense Quantity", type: "number", required: true },
          { key: "pharmacist_id", label: "Pharmacist ID (optional)", type: "text" },
          { key: "insurance_covered", label: "Insurance Covered", type: "checkbox" },
          { key: "controlled_status", label: "Controlled Drug Dispense", type: "checkbox" },
          { key: "mark_paid", label: "Mark Bill Paid", type: "checkbox" },
          {
            key: "payment_method",
            label: "Payment Method",
            type: "select",
            options: ["CASH", "MPESA", "CARD", "INSURANCE"]
          },
          { key: "notes", label: "Dispense Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 11,
    name: "Operation Theatre",
    premium: true,
    stages: stageSet([
      "Surgery Request",
      "Pre-Op Clearance",
      "Intra-Op",
      "Post-Op",
      "Complications",
      "Completion"
    ]),
    forms: [
      {
        id: "surgery_booking",
        title: "Surgery Booking Form",
        purpose: "Create OT booking with surgeon, room, anesthesia, and resource planning.",
        fields: [
          ...patientSearchFields,
          { key: "surgery_type", label: "Procedure Name", type: "text", required: true },
          { key: "procedure_type", label: "Procedure Type", type: "select", options: ["MINOR", "MAJOR", "DAY_CASE", "EMERGENCY"] },
          { key: "surgeon", label: "Lead Surgeon", type: "text", required: true },
          { key: "surgeon_id", label: "Surgeon ID (optional)", type: "text" },
          { key: "datetime", label: "Scheduled Date/Time", type: "datetime-local", required: true },
          { key: "estimated_duration_minutes", label: "Estimated Duration (minutes)", type: "number" },
          { key: "priority", label: "Priority", type: "select", options: ["ELECTIVE", "URGENT", "EMERGENCY"], required: true },
          { key: "ot_room", label: "OT Room", type: "text" },
          { key: "anesthesia_type", label: "Anesthesia Type", type: "select", options: ["GENERAL", "SPINAL", "LOCAL", "REGIONAL", "SEDATION"] },
          { key: "required_blood_units", label: "Required Blood Units", type: "number" },
          { key: "required_equipment", label: "Required Equipment", type: "textarea" },
          { key: "special_instructions", label: "Special Instructions", type: "textarea" },
          { key: "consent_uploaded", label: "Consent Uploaded", type: "checkbox" },
          { key: "team_members", label: "Team Members (free text)", type: "textarea" }
        ]
      },
      {
        id: "ot_team_assignment",
        title: "OT Team Assignment Form",
        purpose: "Assign surgeon/anesthetist/nurse/technician to the booked case.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "staff_id", label: "Staff ID", type: "text", required: true },
          { key: "team_role", label: "Team Role", type: "select", options: ["SURGEON", "ASSISTANT_SURGEON", "ANESTHETIST", "SCRUB_NURSE", "CIRCULATING_NURSE", "TECHNICIAN"], required: true }
        ]
      },
      {
        id: "ot_pre_op_assessment",
        title: "Pre-Operative Assessment Form",
        purpose: "Capture mandatory pre-op clinical and consent clearances.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "medical_history_reviewed", label: "Medical History Reviewed", type: "checkbox" },
          { key: "lab_reviewed", label: "Lab Results Reviewed", type: "checkbox" },
          { key: "imaging_reviewed", label: "Imaging Reviewed", type: "checkbox" },
          { key: "anesthesia_cleared", label: "Anesthesia Cleared", type: "checkbox" },
          { key: "consent_uploaded", label: "Consent Form Uploaded", type: "checkbox" },
          { key: "blood_available_confirmed", label: "Blood Availability Confirmed", type: "checkbox" },
          { key: "fasting_confirmed", label: "Fasting Confirmed", type: "checkbox" },
          { key: "allergies_documented", label: "Allergies Documented", type: "checkbox" },
          { key: "clearance_notes", label: "Clearance Notes", type: "textarea" },
          { key: "blocked_reason", label: "Block Reason (if not cleared)", type: "textarea" }
        ]
      },
      {
        id: "ot_safety_checklist",
        title: "WHO Surgical Safety Checklist Form",
        purpose: "Capture Sign In / Time Out / Sign Out compliance steps.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "checklist_phase", label: "Checklist Phase", type: "select", options: ["SIGN_IN", "TIME_OUT", "SIGN_OUT"], required: true },
          { key: "procedure_confirmed", label: "Procedure Confirmed", type: "checkbox" },
          { key: "team_confirmed", label: "Team Confirmed", type: "checkbox" },
          { key: "instrument_count_correct", label: "Instrument Count Correct", type: "checkbox" },
          { key: "sponge_count_correct", label: "Sponge Count Correct", type: "checkbox" },
          { key: "specimen_labeling_confirmed", label: "Specimen Labeling Confirmed", type: "checkbox" },
          { key: "checklist_notes", label: "Checklist Notes", type: "textarea" }
        ]
      },
      {
        id: "ot_intra_op_record",
        title: "Intraoperative Record Form",
        purpose: "Capture intraoperative timeline, steps, blood loss, fluids, and specimens.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "incision_time", label: "Incision Time", type: "datetime-local" },
          { key: "closure_time", label: "Closure Time", type: "datetime-local" },
          { key: "anesthesia_start", label: "Anesthesia Start", type: "datetime-local" },
          { key: "anesthesia_stop", label: "Anesthesia Stop", type: "datetime-local" },
          { key: "blood_loss_ml", label: "Estimated Blood Loss (mL)", type: "number" },
          { key: "fluids_given_ml", label: "Fluids Given (mL)", type: "number" },
          { key: "surgical_steps", label: "Surgical Steps", type: "textarea" },
          { key: "implants_used", label: "Implants Used", type: "textarea" },
          { key: "specimens_sent", label: "Specimens Sent", type: "textarea" },
          { key: "complications", label: "Complications", type: "textarea" },
          { key: "intra_op_notes", label: "Intra-op Notes", type: "textarea" }
        ]
      },
      {
        id: "ot_anesthesia_record",
        title: "Anesthesia Record Form",
        purpose: "Capture anesthesia medication, ventilation details, and recovery score.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "anesthesia_type", label: "Anesthesia Type", type: "select", options: ["GENERAL", "SPINAL", "LOCAL", "REGIONAL", "SEDATION"] },
          { key: "induction_agents", label: "Induction Agents", type: "textarea" },
          { key: "maintenance_agents", label: "Maintenance Agents", type: "textarea" },
          { key: "ventilation_parameters", label: "Ventilation Parameters", type: "textarea" },
          { key: "intubation_details", label: "Intubation Details", type: "textarea" },
          { key: "oxygen_levels", label: "Oxygen Levels", type: "textarea" },
          { key: "aldrete_score", label: "Aldrete Score", type: "number" },
          { key: "complications", label: "Anesthesia Complications", type: "textarea" },
          { key: "anesthesia_notes", label: "Anesthesia Notes", type: "textarea" }
        ]
      },
      {
        id: "ot_inventory_usage",
        title: "Surgical Inventory Usage Form",
        purpose: "Record implants, kits, lot numbers, and sterilization traceability.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "item_name", label: "Item/Implant Name", type: "text", required: true },
          { key: "lot_number", label: "Lot Number", type: "text" },
          { key: "expiry_date", label: "Expiry Date", type: "date" },
          { key: "quantity", label: "Quantity Used", type: "number", required: true },
          { key: "sterilization_status", label: "Sterilization Status", type: "select", options: ["STERILE", "RESTERILIZED", "UNKNOWN"] },
          { key: "implant_tracked", label: "Implant Tracked", type: "checkbox" },
          { key: "inventory_notes", label: "Usage Notes", type: "textarea" }
        ]
      },
      {
        id: "post_op_notes",
        title: "Post-Op Notes Form",
        purpose: "Capture recovery room status, post-op orders, and disposition.",
        fields: [
          ...patientSearchFields,
          { key: "surgery_id", label: "Booking/Surgery ID", type: "text", required: true },
          { key: "recovery_vitals", label: "Recovery Vitals Summary", type: "textarea" },
          { key: "pain_score", label: "Pain Score (0-10)", type: "number" },
          { key: "consciousness_level", label: "Consciousness Level", type: "text" },
          { key: "bleeding_status", label: "Bleeding Status", type: "text" },
          { key: "wound_status", label: "Wound Status", type: "text" },
          { key: "post_op_orders", label: "Post-op Orders", type: "textarea" },
          { key: "icu_transfer_required", label: "ICU Transfer Required", type: "checkbox" },
          { key: "disposition", label: "Disposition", type: "select", options: ["RECOVERY", "WARD", "ICU", "DISCHARGE", "MORTUARY"] },
          { key: "recovery_notes", label: "Recovery Notes", type: "textarea" }
        ]
      },
      {
        id: "ot_complication",
        title: "Surgical Complication Form",
        purpose: "Record complications for quality, medico-legal, and analytics workflows.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "complication_type", label: "Complication Type", type: "text", required: true },
          { key: "severity", label: "Severity", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
          { key: "description", label: "Description", type: "textarea", required: true },
          { key: "action_taken", label: "Action Taken", type: "textarea" },
          { key: "requires_icu", label: "Requires ICU", type: "checkbox" },
          { key: "mortality", label: "Mortality", type: "checkbox" },
          { key: "occurred_at", label: "Occurred At", type: "datetime-local" }
        ]
      },
      {
        id: "ot_outcome_note",
        title: "Surgery Outcome Note Form",
        purpose: "Finalize surgery narrative and close the case.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "surgeon_id", label: "Surgeon ID", type: "text" },
          { key: "surgery_notes", label: "Surgery Notes", type: "textarea", required: true },
          { key: "complications", label: "Complications Summary", type: "textarea" }
        ]
      },
      {
        id: "ot_status_transition",
        title: "OT Status Transition Form",
        purpose: "Move case through requested, pre-op, in-progress, post-op, completed, or cancelled.",
        fields: [
          ...patientSearchFields,
          { key: "booking_id", label: "Booking ID", type: "text", required: true },
          { key: "next_status", label: "Next Status", type: "select", options: ["REQUESTED", "PRE_OP_CLEARED", "SCHEDULED", "IN_PROGRESS", "POST_OP", "COMPLETED", "CANCELLED"], required: true },
          { key: "transition_notes", label: "Transition Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 12,
    name: "Blood Bank",
    premium: true,
    stages: stageSet([
      "Donor & Collection",
      "Component Processing",
      "Request & Crossmatch",
      "Issue & Transfusion",
      "Reactions & Wastage",
      "Completion"
    ]),
    forms: [
      {
        id: "donor_registration",
        title: "Donor Registration Form",
        purpose: "Register donor profile with eligibility and contact details.",
        fields: [
          { key: "first_name", label: "First Name", type: "text", required: true },
          { key: "last_name", label: "Last Name", type: "text", required: true },
          { key: "gender", label: "Gender", type: "select", options: genderOptions },
          { key: "blood_type", label: "Blood Type", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
          { key: "phone", label: "Phone", type: "tel" },
          { key: "email", label: "Email", type: "email" },
          { key: "national_id", label: "National ID", type: "text" },
          { key: "date_of_birth", label: "Date of Birth", type: "date" },
          { key: "donor_type", label: "Donor Type", type: "select", options: ["WALK_IN", "MOBILE_DRIVE", "REPLACEMENT"] },
          { key: "eligible", label: "Eligible", type: "checkbox" },
          { key: "deferral_reason", label: "Deferral Reason", type: "textarea" },
          { key: "hb_level", label: "Hemoglobin Level", type: "text" },
          { key: "next_eligible_date", label: "Next Eligible Date", type: "date" }
        ]
      },
      {
        id: "donation_collection",
        title: "Donation Collection Form",
        purpose: "Record donation event and create component units.",
        fields: [
          { key: "donor_id", label: "Donor ID", type: "text", required: true },
          { key: "units_collected", label: "Units Collected", type: "number", required: true },
          { key: "component_type", label: "Primary Component", type: "select", options: ["WHOLE_BLOOD", "RBC", "PLASMA", "PLATELETS", "CRYOPRECIPITATE"] },
          { key: "component_units", label: "Component Units", type: "number" },
          { key: "expiry_date", label: "Expiry Date", type: "date" },
          { key: "storage_location", label: "Storage Location", type: "text" },
          { key: "technician_id", label: "Technician ID", type: "text" },
          { key: "collection_location", label: "Collection Location", type: "text" },
          { key: "screening_summary", label: "Screening Summary", type: "textarea" }
        ]
      },
      {
        id: "blood_request",
        title: "Blood Request Form",
        purpose: "Create blood/component request from ER/OT/ICU/Maternity/Ward.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "blood_type", label: "Required Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
          { key: "component_type", label: "Component Type", type: "select", options: ["WHOLE_BLOOD", "RBC", "PLASMA", "PLATELETS", "CRYOPRECIPITATE"], required: true },
          { key: "units_requested", label: "Units Requested", type: "number", required: true },
          { key: "urgency", label: "Urgency", type: "select", options: ["ROUTINE", "URGENT", "STAT"], required: true },
          { key: "department", label: "Requesting Department", type: "select", options: ["EMERGENCY", "OT", "ICU", "MATERNITY", "WARD", "OPD"] },
          { key: "indication", label: "Clinical Indication", type: "textarea" }
        ]
      },
      {
        id: "blood_crossmatch",
        title: "Crossmatch & Compatibility Form",
        purpose: "Record compatibility checks and antibody screening before issue.",
        fields: [
          ...patientSearchFields,
          { key: "request_id", label: "Request ID", type: "text", required: true },
          { key: "patient_blood_group", label: "Patient Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
          { key: "donor_blood_group", label: "Donor Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
          { key: "antibody_screen", label: "Antibody Screen", type: "text" },
          { key: "reaction_risk", label: "Reaction Risk", type: "text" },
          { key: "notes", label: "Crossmatch Notes", type: "textarea" }
        ]
      },
      {
        id: "issue_blood",
        title: "Blood Issue Form",
        purpose: "Issue compatible units and record department destination.",
        fields: [
          ...patientSearchFields,
          { key: "request_id", label: "Request ID", type: "text" },
          { key: "blood_type", label: "Issued Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
          { key: "patient_blood_group", label: "Patient Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
          { key: "component_type", label: "Component Type", type: "select", options: ["WHOLE_BLOOD", "RBC", "PLASMA", "PLATELETS", "CRYOPRECIPITATE"] },
          { key: "units_issued", label: "Units Issued", type: "number", required: true },
          { key: "component_id", label: "Component ID (optional)", type: "text" },
          { key: "issued_to", label: "Issued To Department", type: "select", options: ["EMERGENCY", "OT", "ICU", "MATERNITY", "WARD", "OPD"] },
          { key: "urgency", label: "Urgency", type: "select", options: ["ROUTINE", "URGENT", "STAT"] }
        ]
      },
      {
        id: "transfusion_record",
        title: "Transfusion Record Form",
        purpose: "Capture transfusion administration and peri-transfusion observations.",
        fields: [
          ...patientSearchFields,
          { key: "issue_id", label: "Issue ID", type: "text" },
          { key: "request_id", label: "Request ID", type: "text" },
          { key: "component_id", label: "Component ID", type: "text" },
          { key: "blood_type", label: "Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
          { key: "component_type", label: "Component Type", type: "select", options: ["WHOLE_BLOOD", "RBC", "PLASMA", "PLATELETS", "CRYOPRECIPITATE"] },
          { key: "started_at", label: "Transfusion Start", type: "datetime-local", required: true },
          { key: "completed_at", label: "Transfusion End", type: "datetime-local" },
          { key: "administered_by", label: "Administered By", type: "text" },
          { key: "pre_vitals", label: "Pre-transfusion Vitals", type: "textarea" },
          { key: "intra_vitals", label: "During-transfusion Vitals", type: "textarea" },
          { key: "post_vitals", label: "Post-transfusion Vitals", type: "textarea" },
          { key: "reaction_observed", label: "Reaction Observed", type: "checkbox" },
          { key: "follow_up_notes", label: "Follow-up Notes", type: "textarea" }
        ]
      },
      {
        id: "transfusion_reaction",
        title: "Transfusion Reaction Form",
        purpose: "Document adverse transfusion reactions and clinical action taken.",
        fields: [
          ...patientSearchFields,
          { key: "transfusion_id", label: "Transfusion ID", type: "text", required: true },
          { key: "issue_id", label: "Issue ID", type: "text" },
          { key: "severity", label: "Severity", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], required: true },
          { key: "symptoms", label: "Symptoms", type: "textarea", required: true },
          { key: "action_taken", label: "Action Taken", type: "textarea" },
          { key: "outcome", label: "Outcome", type: "textarea" }
        ]
      },
      {
        id: "blood_expiry_discard",
        title: "Expiry/Discard Form",
        purpose: "Record expired or discarded units with reason and traceability.",
        fields: [
          { key: "component_id", label: "Component ID", type: "text", required: true },
          { key: "blood_type", label: "Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
          { key: "component_type", label: "Component Type", type: "select", options: ["WHOLE_BLOOD", "RBC", "PLASMA", "PLATELETS", "CRYOPRECIPITATE"], required: true },
          { key: "units", label: "Units", type: "number", required: true },
          { key: "reason", label: "Reason", type: "select", options: ["EXPIRED", "CONTAMINATED", "DAMAGED", "RECALL", "OTHER"], required: true },
          { key: "discarded_at", label: "Discarded At", type: "datetime-local" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 13,
    name: "Billing & Revenue",
    premium: false,
    stages: stageSet(["Initiation", "Charge Capture", "Invoice", "Payment", "Revenue Control", "Completion"]),
    forms: [
      {
        id: "billing_charge_capture",
        title: "Charge Capture Form",
        purpose: "Capture billable service events and append to running invoice.",
        fields: [
          ...patientSearchFields,
          { key: "invoice_id", label: "Invoice ID (optional)", type: "text" },
          { key: "visit_id", label: "Visit ID", type: "text" },
          {
            key: "charge_type",
            label: "Charge Type",
            type: "select",
            required: true,
            options: ["SERVICE", "CONSULTATION", "BED", "PROCEDURE", "LAB", "RADIOLOGY", "PHARMACY", "OT", "ICU", "AMBULANCE", "EQUIPMENT", "CONSUMABLE", "EMERGENCY"]
          },
          { key: "service_name", label: "Service Name", type: "text", required: true },
          { key: "description", label: "Description", type: "textarea" },
          { key: "quantity", label: "Quantity", type: "number", required: true },
          { key: "amount", label: "Gross Amount", type: "number", required: true },
          { key: "discount_amount", label: "Discount Amount", type: "number" },
          { key: "tax_rate", label: "Tax %", type: "number" },
          { key: "source_module", label: "Source Module", type: "text" }
        ]
      },
      {
        id: "billing_invoice_generation",
        title: "Invoice Generation Form",
        purpose: "Create invoice from captured charges and optional opening balance/deposit context.",
        fields: [
          ...patientSearchFields,
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "open_bill", label: "Reuse Open Invoice", type: "select", options: ["true", "false"] },
          { key: "amount", label: "Initial Amount", type: "number" },
          { key: "description", label: "Initial Line Description", type: "text" },
          { key: "services_auto_pull", label: "Services Auto-Pull Snapshot", type: "textarea" },
          { key: "manual_adjustments", label: "Manual Adjustments", type: "textarea" },
          { key: "insurance_deduction", label: "Insurance Deduction", type: "number" },
          { key: "cost_center", label: "Cost Center", type: "text" },
          { key: "invoice_notes", label: "Invoice Notes", type: "textarea" }
        ]
      },
      {
        id: "billing_payment_receipt",
        title: "Payment & Receipt Form",
        purpose: "Post partial/full/split payments and generate immutable receipts.",
        fields: [
          { key: "invoice_id", label: "Invoice ID", type: "text", required: true },
          { key: "payment_method", label: "Payment Method", type: "select", options: ["M-PESA", "CASH", "CARD", "BANK_TRANSFER", "INSURANCE", "CORPORATE", "ONLINE"], required: true },
          { key: "amount_paid", label: "Amount Paid", type: "number", required: true },
          { key: "transaction_id", label: "Transaction ID", type: "text" },
          { key: "reference_number", label: "Reference Number", type: "text" },
          { key: "cashier_note", label: "Cashier Note", type: "textarea" }
        ]
      },
      {
        id: "billing_discount_approval",
        title: "Discount Approval Form",
        purpose: "Request and apply controlled discounts with manager-level audit trail.",
        fields: [
          { key: "invoice_id", label: "Invoice ID", type: "text", required: true },
          { key: "discount_type", label: "Discount Type", type: "select", options: ["STAFF", "CORPORATE", "CHARITY", "CAMPAIGN", "PROMOTIONAL", "MANUAL"], required: true },
          { key: "discount_amount", label: "Discount Amount", type: "number", required: true },
          { key: "reason", label: "Reason", type: "textarea", required: true },
          { key: "approved", label: "Approved", type: "select", options: ["true", "false"] },
          { key: "requested_by", label: "Requested By", type: "text" },
          { key: "approved_by", label: "Approved By", type: "text" }
        ]
      },
      {
        id: "billing_refund_processing",
        title: "Refund Processing Form",
        purpose: "Process approved refunds via reversal transactions with immutable audit.",
        fields: [
          { key: "invoice_id", label: "Invoice ID", type: "text", required: true },
          { key: "refund_amount", label: "Refund Amount", type: "number", required: true },
          { key: "refund_method", label: "Refund Method", type: "select", options: ["CASH", "M-PESA", "CARD", "BANK_TRANSFER"], required: true },
          { key: "reason", label: "Refund Reason", type: "textarea", required: true },
          { key: "approved_by", label: "Approved By", type: "text", required: true }
        ]
      },
      {
        id: "billing_revenue_snapshot",
        title: "Revenue Snapshot Form",
        purpose: "Generate revenue cycle snapshots for dashboards, AR aging, and executive reporting.",
        fields: [
          { key: "from_date", label: "From Date", type: "date" },
          { key: "to_date", label: "To Date", type: "date" },
          { key: "group_by", label: "Group By", type: "select", options: ["day", "week", "month"] },
          { key: "include_ar", label: "Include AR Aging", type: "select", options: ["true", "false"] },
          { key: "report_note", label: "Report Note", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 14,
    name: "Insurance Claims",
    premium: true,
    stages: stageSet(["Profile", "Pre-Authorization", "Submission", "Adjudication", "Reconciliation", "Completion"]),
    forms: [
      {
        id: "insurance_profile",
        title: "Insurance Profile Form",
        purpose: "Capture or update patient insurance profile, coverage, and validity details.",
        fields: [
          ...patientSearchFields,
          { key: "provider", label: "Insurance Provider", type: "text", required: true },
          { key: "policy_number", label: "Policy Number", type: "text", required: true },
          { key: "coverage_type", label: "Coverage Type", type: "select", options: ["INPATIENT", "OUTPATIENT", "OT", "ICU", "PHARMACY", "LAB", "MATERNITY", "BLOOD_BANK", "COMPREHENSIVE"], required: true },
          { key: "expiry_date", label: "Expiry Date", type: "date" },
          { key: "copay_percent", label: "Co-pay %", type: "number" },
          { key: "employer", label: "Employer / Corporate Plan", type: "text" },
          { key: "is_active", label: "Active Policy", type: "checkbox" }
        ]
      },
      {
        id: "pre_authorization",
        title: "Pre-Authorization Form",
        purpose: "Submit and track insurer pre-authorization for high-cost procedures.",
        fields: [
          ...patientSearchFields,
          { key: "claim_id", label: "Claim ID (optional)", type: "text" },
          { key: "procedure_code", label: "Procedure Code", type: "text", required: true },
          { key: "procedure_name", label: "Procedure Name", type: "text", required: true },
          { key: "estimated_cost", label: "Estimated Cost", type: "number", required: true },
          { key: "urgency", label: "Urgency", type: "select", options: ["ROUTINE", "URGENT", "STAT"], required: true },
          { key: "status", label: "Pre-Authorization Status", type: "select", options: ["REQUESTED", "APPROVED", "REJECTED", "EXPIRED", "CANCELLED"], required: true },
          { key: "response_notes", label: "Response Notes", type: "textarea" }
        ]
      },
      {
        id: "claim_submission",
        title: "Claim Submission Form",
        purpose: "Create insurer claim, link bill/services, and submit for adjudication.",
        fields: [
          ...patientSearchFields,
          { key: "bill_id", label: "Bill ID", type: "text", required: true },
          { key: "provider", label: "Provider", type: "text", required: true },
          { key: "member_id", label: "Member / Policy Number", type: "text", required: true },
          { key: "claim_amount", label: "Claim Amount", type: "number" },
          { key: "service_category", label: "Service Category", type: "select", options: ["INPATIENT", "OUTPATIENT", "OT", "ICU", "PHARMACY", "LAB", "MATERNITY", "BLOOD_BANK", "OTHER"] },
          { key: "coverage_type", label: "Coverage Type", type: "text" },
          { key: "copay_percent", label: "Co-pay %", type: "number" },
          { key: "deductible_amount", label: "Deductible Amount", type: "number" },
          { key: "pre_authorization_required", label: "Pre-Authorization Required", type: "checkbox" },
          { key: "submission_channel", label: "Submission Channel", type: "select", options: ["MANUAL", "PORTAL", "API", "EMAIL"] },
          { key: "provider_reference", label: "Provider Reference", type: "text" },
          { key: "documents", label: "Upload Documents", type: "file" }
        ]
      },
      {
        id: "claim_status_update",
        title: "Claim Status Update Form",
        purpose: "Update insurer adjudication outcome, denial reasons, and approval values.",
        fields: [
          { key: "claim_id", label: "Claim ID", type: "text", required: true },
          { key: "status", label: "Status", type: "select", options: ["DRAFT", "SUBMITTED", "PENDING", "UNDER_REVIEW", "PENDING_PREAUTH", "APPROVED", "REJECTED", "PARTIAL_PAYMENT", "PAID", "CLOSED"], required: true },
          { key: "approved_amount", label: "Approved Amount", type: "number" },
          { key: "denied_amount", label: "Denied Amount", type: "number" },
          { key: "denial_code", label: "Denial Code", type: "text" },
          { key: "provider_reference", label: "Provider Reference", type: "text" },
          { key: "reason", label: "Reason / Notes", type: "textarea" }
        ]
      },
      {
        id: "claim_payment_reconciliation",
        title: "Claim Payment Reconciliation Form",
        purpose: "Record insurer payment and reconcile approved vs received amounts.",
        fields: [
          { key: "claim_id", label: "Claim ID", type: "text", required: true },
          { key: "approved_amount", label: "Approved Amount", type: "number" },
          { key: "amount_paid", label: "Amount Paid", type: "number", required: true },
          { key: "payment_method", label: "Payment Method", type: "select", options: ["TRANSFER", "CHEQUE", "MPESA", "CARD", "CASH"], required: true },
          { key: "transaction_id", label: "Transaction ID", type: "text" },
          { key: "reference_number", label: "Reference Number", type: "text" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 15,
    name: "Inventory / Purchase",
    premium: true,
    stages: stageSet(["Initiation", "Stock", "PO", "Goods Receipt", "Completion"]),
    forms: [
      {
        id: "stock_item_registration",
        title: "Stock Item Registration Form",
        purpose: "Create stock item profile with supplier and stock control details.",
        fields: [
          { key: "item_name", label: "Item Name", type: "text", required: true },
          { key: "category", label: "Category", type: "select", options: ["Consumables", "Drug", "Equipment", "Linen", "Food", "Stationery"], required: true },
          { key: "unit", label: "Unit", type: "text", required: true },
          { key: "stock_quantity", label: "Stock Quantity", type: "number", required: true },
          { key: "reorder_level", label: "Reorder Level", type: "number" },
          { key: "unit_cost_kes", label: "Unit Cost (KES)", type: "number" },
          { key: "selling_price_kes", label: "Selling Price (KES)", type: "number" },
          { key: "storage_location", label: "Storage Location", type: "text" },
          { key: "vendor_supplier", label: "Vendor / Supplier", type: "text", required: true, note: "Record the vendor or supplier who supplied this item to the hospital" },
          { key: "supplier_delivery_reference", label: "Supplier Delivery Reference", type: "text", note: "Invoice, delivery note, or purchase order reference from the supplier" },
          { key: "expiry_date", label: "Expiry Date", type: "date" },
          { key: "is_controlled", label: "Is Controlled", type: "checkbox", note: "Tick for narcotics and restricted items" }
        ]
      },
      {
        id: "vendor_supplier_registration",
        title: "Vendor / Supplier Registration Form",
        purpose: "Create and maintain supplier records used by inventory, procurement, and stock receiving.",
        fields: [
          { key: "supplier_name", label: "Vendor / Supplier Name", type: "text", required: true },
          { key: "supplier_type", label: "Supplier Type", type: "select", options: ["Drug supplier", "Consumables supplier", "Equipment vendor", "Food supplier", "Linen supplier", "Stationery supplier", "General vendor"], required: true },
          { key: "contact_person", label: "Contact Person", type: "text", required: true },
          { key: "phone_number", label: "Phone Number", type: "tel", required: true },
          { key: "email", label: "Email", type: "email" },
          { key: "physical_address", label: "Physical Address", type: "text" },
          { key: "kra_pin", label: "KRA PIN", type: "text" },
          { key: "payment_terms", label: "Payment Terms", type: "select", options: ["Cash on delivery", "7 days", "14 days", "30 days", "60 days", "Contract terms"] },
          { key: "status", label: "Status", type: "select", options: ["Active", "Pending approval", "Suspended", "Blacklisted"], required: true },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "purchase_requisition",
        title: "Purchase Requisition Form",
        purpose: "Capture department stock requests before purchase order creation.",
        fields: [
          { key: "department", label: "Department", type: "select", required: true },
          { key: "urgency", label: "Urgency", type: "select", options: ["Routine", "Urgent", "Critical"], required: true },
          { key: "required_by_date", label: "Required By Date", type: "date" },
          { key: "items_requested", label: "Items Requested", type: "textarea", required: true },
          { key: "justification", label: "Justification", type: "textarea", required: true }
        ]
      },
      {
        id: "purchase_order",
        title: "Purchase Order Form",
        purpose: "Generate supplier purchase order.",
        fields: [
          { key: "supplier", label: "Supplier", type: "select", required: true },
          { key: "items", label: "Items", type: "textarea", required: true },
          { key: "expected_delivery_date", label: "Expected Delivery Date", type: "date", required: true },
          { key: "delivery_instructions", label: "Delivery Instructions", type: "text" },
          { key: "total_value_kes", label: "Total Value (KES)", type: "number", required: true }
        ]
      },
      {
        id: "goods_received_note",
        title: "Goods Received Note (GRN)",
        purpose: "Receive and quality-check delivered stock against a purchase order.",
        fields: [
          { key: "purchase_order", label: "Purchase Order", type: "select", required: true },
          { key: "supplier", label: "Supplier", type: "select", options: ["KEMSA", "MedSource Kenya", "Surgipharm", "Laborex Kenya", "Mission for Essential Drugs and Supplies", "Other"], required: true, note: "Select the supplier/vendor delivering the received products" },
          { key: "supplier_delivery_note_number", label: "Supplier Delivery Note Number", type: "text" },
          { key: "delivery_date", label: "Delivery Date", type: "date", required: true },
          { key: "items_received", label: "Items Received", type: "textarea", required: true },
          { key: "items_rejected", label: "Items Rejected", type: "textarea" },
          { key: "received_by", label: "Received By", type: "text", required: true }
        ]
      },
      {
        id: "stock_count",
        title: "Stock Count Form",
        purpose: "Capture stock count and variance details.",
        fields: [
          { key: "count_type", label: "Count Type", type: "select", options: ["Full", "Cycle count", "Spot check"], required: true },
          { key: "location", label: "Location", type: "select", required: true },
          { key: "item", label: "Item", type: "select", required: true },
          { key: "batch_number", label: "Batch Number", type: "text" },
          { key: "system_quantity", label: "System Quantity", type: "number", required: true },
          { key: "physical_quantity", label: "Physical Quantity", type: "number", required: true },
          { key: "variance_reason", label: "Variance Reason", type: "text" }
        ]
      }
    ]
  },
  {
    id: 16,
    name: "Human Resources",
    premium: true,
    stages: stageSet(["Initiation", "Staff Setup", "Leave", "Payroll", "Completion"]),
    forms: [
      {
        id: "staff_registration",
        title: "Employee Registration Form",
        purpose: "Create staff/employee profile.",
        fields: [
          { key: "full_name", label: "Full Name", type: "text", required: true },
          { key: "email", label: "Email", type: "email", required: true },
          { key: "phone", label: "Phone", type: "tel", required: true },
          { key: "department", label: "Department", type: "text" },
          { key: "position", label: "Position", type: "text" },
          { key: "contract_type", label: "Contract Type", type: "text" },
          { key: "salary", label: "Salary", type: "number" },
          { key: "shift_preferences", label: "Shift Preferences", type: "textarea" }
        ]
      },
      {
        id: "leave_request",
        title: "Leave Application Form",
        purpose: "Submit and track leave.",
        fields: [
          { key: "staff", label: "Staff", type: "text", required: true },
          { key: "leave_type", label: "Leave Type", type: "select", options: ["Annual", "Sick", "Maternity", "Paternity", "Compassionate", "Study", "Unpaid"], required: true },
          { key: "from_date", label: "From Date", type: "date", required: true },
          { key: "to_date", label: "To Date", type: "date", required: true },
          { key: "reason", label: "Reason", type: "textarea" }
        ]
      },
      {
        id: "payroll_processing",
        title: "Payroll Processing Form",
        purpose: "Process payroll with adjustments.",
        fields: [
          { key: "month_year", label: "Month/Year", type: "text", required: true },
          { key: "salary_calc", label: "Auto Salary Calculation", type: "textarea" },
          { key: "manual_adjustments", label: "Manual Adjustments", type: "textarea" }
        ]
      },
      {
        id: "performance_review",
        title: "Performance Review Form",
        purpose: "Capture employee KPI review and development planning.",
        fields: [
          { key: "employee", label: "Employee", type: "select", required: true },
          { key: "review_period", label: "Review Period", type: "select", options: ["H1", "H2", "Annual"], required: true },
          { key: "kpi_scores", label: "KPI Scores", type: "textarea", required: true },
          { key: "overall_rating", label: "Overall Rating", type: "select", options: ["Outstanding", "Exceeds expectations", "Meets", "Below", "Unsatisfactory"], required: true },
          { key: "strengths", label: "Strengths", type: "textarea", required: true },
          { key: "areas_for_improvement", label: "Areas for Improvement", type: "textarea", required: true },
          { key: "development_plan", label: "Development Plan", type: "textarea", required: true },
          { key: "employee_comments", label: "Employee Comments", type: "textarea" }
        ]
      },
      {
        id: "disciplinary",
        title: "Disciplinary Form",
        purpose: "Capture disciplinary incident, hearing, outcome, and sanction.",
        fields: [
          { key: "employee", label: "Employee", type: "select", required: true },
          { key: "incident_date", label: "Incident Date", type: "date", required: true },
          { key: "category", label: "Category", type: "select", options: ["Misconduct", "Gross misconduct", "Absenteeism", "Negligence", "Substance abuse"], required: true },
          { key: "description", label: "Description", type: "textarea", required: true },
          { key: "witnesses", label: "Witnesses", type: "text" },
          { key: "hearing_date", label: "Hearing Date", type: "date" },
          { key: "hearing_outcome", label: "Hearing Outcome", type: "textarea" },
          { key: "sanction", label: "Sanction", type: "select", options: ["Verbal warning", "Written warning", "Final warning", "Suspension", "Dismissal"] }
        ]
      }
    ]
  },
  {
    id: 17,
    name: "Doctor Management",
    premium: true,
    stages: stageSet(["Initiation", "Profile", "Schedule", "Credential Review", "Completion"]),
    forms: [
      {
        id: "doctor_profile",
        title: "Doctor Profile Form",
        purpose: "Capture doctor profile details.",
        fields: [
          { key: "staff_member", label: "Staff member", type: "text", required: true, note: "Linked from HR staff record" },
          { key: "specialisation", label: "Specialisation", type: "text", required: true, note: "Primary and secondary specialties" },
          { key: "kmpdb_licence_number", label: "KMPDB licence number", type: "text", required: true, note: "Kenya Medical Practitioners Board registration" },
          { key: "licence_expiry_date", label: "Licence expiry date", type: "date", required: true, note: "Sends alert 90 and 30 days before expiry" },
          { key: "sub_specialties", label: "Sub-specialties", type: "text", note: "Additional sub-specialty qualifications" },
          { key: "consultation_types", label: "Consultation types", type: "text", required: true, note: "OPD | Inpatient | Emergency | Telemedicine | Procedure" },
          {
            key: "department_assignment",
            label: "Department assignment",
            type: "select",
            required: true,
            note: "Primary department",
            options: ["Internal Medicine", "Radiology", "Surgery", "Paediatrics", "Emergency", "Obstetrics", "Anaesthesia"]
          },
          { key: "on_call_eligible", label: "On-call eligible", type: "checkbox", required: true, note: "Tick if doctor does on-call duties" }
        ]
      },
      {
        id: "on_call_schedule",
        title: "On-Call Schedule Form",
        purpose: "Capture on-call schedule details.",
        fields: [
          { key: "doctor", label: "Doctor", type: "select", required: true, note: "Doctor being scheduled", options: ["Dr. Kamau", "Dr. Wanjiku", "Dr. Mutua", "Dr. Achieng"] },
          {
            key: "department",
            label: "Department",
            type: "select",
            required: true,
            note: "Specialty on-call",
            options: ["Internal Medicine", "Radiology", "Surgery", "Paediatrics", "Emergency", "Obstetrics", "Anaesthesia"]
          },
          { key: "call_date", label: "Call date", type: "date", required: true, note: "Date of on-call duty" },
          { key: "call_type", label: "Call type", type: "select", required: true, note: "Primary | Backup | Consultant", options: ["Primary", "Backup", "Consultant"] },
          { key: "start_time", label: "Start time", type: "time", required: true, note: "On-call start time" },
          { key: "end_time", label: "End time", type: "time", required: true, note: "On-call end time" },
          { key: "contact_phone", label: "Contact phone", type: "tel", required: true, note: "Phone number to call during this period" }
        ]
      }
    ]
  },
  {
    id: 18,
    name: "Facility Management",
    premium: true,
    stages: stageSet(["Initiation", "Asset", "Maintenance", "Service Record", "Completion"]),
    forms: [
      {
        id: "asset_registration",
        title: "Asset Registration Form",
        purpose: "Capture asset registration details.",
        fields: [
          { key: "asset_name", label: "Asset name", type: "text", required: true, note: "Equipment or furniture name" },
          {
            key: "asset_category",
            label: "Asset category",
            type: "select",
            required: true,
            note: "Biomedical | Furniture | IT | Vehicle | Linen | Other",
            options: ["Biomedical", "Furniture", "IT", "Vehicle", "Linen", "Other"]
          },
          { key: "manufacturer", label: "Manufacturer", type: "text", note: "Manufacturer name" },
          { key: "model", label: "Model", type: "text", note: "Model number or name" },
          { key: "serial_number", label: "Serial number", type: "text", note: "Manufacturer serial number" },
          { key: "year_purchased", label: "Year purchased", type: "number", required: true, note: "Year of purchase" },
          { key: "purchase_cost_kes", label: "Purchase cost (KES)", type: "number", required: true, note: "Purchase price" },
          {
            key: "department_location",
            label: "Department location",
            type: "select",
            required: true,
            note: "Department where asset is located",
            options: ["ICU", "Theatre", "Radiology", "Laboratory", "Ward", "Pharmacy", "Administration", "Maintenance"]
          },
          { key: "room", label: "Room", type: "text", note: "Specific room or bay" },
          { key: "warranty_expiry", label: "Warranty expiry", type: "date", note: "Warranty expiry date" },
          { key: "service_interval_months", label: "Service interval (months)", type: "number", required: true, note: "Frequency of preventive maintenance" }
        ]
      },
      {
        id: "maintenance_request",
        title: "Maintenance Request Form",
        purpose: "Capture maintenance request details.",
        fields: [
          { key: "asset", label: "Asset", type: "select", note: "Asset needing maintenance - or describe if not in system", options: ["Ventilator VX-3", "Generator G-12", "X-Ray Gen 3", "Ward B Lifter"] },
          { key: "issue_description", label: "Issue description", type: "textarea", required: true, note: "Detailed description of the problem" },
          { key: "priority", label: "Priority", type: "select", options: ["Low", "Medium", "High", "Critical"], required: true, note: "Low | Medium | High | Critical" },
          { key: "requested_by", label: "Requested by", type: "text", required: true, note: "Auto-filled - logged in staff member" },
          { key: "department", label: "Department", type: "text", required: true, note: "Auto-filled from user profile" }
        ]
      },
      {
        id: "maintenance_record",
        title: "Maintenance Record Form",
        purpose: "Capture maintenance record details.",
        fields: [
          { key: "asset", label: "Asset", type: "text", required: true, note: "Asset serviced" },
          {
            key: "maintenance_type",
            label: "Maintenance type",
            type: "select",
            required: true,
            note: "Preventive | Corrective | Calibration | Inspection",
            options: ["Preventive", "Corrective", "Calibration", "Inspection"]
          },
          { key: "work_performed", label: "Work performed", type: "textarea", required: true, note: "Detailed description of work done" },
          { key: "parts_replaced", label: "Parts replaced", type: "text", note: "Parts or consumables replaced with cost" },
          { key: "service_provider", label: "Service provider", type: "text", required: true, note: "Internal team or external company" },
          { key: "downtime_hours", label: "Downtime (hours)", type: "number", note: "How long asset was out of service" },
          { key: "cost_kes", label: "Cost (KES)", type: "number", note: "Total maintenance cost" },
          { key: "next_service_date", label: "Next service date", type: "date", required: true, note: "Next scheduled maintenance" }
        ]
      }
    ]
  },
  {
    id: 19,
    name: "Reporting & Analytics",
    premium: true,
    stages: stageSet(["Initiation", "Filter", "Generate", "Dashboard", "Completion"]),
    forms: [
      {
        id: "report_generation",
        title: "Report Generation Form",
        purpose: "Generate operational reports.",
        fields: [
          { key: "report_type", label: "Report Type", type: "select", options: ["Revenue", "Occupancy", "Patient Demographics"], required: true },
          { key: "date_from", label: "Date From", type: "date", required: true },
          { key: "date_to", label: "Date To", type: "date", required: true },
          { key: "filters", label: "Filters", type: "textarea" },
          { key: "export_format", label: "Export Format", type: "select", options: ["PDF", "CSV"] }
        ]
      },
      {
        id: "custom_dashboard_builder",
        title: "Custom Dashboard Builder Form",
        purpose: "Configure KPI widgets and save layouts.",
        fields: [
          { key: "widgets", label: "Widgets", type: "textarea", required: true },
          { key: "layout_name", label: "Layout Name", type: "text", required: true }
        ]
      }
    ]
  },
  {
    id: 20,
    name: "User Management & Security",
    premium: true,
    stages: stageSet(["Initiation", "User Setup", "Permissions", "Audit", "Completion"]),
    forms: [
      {
        id: "user_creation",
        title: "User Creation Form",
        purpose: "Create users and assign tenant permissions.",
        fields: [
          { key: "role", label: "Role", type: "text", required: true },
          { key: "email", label: "Email", type: "email", required: true },
          { key: "phone", label: "Phone", type: "tel", required: true },
          { key: "tenant_assignment", label: "Tenant Assignment", type: "text" },
          { key: "permission_matrix", label: "Permissions", type: "textarea" }
        ]
      },
      {
        id: "audit_log_viewer",
        title: "Audit Log Viewer Form",
        purpose: "Filter and inspect audit events.",
        fields: [
          { key: "date_from", label: "Date From", type: "date" },
          { key: "date_to", label: "Date To", type: "date" },
          { key: "user_filter", label: "User Filter", type: "text" },
          { key: "action_type_filter", label: "Action Type Filter", type: "text" }
        ]
      }
    ]
  },
  {
    id: 21,
    name: "Telemedicine",
    premium: true,
    stages: stageSet([
      "Initiation",
      "Scheduling",
      "Consultation",
      "Clinical Documentation",
      "Billing & Completion"
    ]),
    forms: [
      {
        id: "telemedicine_schedule",
        title: "Virtual Session Scheduling Form",
        purpose: "Book secure telemedicine consultations and capture consent + payment context.",
        fields: [
          ...patientSearchFields,
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "session_type", label: "Session Type", type: "select", required: true, options: ["VIDEO", "AUDIO", "CHAT"] },
          { key: "appointment_mode", label: "Appointment Mode", type: "select", options: ["VIRTUAL", "FOLLOW_UP", "SPECIALIST_REFERRAL"] },
          { key: "scheduled_at", label: "Scheduled Date/Time", type: "datetime-local", required: true },
          { key: "meeting_link", label: "Secure Meeting Link", type: "text" },
          { key: "timezone", label: "Timezone", type: "text", note: "e.g. Africa/Nairobi" },
          { key: "reminder_channel", label: "Reminder Channel", type: "select", options: ["NONE", "SMS", "EMAIL", "BOTH"] },
          { key: "consultation_fee", label: "Consultation Fee", type: "number" },
          { key: "payment_method", label: "Payment Method", type: "select", options: ["NONE", "CASH", "CARD", "MPESA", "INSURANCE"] },
          { key: "consent_captured", label: "Telemedicine Consent Captured", type: "select", options: ["true", "false"], required: true },
          { key: "consent_recording", label: "Recording Consent Captured", type: "select", options: ["true", "false"] },
          { key: "session_notes", label: "Scheduling Notes", type: "textarea" }
        ]
      },
      {
        id: "telemedicine_status_update",
        title: "Session Status & Live Tracking Form",
        purpose: "Move session through workflow states and optionally capture consultation notes.",
        fields: [
          { key: "session_id", label: "Session ID", type: "text", required: true },
          { key: "session_status", label: "Session Status", type: "select", required: true, options: ["BOOKED", "CONFIRMED", "IN_PROGRESS", "MISSED", "CANCELLED", "COMPLETED"] },
          { key: "chief_complaint", label: "Chief Complaint", type: "textarea" },
          { key: "clinical_notes", label: "Clinical Notes", type: "textarea" },
          { key: "session_notes", label: "Operational Notes", type: "textarea" }
        ]
      },
      {
        id: "telemedicine_recording",
        title: "Session Recording Form",
        purpose: "Attach secure recording metadata and maintain legal consent evidence.",
        fields: [
          { key: "session_id", label: "Session ID", type: "text", required: true },
          { key: "recording_url", label: "Recording URL", type: "text", required: true },
          { key: "recording_duration", label: "Duration (seconds)", type: "number" },
          { key: "consent_recording", label: "Recording Consent Confirmed", type: "select", options: ["true", "false"] },
          { key: "encryption_key_ref", label: "Encryption Key Reference", type: "text" }
        ]
      },
      {
        id: "telemedicine_complete",
        title: "Clinical Completion & Billing Form",
        purpose: "Finalize tele-visit, push EMR summary, optional Rx/lab order, and billing amount.",
        fields: [
          { key: "session_id", label: "Session ID", type: "text", required: true },
          { key: "chief_complaint", label: "Chief Complaint", type: "textarea" },
          { key: "clinical_notes", label: "Clinical Notes", type: "textarea" },
          { key: "session_summary", label: "Session Summary", type: "textarea", required: true },
          { key: "medication", label: "Medication (optional)", type: "text" },
          { key: "dosage", label: "Dosage (optional)", type: "text" },
          { key: "frequency", label: "Frequency (optional)", type: "text" },
          { key: "duration", label: "Duration (optional)", type: "text" },
          { key: "prescription_notes", label: "Prescription Notes", type: "textarea" },
          { key: "lab_test_name", label: "Lab Test Name (optional)", type: "text" },
          { key: "home_sample_collection", label: "Home Sample Collection", type: "select", options: ["true", "false"] },
          { key: "specialist_referral", label: "Specialist Referral Note", type: "textarea" },
          { key: "issue_sick_note", label: "Issue Sick Note", type: "select", options: ["true", "false"] },
          { key: "consultation_fee", label: "Bill Amount", type: "number" },
          { key: "mark_paid", label: "Mark Billing Paid", type: "select", options: ["true", "false"] }
        ]
      },
      {
        id: "telemedicine_consent",
        title: "Telemedicine Consent Form",
        purpose: "Capture legal consent before session recording and clinical exchange.",
        fields: [
          { key: "session_id", label: "Session ID", type: "text", required: true },
          { key: "consent_captured", label: "Consultation Consent", type: "select", required: true, options: ["true", "false"] },
          { key: "consent_recording", label: "Recording Consent", type: "select", options: ["true", "false"] },
          { key: "consent_version", label: "Consent Version", type: "text" },
          { key: "consent_notes", label: "Consent Notes", type: "textarea" }
        ]
      },
      {
        id: "telemedicine_chat",
        title: "Session Secure Chat Form",
        purpose: "Log secure teleconsultation chat communication and media exchange references.",
        fields: [
          { key: "session_id", label: "Session ID", type: "text", required: true },
          { key: "sender_role", label: "Sender Role", type: "select", options: ["DOCTOR", "NURSE", "PATIENT", "SUPPORT", "STAFF"] },
          { key: "sender_name", label: "Sender Name", type: "text" },
          { key: "chat_message", label: "Message", type: "textarea", required: true },
          { key: "attachment_url", label: "Attachment URL", type: "text" },
          { key: "is_internal", label: "Internal Staff Note", type: "select", options: ["true", "false"] }
        ]
      },
      {
        id: "telemedicine_connection_log",
        title: "Connection Quality Log Form",
        purpose: "Capture tele-session connectivity quality and device diagnostics for SLA tracking.",
        fields: [
          { key: "session_id", label: "Session ID", type: "text", required: true },
          { key: "connection_state", label: "Connection State", type: "select", options: ["CONNECTED", "UNSTABLE", "DISCONNECTED", "DROPPED", "FAILED"] },
          { key: "network_quality", label: "Network Quality", type: "select", options: ["EXCELLENT", "GOOD", "FAIR", "POOR", "CRITICAL"] },
          { key: "latency_ms", label: "Latency (ms)", type: "number" },
          { key: "packet_loss_percent", label: "Packet Loss %", type: "number" },
          { key: "device_info", label: "Device Info JSON", type: "textarea" },
          { key: "connection_notes", label: "Connection Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 22,
    name: "Blockchain Integration",
    premium: true,
    stages: stageSet([
      "Hash Engine",
      "Submit Proof",
      "Verify Integrity",
      "Audit & Compliance",
      "Completion"
    ]),
    forms: [
      {
        id: "blockchain_hash_engine",
        title: "Hash Engine Form",
        purpose: "Generate SHA-256 hash for healthcare records without storing PHI on chain.",
        fields: [
          { key: "entity_type", label: "Entity Type", type: "select", options: ["MEDICAL_RECORD", "PRESCRIPTION", "LAB_RESULT", "BILL", "INSURANCE_CLAIM", "CONTROLLED_DRUG", "CONSENT"], required: true },
          { key: "entity_id", label: "Entity ID", type: "text", required: true },
          { key: "payload_json", label: "Payload JSON (for hash)", type: "textarea" },
          { key: "hash_input", label: "Raw Hash Input (optional)", type: "textarea" },
          { key: "algorithm", label: "Algorithm", type: "select", options: ["SHA-256"], required: true }
        ]
      },
      {
        id: "blockchain_submit_proof",
        title: "Blockchain Proof Submission Form",
        purpose: "Submit record hash + metadata to immutable blockchain ledger transaction log.",
        fields: [
          { key: "module_type", label: "Module Type", type: "select", options: ["EHR", "PHARMACY", "LAB", "BILLING", "INSURANCE", "MORTUARY", "AMBULANCE", "GENERAL"], required: true },
          { key: "entity_type", label: "Entity Type", type: "select", options: ["MEDICAL_RECORD", "PRESCRIPTION", "LAB_RESULT", "BILL", "INSURANCE_CLAIM", "CONTROLLED_DRUG", "CONSENT"], required: true },
          { key: "entity_id", label: "Entity ID", type: "text", required: true },
          { key: "payload_json", label: "Payload JSON", type: "textarea" },
          { key: "entity_hash", label: "Entity Hash (optional if payload provided)", type: "text" },
          { key: "digital_signature", label: "Digital Signature", type: "text" },
          { key: "network", label: "Network", type: "select", options: ["PRIVATE_MOCK", "HYPERLEDGER", "QUORUM"] },
          { key: "status", label: "Status", type: "select", options: ["CONFIRMED", "PENDING", "FAILED"] },
          { key: "source_module", label: "Source Module", type: "text" },
          { key: "notes", label: "Compliance Notes", type: "textarea" }
        ]
      },
      {
        id: "blockchain_verify_integrity",
        title: "Integrity Verification Form",
        purpose: "Verify stored blockchain proof by entity or hash and detect tampering.",
        fields: [
          { key: "entity_type", label: "Entity Type", type: "select", options: ["MEDICAL_RECORD", "PRESCRIPTION", "LAB_RESULT", "BILL", "INSURANCE_CLAIM", "CONTROLLED_DRUG", "CONSENT"] },
          { key: "entity_id", label: "Entity ID", type: "text" },
          { key: "payload_json", label: "Payload JSON to Verify", type: "textarea" },
          { key: "entity_hash", label: "Hash to Verify (optional)", type: "text" },
          { key: "notes", label: "Verification Notes", type: "textarea" }
        ]
      }
    ]
  },
  { id: 23, name: "AI Analytics", premium: true, stages: stageSet(["Initiation", "Dataset", "Prediction", "Completion"]), forms: [{ id: "insight_generation", title: "Insight Generation Form", purpose: "Run AI predictions.", fields: [...patientSearchFields, { key: "dataset", label: "Dataset", type: "text", required: true }, { key: "prediction_type", label: "Prediction Type", type: "text" }] }] },
  {
    id: 24,
    name: "Patient Portal",
    premium: true,
    stages: stageSet(["Initiation", "Authenticate", "Engage", "Completion"]),
    forms: [
      {
        id: "portal_account_setup",
        title: "Portal Account Setup Form",
        purpose: "Create or update secure patient portal account credentials and access controls.",
        fields: [
          ...patientSearchFields,
          { key: "email", label: "Portal Email", type: "text", required: true },
          { key: "password", label: "Temporary Password", type: "text" },
          {
            key: "status",
            label: "Account Status",
            type: "select",
            options: ["ACTIVE", "SUSPENDED", "LOCKED", "INACTIVE"]
          },
          {
            key: "two_factor_enabled",
            label: "2FA Enabled",
            type: "select",
            options: ["false", "true"]
          }
        ]
      },
      {
        id: "portal_access_log",
        title: "Portal Access Log Form",
        purpose: "Record patient portal login/session access for audit and security analytics.",
        fields: [
          ...patientSearchFields,
          { key: "ip_address", label: "IP Address", type: "text" },
          { key: "device", label: "Device", type: "text" },
          { key: "user_agent", label: "User Agent", type: "text" }
        ]
      },
      {
        id: "portal_appointment_booking",
        title: "Portal Appointment Booking Form",
        purpose: "Book, reschedule, or create portal-originated appointments linked to clinical workflow.",
        fields: [
          ...patientSearchFields,
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "date_time", label: "Appointment Date/Time", type: "datetime-local", required: true },
          {
            key: "status",
            label: "Appointment Status",
            type: "select",
            options: ["SCHEDULED", "CONFIRMED", "PENDING", "CANCELLED"]
          },
          { key: "notes", label: "Booking Notes", type: "textarea" }
        ]
      },
      {
        id: "portal_telemedicine_request",
        title: "Portal Telemedicine Request Form",
        purpose: "Create remote consultation requests from patient portal and link them to appointment flow.",
        fields: [
          ...patientSearchFields,
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "date_time", label: "Preferred Date/Time", type: "datetime-local", required: true },
          {
            key: "preferred_mode",
            label: "Preferred Mode",
            type: "select",
            options: ["VIDEO", "AUDIO", "CHAT"]
          },
          { key: "reason", label: "Reason", type: "textarea" }
        ]
      },
      {
        id: "portal_notification",
        title: "Portal Notification Form",
        purpose: "Send patient notifications for appointments, lab results, billing, and care reminders.",
        fields: [
          ...patientSearchFields,
          { key: "title", label: "Notification Title", type: "text", required: true },
          { key: "message", label: "Message", type: "textarea", required: true },
          {
            key: "category",
            label: "Category",
            type: "select",
            options: ["GENERAL", "APPOINTMENT", "LAB", "RADIOLOGY", "BILLING", "PHARMACY", "INSURANCE", "TELEMEDICINE"]
          },
          {
            key: "channel",
            label: "Channel",
            type: "select",
            options: ["IN_APP", "SMS", "EMAIL", "PUSH"]
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["UNREAD", "READ"]
          }
        ]
      },
      {
        id: "portal_message",
        title: "Portal Secure Message Form",
        purpose: "Log secure patient-hospital messages with direction and thread traceability.",
        fields: [
          ...patientSearchFields,
          { key: "thread_id", label: "Thread ID", type: "text" },
          { key: "subject", label: "Subject", type: "text" },
          {
            key: "direction",
            label: "Direction",
            type: "select",
            options: ["PATIENT_TO_HOSPITAL", "HOSPITAL_TO_PATIENT"]
          },
          { key: "message", label: "Message", type: "textarea", required: true },
          {
            key: "status",
            label: "Message Status",
            type: "select",
            options: ["SENT", "DELIVERED", "READ"]
          }
        ]
      },
      {
        id: "portal_consent",
        title: "Portal Consent Form",
        purpose: "Capture data sharing and treatment related patient consents with legal traceability.",
        fields: [
          ...patientSearchFields,
          {
            key: "consent_type",
            label: "Consent Type",
            type: "select",
            required: true,
            options: ["DATA_SHARING", "INSURANCE_SHARING", "RECORD_SHARING", "TELEMEDICINE", "MARKETING"]
          },
          {
            key: "accepted",
            label: "Accepted",
            type: "select",
            required: true,
            options: ["true", "false"]
          },
          { key: "version", label: "Consent Version", type: "text" },
          { key: "expires_at", label: "Expires At", type: "date" },
          { key: "notes", label: "Consent Notes", type: "textarea" }
        ]
      }
    ]
  },
  {
    id: 25,
    name: "Emergency",
    premium: true,
    stages: [
      {
        id: "stage_1",
        label: "Rapid Registration",
        description: "Create emergency case in under 30 seconds with temporary ID support.",
        vitalsCollected: "Initial quick checks",
        servicesProvided: "Unknown patient handling and legal traceability",
        queueRouting: "Route to triage immediately",
        interModuleLinks: "Patient Registration, Ambulance"
      },
      {
        id: "stage_2",
        label: "Triage",
        description: "5-level triage with critical vitals, GCS, pain score, and color-coded severity.",
        vitalsCollected: "Full triage vitals",
        servicesProvided: "Severity classification and critical flagging",
        queueRouting: "Route to treatment bay",
        interModuleLinks: "Nursing, EMR"
      },
      {
        id: "stage_3",
        label: "Stabilize",
        description: "Record emergency clinical notes, procedures, medications, and interventions.",
        vitalsCollected: "Resuscitation and intervention vitals",
        servicesProvided: "Critical care documentation",
        queueRouting: "Route to lab/radiology/pharmacy/OT",
        interModuleLinks: "Laboratory, Radiology, Pharmacy, OT, Blood Bank"
      },
      {
        id: "stage_4",
        label: "Disposition",
        description: "Capture discharge, admission, transfer, referral, or death disposition.",
        vitalsCollected: "Disposition-time vitals",
        servicesProvided: "Care handover and outcome recording",
        queueRouting: "Route to IPD/OT/ICU/Billing/Mortuary",
        interModuleLinks: "In-Patient, Billing, Mortuary"
      },
      {
        id: "stage_5",
        label: "Mass Casualty",
        description: "Log disaster events and track multi-patient emergency incidents.",
        vitalsCollected: "Incident-level severity overview",
        servicesProvided: "Bulk event coordination",
        queueRouting: "Priority queue override",
        interModuleLinks: "Ambulance, Reporting"
      }
    ],
    forms: [
      {
        id: "emergency_quick_registration",
        title: "Emergency Quick Registration Form",
        purpose: "Fast emergency intake with temporary ID and minimal required fields.",
        fields: [
          ...patientSearchFields,
          { key: "temporary_id", label: "Temporary ER ID", type: "text" },
          { key: "patient_name", label: "Patient Name (if known)", type: "text" },
          {
            key: "arrival_mode",
            label: "Arrival Mode",
            type: "select",
            required: true,
            options: ["WALK_IN", "AMBULANCE", "REFERRAL", "POLICE", "DISASTER", "OTHER"]
          },
          { key: "arrival_time", label: "Arrival Time", type: "datetime-local" },
          { key: "estimated_age", label: "Estimated Age", type: "number" },
          { key: "gender", label: "Gender", type: "select", options: ["MALE", "FEMALE", "OTHER"] },
          { key: "chief_complaint", label: "Chief Complaint", type: "textarea", required: true },
          { key: "trauma_mechanism", label: "Trauma Mechanism", type: "textarea" },
          { key: "guardian_name", label: "Guardian Name", type: "text" },
          { key: "guardian_contact", label: "Guardian Contact", type: "tel" },
          { key: "assigned_doctor_id", label: "Assigned Doctor ID", type: "text" },
          { key: "bed_location", label: "Bed Location", type: "text" },
          { key: "legal_notes", label: "Legal / Forensic Notes", type: "textarea" }
        ]
      },
      {
        id: "emergency_triage",
        title: "Emergency Triage Form",
        purpose: "Structured triage with clinical severity and critical alerts.",
        fields: [
          { key: "emergency_case_id", label: "Emergency Case ID", type: "text", required: true },
          ...vitalsFields,
          { key: "gcs", label: "Glasgow Coma Scale (GCS)", type: "number" },
          { key: "pain_scale", label: "Pain Scale (0-10)", type: "number" },
          { key: "bp_systolic", label: "BP Systolic", type: "number" },
          { key: "bp_diastolic", label: "BP Diastolic", type: "number" },
          { key: "pulse_rate", label: "Pulse Rate", type: "number" },
          { key: "respiratory_rate", label: "Respiratory Rate", type: "number" },
          { key: "oxygen_saturation", label: "Oxygen Saturation", type: "number" },
          {
            key: "triage_level",
            label: "Priority Level",
            type: "select",
            required: true,
            options: ["LEVEL_1", "LEVEL_2", "LEVEL_3", "LEVEL_4", "LEVEL_5"]
          },
          { key: "assigned_doctor_id", label: "Assigned Doctor ID", type: "text" },
          { key: "triage_notes", label: "Triage Notes", type: "textarea" }
        ]
      },
      {
        id: "emergency_clinical_management",
        title: "Emergency Clinical Management Form",
        purpose: "Document emergency clinical notes, procedures, and medications.",
        fields: [
          { key: "emergency_case_id", label: "Emergency Case ID", type: "text", required: true },
          { key: "chief_complaint", label: "Chief Complaint", type: "textarea" },
          { key: "history", label: "History", type: "textarea" },
          { key: "allergies", label: "Allergies", type: "textarea" },
          { key: "medications", label: "Current Medications", type: "textarea" },
          { key: "examination", label: "Examination Findings", type: "textarea" },
          { key: "initial_diagnosis", label: "Initial Diagnosis", type: "textarea" },
          { key: "interventions", label: "Interventions", type: "textarea" },
          { key: "resuscitation_details", label: "Resuscitation Details", type: "textarea" },
          { key: "intubation_details", label: "Intubation Details", type: "textarea" },
          { key: "transfusion_details", label: "Transfusion Details", type: "textarea" },
          { key: "procedure_type", label: "Procedure Type", type: "text" },
          { key: "procedure_outcome", label: "Procedure Outcome", type: "text" },
          { key: "procedure_complications", label: "Procedure Complications", type: "textarea" },
          { key: "medication_name", label: "Emergency Medication", type: "text" },
          { key: "dose", label: "Dose", type: "text" },
          { key: "route", label: "Route", type: "text" },
          { key: "frequency", label: "Frequency", type: "text" },
          {
            key: "next_queue_route",
            label: "Queue to Next Stage",
            type: "select",
            options: ["None", "Laboratory", "Radiology", "Pharmacy", "Operation Theatre", "In-Patient", "Billing"]
          }
        ]
      },
      {
        id: "emergency_disposition",
        title: "Emergency Disposition Form",
        purpose: "Close emergency workflow with final outcome and transfer/admission details.",
        fields: [
          { key: "emergency_case_id", label: "Emergency Case ID", type: "text", required: true },
          {
            key: "disposition_outcome",
            label: "Outcome",
            type: "select",
            required: true,
            options: ["UNDER_OBSERVATION", "DISCHARGED", "ADMITTED", "TRANSFERRED_TO_ICU", "TRANSFERRED_TO_OT", "REFERRED", "DECEASED"]
          },
          { key: "destination_ward", label: "Destination Ward", type: "text" },
          { key: "destination_bed", label: "Destination Bed", type: "text" },
          { key: "transfer_facility", label: "Transfer Facility", type: "text" },
          { key: "referred_to", label: "Referred To", type: "text" },
          { key: "death_recorded_at", label: "Time of Death", type: "datetime-local" },
          { key: "notes", label: "Disposition Notes", type: "textarea" },
          {
            key: "next_queue_route",
            label: "Queue to Next Stage",
            type: "select",
            options: ["None", "In-Patient", "Billing", "Mortuary", "Operation Theatre", "Emergency"]
          }
        ]
      },
      {
        id: "emergency_mass_casualty",
        title: "Mass Casualty Event Form",
        purpose: "Register disaster/mass-casualty events and incident coordination data.",
        fields: [
          { key: "event_id", label: "Incident Event ID", type: "text" },
          { key: "event_name", label: "Incident Name", type: "text", required: true },
          { key: "incident_type", label: "Incident Type", type: "text" },
          { key: "location", label: "Location", type: "text", required: true },
          { key: "disaster_code", label: "Disaster Code", type: "text" },
          { key: "estimated_casualties", label: "Estimated Casualties", type: "number" },
          { key: "occurred_at", label: "Occurred At", type: "datetime-local" },
          { key: "status", label: "Incident Status", type: "select", options: ["ACTIVE", "CONTROLLED", "CLOSED"] },
          { key: "notes", label: "Incident Notes", type: "textarea" }
        ]
      }
    ]
  },
  { id: 26, name: "Ambulance Management", premium: true, stages: stageSet(["Initiation", "Dispatch", "Track", "Completion"]), forms: [{ id: "ambulance_dispatch", title: "Dispatch Form", purpose: "Dispatch and track ambulance response.", fields: [...patientSearchFields, { key: "pickup_location", label: "Pickup Location", type: "text", required: true }, { key: "urgency", label: "Urgency", type: "select", options: ["low", "medium", "high"], required: true }, { key: "vehicle", label: "Vehicle", type: "text" }, { key: "eta", label: "ETA", type: "datetime-local" }] }] },
  { id: 27, name: "Mortuary", premium: true, stages: stageSet(["Initiation", "Registration", "Release", "Completion"]), forms: [{ id: "body_registration", title: "Body Registration Form", purpose: "Register and track mortuary records.", fields: [...patientSearchFields, { key: "cause", label: "Cause", type: "textarea" }, { key: "release_date", label: "Release Date", type: "date" }, { key: "status", label: "Status", type: "text" }] }] },
  {
    id: 28,
    name: "Queue Management",
    premium: false,
    stages: [
      {
        id: "stage_1",
        label: "Token Intake",
        description: "Register or receive patient into operational queue with department, type, and priority context.",
        vitalsCollected: "None",
        servicesProvided: "Token issuance + de-duplication",
        queueRouting: "Department or doctor queue",
        interModuleLinks: "Registration, OPD, Emergency"
      },
      {
        id: "stage_2",
        label: "Triage Priority",
        description: "Apply priority levels and escalation overrides for emergency or high-risk patients.",
        vitalsCollected: "Triage-dependent",
        servicesProvided: "Priority sorting",
        queueRouting: "Critical tokens jump queue",
        interModuleLinks: "Triage, Emergency"
      },
      {
        id: "stage_3",
        label: "Counter Dispatch",
        description: "Manage counter sessions and dispatch next patient to active service point.",
        vitalsCollected: "None",
        servicesProvided: "Counter orchestration",
        queueRouting: "Waiting -> Called -> In service",
        interModuleLinks: "Doctor, Nurse, Lab counters"
      },
      {
        id: "stage_4",
        label: "Status Tracking",
        description: "Track lifecycle updates and waiting-time progression with audit-safe transitions.",
        vitalsCollected: "None",
        servicesProvided: "Status updates + SLA tracking",
        queueRouting: "In service -> Completed/No-show/Cancelled",
        interModuleLinks: "Billing, Feedback"
      },
      {
        id: "stage_5",
        label: "Analytics",
        description: "Analyze queue performance for wait-time reduction, staffing, and patient-flow optimization.",
        vitalsCollected: "None",
        servicesProvided: "Operational intelligence",
        queueRouting: "Executive dashboard insights",
        interModuleLinks: "Reporting, AI Analytics"
      }
    ],
    forms: [
      {
        id: "token_generation",
        title: "Queue Token Generation Form",
        purpose: "Issue queue token with type, lane, and triage priority metadata.",
        fields: [
          ...patientSearchFields,
          { key: "patient_id", label: "Patient ID", type: "text" },
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "department_id", label: "Department ID", type: "text", required: true },
          {
            key: "queue_type",
            label: "Queue Type",
            type: "select",
            options: ["DEPARTMENT", "DOCTOR", "EMERGENCY", "SERVICE", "VIRTUAL", "VIP"],
            required: true
          },
          {
            key: "queue_lane",
            label: "Queue Lane",
            type: "select",
            options: ["GENERAL", "FAST_TRACK", "EMERGENCY", "VIP", "TELEMEDICINE"]
          },
          {
            key: "priority_level",
            label: "Priority Level",
            type: "select",
            options: ["1", "2", "3", "4"],
            note: "1=Critical, 2=High, 3=Normal, 4=Low"
          },
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "token_prefix", label: "Token Prefix", type: "text", note: "e.g. OPD, LAB, ER" },
          { key: "service_point", label: "Service Point", type: "text" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      },
      {
        id: "queue_call_next",
        title: "Queue Call Next Form",
        purpose: "Call next patient based on priority and queue ordering rules.",
        fields: [
          { key: "department_id", label: "Department ID", type: "text" },
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "counter_id", label: "Counter ID", type: "text" },
          {
            key: "queue_type",
            label: "Queue Type",
            type: "select",
            options: ["DEPARTMENT", "DOCTOR", "EMERGENCY", "SERVICE", "VIRTUAL", "VIP"]
          }
        ]
      },
      {
        id: "queue_status_update",
        title: "Queue Status Update Form",
        purpose: "Update token lifecycle status with reason logging.",
        fields: [
          { key: "token_number", label: "Token Number", type: "text", required: true },
          {
            key: "status",
            label: "New Status",
            type: "select",
            options: ["WAITING", "CALLED", "IN_SERVICE", "COMPLETED", "SKIPPED", "NO_SHOW", "CANCELLED"],
            required: true
          },
          { key: "counter_id", label: "Counter ID", type: "text" },
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "reason", label: "Reason", type: "textarea" }
        ]
      },
      {
        id: "queue_priority_override",
        title: "Queue Priority Override Form",
        purpose: "Override token priority for emergency and special triage cases.",
        fields: [
          { key: "token_number", label: "Token Number", type: "text", required: true },
          {
            key: "priority_level",
            label: "Priority Level",
            type: "select",
            options: ["1", "2", "3", "4"],
            required: true
          },
          { key: "reason", label: "Override Reason", type: "textarea", required: true }
        ]
      },
      {
        id: "queue_counter_session",
        title: "Queue Counter Session Form",
        purpose: "Open or close service counter sessions and assign staff ownership.",
        fields: [
          { key: "counter_id", label: "Counter ID", type: "text", required: true },
          { key: "counter_name", label: "Counter Name", type: "text" },
          { key: "department_id", label: "Department ID", type: "text", required: true },
          { key: "staff_id", label: "Staff ID", type: "text" },
          { key: "active", label: "Counter Active", type: "checkbox" }
        ]
      }
    ]
  },
  { id: 29, name: "Helpdesk", premium: true, stages: stageSet(["Initiation", "Ticket", "Assign", "Resolve", "Completion"]), forms: [{ id: "ticket_creation", title: "Ticket Creation Form", purpose: "Create and manage support tickets.", fields: [{ key: "issue", label: "Issue", type: "textarea", required: true }, { key: "priority", label: "Priority", type: "select", options: ["low", "medium", "high", "critical"] }, { key: "assigned_to", label: "Assigned To", type: "text" }] }] },
  { id: 30, name: "Canteen/Dietary", premium: true, stages: stageSet(["Initiation", "Order", "Diet Check", "Delivery", "Completion"]), forms: [{ id: "meal_order", title: "Meal Order Form", purpose: "Place meal order with restrictions.", fields: [{ key: "meal_type", label: "Meal Type", type: "text", required: true }, { key: "dietary_restrictions", label: "Dietary Restrictions", type: "textarea" }, { key: "status", label: "Status", type: "text" }] }] },
  {
    id: 31,
    name: "Patient Feedback",
    premium: true,
    stages: stageSet(["Initiation", "Survey", "Response", "Escalation", "Completion"]),
    forms: [
      {
        id: "survey_definition",
        title: "Survey Definition Form",
        purpose: "Configure survey template, channel coverage, and departmental assignment.",
        fields: [
          { key: "title", label: "Survey Title", type: "text", required: true },
          { key: "language", label: "Language Code", type: "text", note: "e.g. en, sw" },
          {
            key: "channels",
            label: "Channels (comma separated)",
            type: "text",
            note: "PORTAL,IN_APP,SMS,EMAIL,KIOSK,QR_CODE"
          },
          { key: "departments", label: "Department Assignments (comma separated)", type: "text" },
          { key: "visit_types", label: "Visit Type Assignments (comma separated)", type: "text" },
          { key: "anonymous_allowed", label: "Anonymous Allowed", type: "checkbox" },
          { key: "questions", label: "Questions JSON / text", type: "textarea" },
          { key: "scoring_weights", label: "Scoring Weights JSON", type: "textarea" },
          { key: "active", label: "Active", type: "checkbox" }
        ]
      },
      {
        id: "survey_response",
        title: "Survey Response Form",
        purpose: "Capture patient rating, NPS, classification, and narrative feedback.",
        fields: [
          ...patientSearchFields,
          { key: "survey_id", label: "Survey ID", type: "text" },
          { key: "visit_id", label: "Visit ID", type: "text" },
          { key: "department", label: "Department", type: "text" },
          { key: "service_type", label: "Service Type", type: "text" },
          { key: "doctor_id", label: "Doctor ID", type: "text" },
          { key: "nurse_id", label: "Nurse ID", type: "text" },
          { key: "rating", label: "Rating (1-5)", type: "number", required: true },
          { key: "nps_score", label: "NPS Score (0-10)", type: "number" },
          {
            key: "complaint_category",
            label: "Complaint Category",
            type: "select",
            options: [
              "OTHER",
              "LONG_WAIT_TIME",
              "RUDE_STAFF",
              "CLEANLINESS",
              "BILLING_ISSUE",
              "MEDICATION_ISSUE",
              "MISDIAGNOSIS_CONCERN",
              "FOOD_QUALITY",
              "INFRASTRUCTURE_ISSUE",
              "CLINICAL_QUALITY"
            ]
          },
          {
            key: "channel",
            label: "Collection Channel",
            type: "select",
            options: ["IN_APP", "PORTAL", "SMS", "EMAIL", "KIOSK", "QR_CODE"]
          },
          { key: "anonymous", label: "Anonymous", type: "checkbox" },
          { key: "comments", label: "Comments", type: "textarea" }
        ]
      },
      {
        id: "complaint_escalation",
        title: "Complaint Escalation Form",
        purpose: "Escalate critical feedback to Helpdesk and quality assurance workflow.",
        fields: [
          { key: "response_id", label: "Survey Response ID", type: "text", required: true },
          {
            key: "priority",
            label: "Escalation Priority",
            type: "select",
            options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
          },
          { key: "escalation_note", label: "Escalation Note", type: "textarea" },
          { key: "assign_to", label: "Assign To", type: "text" }
        ]
      }
    ]
  },
  { id: 33, name: "Quality Assurance", premium: true, stages: stageSet(["Initiation", "Checklist", "Audit", "Corrective Action", "Completion"]), forms: [{ id: "qa_checklist", title: "Checklist Completion Form", purpose: "Capture QA and accreditation checklist outcomes.", fields: [{ key: "checklist", label: "Checklist", type: "textarea", required: true }, { key: "findings", label: "Findings", type: "textarea" }, { key: "status", label: "Status", type: "text" }] }] },
  {
    id: 34,
    name: "External Systems Integration",
    premium: true,
    stages: stageSet(["Initiation", "Configure", "Test", "Monitor", "Completion"]),
    forms: [
      {
        id: "integration_provider_setup",
        title: "Integration Provider Setup Form",
        purpose: "Register and configure an external provider with endpoint, auth mode, and sync policy.",
        fields: [
          { key: "provider_name", label: "Provider Name", type: "text", required: true },
          {
            key: "provider_type",
            label: "Provider Type",
            type: "select",
            required: true,
            options: [
              "GOVERNMENT",
              "INSURANCE",
              "LAB_MACHINE",
              "PACS",
              "PAYMENT_GATEWAY",
              "TELEMEDICINE",
              "BLOCKCHAIN",
              "AI_SERVICE",
              "OTHER"
            ]
          },
          { key: "endpoint_url", label: "Base Endpoint URL", type: "text", required: true },
          {
            key: "auth_type",
            label: "Authentication Type",
            type: "select",
            required: true,
            options: ["API_KEY", "OAUTH2", "JWT", "BASIC", "MTLS"]
          },
          { key: "api_key", label: "API Key / Secret", type: "text" },
          { key: "client_id", label: "Client ID", type: "text" },
          { key: "token_endpoint", label: "OAuth Token Endpoint", type: "text" },
          {
            key: "sync_mode",
            label: "Sync Mode",
            type: "select",
            options: ["MANUAL", "SCHEDULED", "WEBHOOK", "HYBRID"]
          },
          {
            key: "sync_frequency",
            label: "Sync Frequency",
            type: "select",
            options: ["ON_DEMAND", "REAL_TIME", "HOURLY", "DAILY", "WEEKLY"]
          },
          { key: "timeout_ms", label: "Timeout (ms)", type: "number" },
          {
            key: "webhook_enabled",
            label: "Webhook Enabled",
            type: "select",
            options: ["true", "false"]
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: ["ACTIVE", "INACTIVE", "ERROR"]
          }
        ]
      },
      {
        id: "integration_connection_test",
        title: "Connection Test Form",
        purpose: "Test provider connectivity, API response codes, and latency tracking before go-live.",
        fields: [
          { key: "provider_id", label: "Provider ID", type: "text" },
          { key: "provider_name", label: "Provider Name", type: "text" },
          { key: "endpoint", label: "Test Endpoint", type: "text", required: true },
          {
            key: "method",
            label: "HTTP Method",
            type: "select",
            options: ["GET", "POST", "PUT", "PATCH"]
          },
          { key: "response_time_ms", label: "Expected Response Time (ms)", type: "number" },
          {
            key: "simulate_fail",
            label: "Simulate Failure",
            type: "select",
            options: ["false", "true"]
          },
          { key: "status_code", label: "Forced Status Code (optional)", type: "number" },
          { key: "error_message", label: "Failure Message (optional)", type: "text" }
        ]
      },
      {
        id: "integration_data_mapping",
        title: "Data Mapping Form",
        purpose: "Define field mapping and transformation rules between HMIS entities and external systems.",
        fields: [
          { key: "provider_id", label: "Provider ID", type: "text" },
          { key: "provider_name", label: "Provider Name", type: "text" },
          { key: "mapping_name", label: "Mapping Name", type: "text", required: true },
          { key: "source_entity", label: "Source Entity", type: "text", required: true },
          { key: "target_entity", label: "Target Entity", type: "text", required: true },
          {
            key: "direction",
            label: "Direction",
            type: "select",
            options: ["OUTBOUND", "INBOUND", "BIDIRECTIONAL"]
          },
          {
            key: "transform_rules",
            label: "Transform Rules (JSON)",
            type: "textarea"
          },
          {
            key: "status",
            label: "Mapping Status",
            type: "select",
            options: ["ACTIVE", "INACTIVE"]
          }
        ]
      },
      {
        id: "integration_manual_sync",
        title: "Manual Sync Job Form",
        purpose: "Trigger and monitor one-off or retry sync jobs with status, duration, and processing metrics.",
        fields: [
          { key: "provider_id", label: "Provider ID", type: "text" },
          { key: "provider_name", label: "Provider Name", type: "text" },
          {
            key: "job_type",
            label: "Job Type",
            type: "select",
            options: ["MANUAL_SYNC", "BULK_EXPORT", "CLAIM_PUSH", "PATIENT_PULL", "RETRY"]
          },
          {
            key: "direction",
            label: "Direction",
            type: "select",
            options: ["OUTBOUND", "INBOUND"]
          },
          { key: "endpoint", label: "Sync Endpoint", type: "text" },
          {
            key: "method",
            label: "HTTP Method",
            type: "select",
            options: ["POST", "PUT", "PATCH"]
          },
          { key: "records_processed", label: "Records Processed", type: "number" },
          { key: "duration_ms", label: "Duration (ms)", type: "number" },
          { key: "retry_of_sync_job_id", label: "Retry Of Sync Job ID", type: "text" },
          {
            key: "run_now",
            label: "Run Immediately",
            type: "select",
            options: ["true", "false"]
          },
          {
            key: "simulate_fail",
            label: "Simulate Failure",
            type: "select",
            options: ["false", "true"]
          },
          { key: "notes", label: "Sync Notes", type: "textarea" }
        ]
      },
      {
        id: "integration_webhook_ingest",
        title: "Webhook Event Intake Form",
        purpose: "Capture incoming webhook events with payload metadata, processing state, and retry visibility.",
        fields: [
          { key: "provider_id", label: "Provider ID", type: "text" },
          { key: "provider_name", label: "Provider Name", type: "text" },
          { key: "event_type", label: "Event Type", type: "text", required: true },
          { key: "endpoint_path", label: "Endpoint Path", type: "text" },
          {
            key: "processing_status",
            label: "Processing Status",
            type: "select",
            options: ["COMPLETED", "FAILED", "RETRYING", "QUEUED"]
          },
          { key: "retry_count", label: "Retry Count", type: "number" },
          { key: "status_code", label: "Status Code", type: "number" },
          { key: "response_time", label: "Response Time (ms)", type: "number" },
          { key: "payload", label: "Payload (JSON)", type: "textarea" },
          { key: "headers", label: "Headers (JSON)", type: "textarea" },
          { key: "error_message", label: "Error Message", type: "text" },
          { key: "notes", label: "Webhook Notes", type: "textarea" }
        ]
      }
    ]
  },
  { id: 35, name: "Pharmacy POS", premium: true, stages: stageSet(["Initiation", "Cart", "Payment", "Receipt", "Completion"]), forms: [{ id: "retail_sale", title: "Retail Sale Form", purpose: "Capture retail sale details.", fields: [{ key: "customer_type", label: "Customer type", type: "select", options: ["Patient", "Visitor", "Staff", "Walk-in"], required: true, note: "Patient | Visitor | Staff | Walk-in" }, { key: "patient_mrn", label: "Patient MRN", type: "text", note: "If selling to registered patient" }, { key: "drug_item", label: "Drug / item", type: "text", required: true, note: "Search from formulary or OTC list" }, { key: "quantity", label: "Quantity", type: "number", required: true, note: "Number of units to sell" }, { key: "unit_price", label: "Unit price", type: "text", required: true, note: "Auto-filled from formulary selling price" }, { key: "payment_method", label: "Payment method", type: "select", options: ["Cash", "MPESA", "Card", "Staff deduction"], required: true, note: "Cash | MPESA | Card | Staff deduction" }, { key: "mpesa_reference", label: "MPESA reference", type: "text", note: "M-Pesa transaction code if MPESA payment" }, { key: "print_receipt", label: "Print receipt", type: "checkbox", required: true, note: "Auto-selected - generates receipt on confirm" }] }] }
];
var CORE_PATIENT_FLOW_LOOP = "Registration -> OPD/Queue -> Doctor Consultation -> Supporting Modules (Lab/Radiology/Pharmacy/OT) -> Back to Doctor -> Billing -> Discharge/Follow-up";
var DETAILED_STAGE_OVERRIDES = {
  5: [
    { id: "stage_1", label: "View Map", description: "View ward map and current bed occupancy.", vitalsCollected: "None", servicesProvided: "Availability dashboard", queueRouting: "Admission queue intake", interModuleLinks: "In-Patient" },
    { id: "stage_2", label: "Assign Bed", description: "Assign bed/ward based on availability and care level.", vitalsCollected: "None", servicesProvided: "Bed allocation", queueRouting: "Route to inpatient monitoring", interModuleLinks: "In-Patient, Nursing" },
    { id: "stage_3", label: "Monitor", description: "Track occupancy, transfers, and bed readiness.", vitalsCollected: "None", servicesProvided: "Occupancy monitoring", queueRouting: "Escalate shortages/cleaning queue", interModuleLinks: "Facility Maintenance" },
    { id: "stage_4", label: "Transfer", description: "Transfer patient between beds/wards when required.", vitalsCollected: "None", servicesProvided: "Bed transfer workflow", queueRouting: "Queue target ward nurse station", interModuleLinks: "EHR, Nursing" },
    { id: "stage_5", label: "Discharge", description: "Release bed after patient discharge.", vitalsCollected: "None", servicesProvided: "Bed release", queueRouting: "Route to billing closure if pending", interModuleLinks: "Billing, In-Patient" }
  ],
  6: [
    { id: "stage_1", label: "View Timeline", description: "Open longitudinal patient history from any clinical point.", vitalsCollected: "None", servicesProvided: "Unified timeline view", queueRouting: "No queue", interModuleLinks: "All clinical modules" },
    { id: "stage_2", label: "Add Entry", description: "Add visit notes, vitals, diagnosis, and treatment details.", vitalsCollected: "Encounter vitals", servicesProvided: "Structured clinical documentation", queueRouting: "No queue", interModuleLinks: "Consultation, Nursing, Lab, Radiology" },
    { id: "stage_3", label: "Save Encrypted", description: "Persist sensitive fields securely and version updates.", vitalsCollected: "None", servicesProvided: "Encrypted save", queueRouting: "No queue", interModuleLinks: "Audit log, Security" }
  ],
  7: [
    { id: "stage_1", label: "Select Patient", description: "Pick admitted patient from ward roster.", vitalsCollected: "None", servicesProvided: "Patient context load", queueRouting: "Nursing round queue", interModuleLinks: "In-Patient" },
    { id: "stage_2", label: "Log Vitals/Meds", description: "Record vitals, medication administrations, and nursing actions.", vitalsCollected: "Hourly checks", servicesProvided: "Clinical monitoring + med administration", queueRouting: "Escalate abnormal vitals queue", interModuleLinks: "EHR, Pharmacy" },
    { id: "stage_3", label: "Handover", description: "Shift handover with pending tasks and risk flags.", vitalsCollected: "None", servicesProvided: "Shift continuity", queueRouting: "Next shift queue", interModuleLinks: "EHR, Ward board" }
  ],
  8: [
    { id: "stage_1", label: "Search Patient", description: "Find patient and open doctor test request.", vitalsCollected: "None", servicesProvided: "Request intake", queueRouting: "Lab queue position", interModuleLinks: "Doctor consultation, EHR" },
    { id: "stage_2", label: "View Request", description: "Confirm test panel, urgency, and clinical notes.", vitalsCollected: "None", servicesProvided: "Request validation", queueRouting: "Sample collection queue", interModuleLinks: "EHR" },
    { id: "stage_3", label: "Collect Sample", description: "Capture specimen details and collection metadata.", vitalsCollected: "Test-specific", servicesProvided: "Sample processing", queueRouting: "Analysis queue", interModuleLinks: "Lab processing" },
    { id: "stage_4", label: "Enter Results", description: "Record validated results and attach artifacts.", vitalsCollected: "Test-specific", servicesProvided: "Result publishing", queueRouting: "Queue back to Doctor", interModuleLinks: "EHR, Billing" }
  ],
  9: [
    { id: "stage_1", label: "Request Intake", description: "Open imaging request with indication and urgency.", vitalsCollected: "None", servicesProvided: "Imaging request setup", queueRouting: "Radiology queue", interModuleLinks: "Doctor consultation" },
    { id: "stage_2", label: "Scan", description: "Acquire imaging study and attach files.", vitalsCollected: "Procedure-specific", servicesProvided: "Imaging acquisition", queueRouting: "Reporting queue", interModuleLinks: "Radiology workstation" },
    { id: "stage_3", label: "Report", description: "Create radiologist findings and impression.", vitalsCollected: "None", servicesProvided: "Structured report", queueRouting: "Queue back to Doctor", interModuleLinks: "EHR" }
  ],
  10: [
    { id: "stage_1", label: "Search Patient", description: "Open patient prescription and medication history.", vitalsCollected: "None", servicesProvided: "Prescription context", queueRouting: "Dispense queue", interModuleLinks: "EHR" },
    { id: "stage_2", label: "Dispense", description: "Dispense prescribed medications with dosage instructions.", vitalsCollected: "None", servicesProvided: "Medication issue", queueRouting: "Stock update queue", interModuleLinks: "POS" },
    { id: "stage_3", label: "Update Stock", description: "Reconcile stock movements from dispensing.", vitalsCollected: "None", servicesProvided: "Inventory reconciliation", queueRouting: "Bill queue if payable", interModuleLinks: "Inventory, Billing" },
    { id: "stage_4", label: "Bill", description: "Finalize medication billing details.", vitalsCollected: "None", servicesProvided: "Charge posting", queueRouting: "Queue to Billing", interModuleLinks: "Billing" }
  ],
  11: [
    { id: "stage_1", label: "Book Surgery", description: "Create surgery booking from doctor referral.", vitalsCollected: "Pre-op vitals", servicesProvided: "OT scheduling", queueRouting: "OT schedule queue", interModuleLinks: "EHR" },
    { id: "stage_2", label: "Prep Team", description: "Assign OT team and checklist readiness.", vitalsCollected: "None", servicesProvided: "Pre-op preparation", queueRouting: "Procedure readiness queue", interModuleLinks: "Nursing" },
    { id: "stage_3", label: "Perform", description: "Capture intra-op notes and key events.", vitalsCollected: "Intra-op vitals", servicesProvided: "Surgical procedure", queueRouting: "Post-op queue", interModuleLinks: "EHR" },
    { id: "stage_4", label: "Post-op", description: "Document recovery status and complications.", vitalsCollected: "Post-op vitals", servicesProvided: "Recovery notes", queueRouting: "Transfer queue", interModuleLinks: "Nursing, In-Patient" },
    { id: "stage_5", label: "Transfer", description: "Transfer patient to inpatient care.", vitalsCollected: "None", servicesProvided: "Care handoff", queueRouting: "Queue to In-Patient", interModuleLinks: "In-Patient" }
  ],
  12: [
    { id: "stage_1", label: "Request", description: "Open blood request from OT/Emergency.", vitalsCollected: "None", servicesProvided: "Request intake", queueRouting: "Blood request queue", interModuleLinks: "OT, Emergency" },
    { id: "stage_2", label: "Cross-match", description: "Perform compatibility checks and validation.", vitalsCollected: "Blood-type specific", servicesProvided: "Compatibility verification", queueRouting: "Issue queue", interModuleLinks: "Lab, EHR" },
    { id: "stage_3", label: "Issue", description: "Issue blood units against approved request.", vitalsCollected: "None", servicesProvided: "Blood issue", queueRouting: "Usage confirmation queue", interModuleLinks: "EHR" },
    { id: "stage_4", label: "Update Stock", description: "Adjust stock and expiry tracking after issue.", vitalsCollected: "None", servicesProvided: "Stock reconciliation", queueRouting: "Replenishment queue", interModuleLinks: "Inventory" }
  ],
  13: [
    { id: "stage_1", label: "Auto-pull Charges", description: "Aggregate billable items from clinical services.", vitalsCollected: "None", servicesProvided: "Charge aggregation", queueRouting: "Invoice queue", interModuleLinks: "All clinical modules" },
    { id: "stage_2", label: "Generate Invoice", description: "Create invoice with insurer/self-pay split.", vitalsCollected: "None", servicesProvided: "Invoice generation", queueRouting: "Payment queue", interModuleLinks: "Insurance" },
    { id: "stage_3", label: "Process Payment", description: "Record payment method and settlement details.", vitalsCollected: "None", servicesProvided: "Payment processing", queueRouting: "Receipt queue", interModuleLinks: "POS, M-Pesa" },
    { id: "stage_4", label: "Receipt", description: "Issue receipt and close open balance actions.", vitalsCollected: "None", servicesProvided: "Receipt issuance", queueRouting: "Discharge/follow-up queue", interModuleLinks: "Audit log" }
  ],
  14: [
    { id: "stage_1", label: "Submit Claim", description: "Submit claim packet from finalized bill.", vitalsCollected: "None", servicesProvided: "Claim submission", queueRouting: "Insurer queue", interModuleLinks: "Billing" },
    { id: "stage_2", label: "Track", description: "Track adjudication status and payer feedback.", vitalsCollected: "None", servicesProvided: "Status tracking", queueRouting: "Action queue", interModuleLinks: "Billing" },
    { id: "stage_3", label: "Reimburse", description: "Apply reimbursements and reconcile balances.", vitalsCollected: "None", servicesProvided: "Reimbursement reconciliation", queueRouting: "Billing adjustment queue", interModuleLinks: "Billing" }
  ],
  15: [
    { id: "stage_1", label: "Check Stock", description: "Monitor stock levels and reorder thresholds.", vitalsCollected: "None", servicesProvided: "Stock dashboard", queueRouting: "Reorder queue", interModuleLinks: "Pharmacy" },
    { id: "stage_2", label: "Order", description: "Create and approve purchase order.", vitalsCollected: "None", servicesProvided: "Procurement order", queueRouting: "Supplier fulfillment queue", interModuleLinks: "Suppliers" },
    { id: "stage_3", label: "Receive", description: "Receive goods and verify quantities.", vitalsCollected: "None", servicesProvided: "Goods receipt", queueRouting: "Quality check queue", interModuleLinks: "Store operations" },
    { id: "stage_4", label: "Update", description: "Update inventory ledger and availability.", vitalsCollected: "None", servicesProvided: "Inventory update", queueRouting: "Dispense-ready queue", interModuleLinks: "Pharmacy" }
  ],
  16: [
    { id: "stage_1", label: "Add Staff", description: "Register staff profile and employment details.", vitalsCollected: "None", servicesProvided: "Staff onboarding", queueRouting: "Role assignment queue", interModuleLinks: "User Management" },
    { id: "stage_2", label: "Assign Shifts", description: "Configure shifts and availability rules.", vitalsCollected: "None", servicesProvided: "Shift scheduling", queueRouting: "Roster queue", interModuleLinks: "Doctor, Nursing" },
    { id: "stage_3", label: "Payroll", description: "Process payroll and deductions.", vitalsCollected: "None", servicesProvided: "Payroll processing", queueRouting: "Finance queue", interModuleLinks: "Billing/Finance" }
  ],
  17: [
    { id: "stage_1", label: "Update Profile", description: "Maintain physician credentials and specialties.", vitalsCollected: "None", servicesProvided: "Profile management", queueRouting: "Schedule sync queue", interModuleLinks: "HR" },
    { id: "stage_2", label: "Schedule", description: "Set clinic availability and appointment blocks.", vitalsCollected: "None", servicesProvided: "Availability scheduling", queueRouting: "Calendar queue", interModuleLinks: "Appointments" },
    { id: "stage_3", label: "Performance", description: "Review productivity and quality metrics.", vitalsCollected: "None", servicesProvided: "Performance analytics", queueRouting: "Improvement plan queue", interModuleLinks: "Reporting" }
  ],
  18: [
    { id: "stage_1", label: "Register Asset", description: "Create asset register for facility equipment.", vitalsCollected: "None", servicesProvided: "Asset onboarding", queueRouting: "Maintenance schedule queue", interModuleLinks: "Admin" },
    { id: "stage_2", label: "Schedule Maintenance", description: "Plan preventive maintenance windows.", vitalsCollected: "None", servicesProvided: "Maintenance scheduling", queueRouting: "Technician queue", interModuleLinks: "Bed/Ward" },
    { id: "stage_3", label: "Log Issues", description: "Capture breakdowns and corrective actions.", vitalsCollected: "None", servicesProvided: "Issue tracking", queueRouting: "Work-order queue", interModuleLinks: "Facility Ops" }
  ],
  19: [
    { id: "stage_1", label: "Select Report", description: "Choose analytics/report type and scope.", vitalsCollected: "None", servicesProvided: "Report selection", queueRouting: "Report pipeline", interModuleLinks: "All modules" },
    { id: "stage_2", label: "Filter", description: "Apply date and domain filters.", vitalsCollected: "None", servicesProvided: "Data filtering", queueRouting: "Generation queue", interModuleLinks: "Data warehouse" },
    { id: "stage_3", label: "Generate", description: "Generate visualization and KPI outputs.", vitalsCollected: "None", servicesProvided: "Report generation", queueRouting: "Export queue", interModuleLinks: "Dashboard" },
    { id: "stage_4", label: "Export", description: "Export to PDF/CSV and share stakeholders.", vitalsCollected: "None", servicesProvided: "Export service", queueRouting: "Notification queue", interModuleLinks: "Audit log" }
  ],
  20: [
    { id: "stage_1", label: "Add User", description: "Create user accounts and tenant mapping.", vitalsCollected: "None", servicesProvided: "Account provisioning", queueRouting: "RBAC setup queue", interModuleLinks: "Auth" },
    { id: "stage_2", label: "Assign Roles", description: "Assign roles/permissions matrix and policies.", vitalsCollected: "None", servicesProvided: "RBAC assignment", queueRouting: "Policy propagation queue", interModuleLinks: "All modules" },
    { id: "stage_3", label: "View Audits", description: "Review security and operational audit trails.", vitalsCollected: "None", servicesProvided: "Audit review", queueRouting: "Compliance action queue", interModuleLinks: "Audit module" }
  ]
};
var MODULE_PATTERN_META = {
  5: {
    openedFrom: "Admission",
    queueTechnique: "Admission-to-bed routing queue",
    nextMove: "Link bed assignment to In-Patient and maintenance follow-ups"
  },
  6: {
    openedFrom: "Any clinical module",
    queueTechnique: "No queuing (central data hub)",
    nextMove: "Update longitudinal record for all linked modules"
  },
  7: {
    openedFrom: "In-Patient",
    queueTechnique: "Ward rounds / shift-based queue",
    nextMove: "Update EHR and medication flow to Pharmacy"
  },
  8: {
    openedFrom: "Doctor request",
    queueTechnique: "Lab request queue (priority-aware)",
    nextMove: "Queue patient back to Doctor after result entry"
  },
  9: {
    openedFrom: "Doctor request",
    queueTechnique: "Imaging request queue (priority-aware)",
    nextMove: "Queue patient back to Doctor after report"
  },
  10: {
    openedFrom: "Prescription",
    queueTechnique: "Prescription-to-dispense queue",
    nextMove: "Route to POS/Billing after dispense and stock update"
  },
  11: {
    openedFrom: "Doctor referral",
    queueTechnique: "OT booking queue",
    nextMove: "Transfer post-op patient to In-Patient with EHR updates"
  },
  12: {
    openedFrom: "OT/Emergency request",
    queueTechnique: "Blood request and cross-match queue",
    nextMove: "Issue blood and sync inventory + EHR"
  },
  13: {
    openedFrom: "Any service module",
    queueTechnique: "Charge aggregation pipeline",
    nextMove: "Process payment and issue receipt"
  },
  14: {
    openedFrom: "Billing",
    queueTechnique: "Claims processing queue",
    nextMove: "Reimbursement status update back to Billing"
  },
  15: {
    openedFrom: "Pharmacy / stock alerts",
    queueTechnique: "Reorder and goods-receipt queue",
    nextMove: "Update stock and purchasing records"
  },
  16: {
    openedFrom: "Admin",
    queueTechnique: "HR workflow queue",
    nextMove: "Shift/payroll outputs to Doctor and Nursing operations"
  },
  17: {
    openedFrom: "HR",
    queueTechnique: "Schedule and performance cycle queue",
    nextMove: "Sync provider availability to Appointments"
  },
  18: {
    openedFrom: "Admin",
    queueTechnique: "Maintenance work-order queue",
    nextMove: "Update Bed/Ward and asset status"
  },
  19: {
    openedFrom: "Dashboard",
    queueTechnique: "Report generation pipeline",
    nextMove: "Export and distribute insights across modules"
  },
  20: {
    openedFrom: "Admin",
    queueTechnique: "RBAC and audit workflow",
    nextMove: "Apply access controls across all modules"
  },
  37: {
    openedFrom: "Registration / ANC intake",
    queueTechnique: "Pregnancy lifecycle queue (ANC -> Labor -> Delivery -> Postnatal)",
    nextMove: "Route to supporting modules (Lab, Nursing, IPD, Billing) and update longitudinal EMR"
  },
  38: {
    openedFrom: "Emergency / OT / Ward escalation",
    queueTechnique: "Critical care queue with high-frequency monitoring and alert escalation",
    nextMove: "Route stabilized patients to step-down/ward/discharge or mortuary with full ICU audit trail"
  },
  39: {
    openedFrom: "Billing / Procurement / Insurance / Finance",
    queueTechnique: "COA setup -> journal posting -> AP/AR operations -> bank and statement cycle",
    nextMove: "Publish GL statements to Reporting and feed financial intelligence in AI Analytics"
  },
  40: {
    openedFrom: "HR / Clinical Operations / Executive Planning",
    queueTechnique: "Shift planning -> demand forecast -> utilization/risk analysis -> cost optimization",
    nextMove: "Push workforce actions to HR scheduling, clinical units, payroll, and reporting dashboards"
  },
  41: {
    openedFrom: "Admin / Helpdesk / Security events",
    queueTechnique: "Asset and monitoring intake -> alert triage -> incident response -> governance closure",
    nextMove: "Route remediation to Helpdesk/User Management and publish risk posture in Reporting dashboards"
  },
  42: {
    openedFrom: "Nursing Operations / HR / Quality signals",
    queueTechnique: "Workforce oversight -> ward supervision -> quality/risk control -> governance closure",
    nextMove: "Push actions to Nursing, HR, Inventory, Infection Control, and Executive analytics"
  },
  43: {
    openedFrom: "Clinical Governance / Mortality & risk triggers",
    queueTechnique: "Protocol governance -> risk escalation -> review meeting -> performance closure",
    nextMove: "Push directives to ICU, Emergency, OT, Pharmacy, and Reporting with auditable medical leadership actions"
  },
  44: {
    openedFrom: "Clinical events and insurance context",
    queueTechnique: "Clinical event capture -> coding -> claim state machine -> denial/remittance closure",
    nextMove: "Publish reconciled revenue metrics to Accounting, Reporting, and AI risk engines"
  },
  45: {
    openedFrom: "Finance operations, cost capture events, and executive review",
    queueTechnique: "Cost center setup -> cost capture -> overhead allocation -> service costing -> profitability",
    nextMove: "Publish margin intelligence to executive dashboards and pricing optimization workflows"
  },
  46: {
    openedFrom: "Enterprise data warehouse and executive governance signals",
    queueTechnique: "KPI governance -> aggregation -> risk/compliance review -> forecasting/simulation",
    nextMove: "Publish strategic actions to board, C-suite, and facility leadership with tracked goal closure"
  },
  47: {
    openedFrom: "Operational modules publishing lifecycle events",
    queueTechnique: "Synchronous validation + asynchronous event outbox -> reaction processing -> replay controls",
    nextMove: "Push reconciled orchestration outcomes to RCM, Cost Accounting, Analytics, AI, and executive dashboards"
  }
};
var withPatternMeta = (module2) => {
  const base = MODULE_PATTERN_META[module2.id] || (module2.id >= 21 && module2.id <= 35 ? {
    openedFrom: "Linked initiating module",
    queueTechnique: "Initiation -> processing -> notification -> queue/bill",
    nextMove: "Update EHR, notify, queue/bill, and audit"
  } : null);
  if (!base) {
    return module2;
  }
  return {
    ...module2,
    ...base,
    stages: DETAILED_STAGE_OVERRIDES[module2.id] ?? module2.stages,
    coreFlowLoop: CORE_PATIENT_FLOW_LOOP
  };
};
var withGeneratedForms = (module2) => {
  const generatedForms = GENERATED_WORKFLOW_FORMS_BY_ID[module2.id];
  return generatedForms ? { ...module2, forms: generatedForms } : module2;
};
var canonicalModuleByName = (name) => {
  const normalized = name.trim().toLowerCase();
  const matches = (pattern) => pattern.test(normalized);
  if (matches(/^in-?patient$/i)) return { id: 2, name: "Inpatient" };
  if (matches(/out-?patient/)) return { id: 36, name: "Outpatient" };
  if (matches(/maternity/)) return { id: 37, name: "Maternity" };
  if (matches(/\bicu\b/)) return { id: 38, name: "ICU" };
  if (matches(/financial accounting/)) return { id: 39, name: "Financial Accounting" };
  if (matches(/workforce planning/)) return { id: 40, name: "Workforce Planning" };
  if (matches(/\bict\b|information & communication/)) return { id: 41, name: "ICT & Security Operations" };
  if (matches(/nursing administration|matron/)) return { id: 42, name: "Nursing Administration (Matron)" };
  if (matches(/head doctor|medical director/)) return { id: 43, name: "Medical Director Dashboard" };
  if (matches(/revenue cycle/)) return { id: 44, name: "Revenue Cycle" };
  if (matches(/cost accounting/)) return { id: 45, name: "Cost Accounting" };
  if (matches(/strategic planning|executive dashboard/)) return { id: 46, name: "Executive Dashboard" };
  if (matches(/orchestration/)) return { id: 47, name: "Orchestration & Automation" };
  if (matches(/bed\s*\/?\s*ward/)) return { id: 5, name: "Bed & Ward" };
  if (matches(/\behr\b|medical records/)) return { id: 6, name: "EMR & Clinical Notes" };
  if (matches(/nursing management/)) return { id: 7, name: "Nursing" };
  if (matches(/radiology/)) return { id: 9, name: "Radiology" };
  if (matches(/operation theatre|operating theatre/)) return { id: 11, name: "Operating Theatre" };
  if (matches(/billing/)) return { id: 13, name: "Billing" };
  if (matches(/insurance/)) return { id: 14, name: "Insurance" };
  if (matches(/inventory/)) return { id: 15, name: "Inventory" };
  if (matches(/reporting/)) return { id: 19, name: "Reporting" };
  if (matches(/user management|user & security/)) return { id: 20, name: "User & Security" };
  if (matches(/blockchain/)) return { id: 22, name: "Blockchain Audit" };
  if (matches(/external/)) return { id: 34, name: "External Integrations" };
  if (matches(/ambulance/)) return { id: 26, name: "Ambulance" };
  if (matches(/pharmacy pos/)) return { id: 35, name: "Pharmacy POS" };
  if (matches(/\bnicu\b|neonatal icu/)) return { id: 51, name: "NICU" };
  if (matches(/mortuary/)) return { id: 27, name: "Mortuary" };
  if (matches(/clinical decision support|\bcdss\b/)) return { id: 48, name: "Clinical Decision Support" };
  if (matches(/ai analytics/)) return { id: 23, name: "AI Analytics" };
  if (matches(/helpdesk/)) return { id: 29, name: "Helpdesk" };
  if (matches(/^canteen/)) return { id: 30, name: "Canteen" };
  if (matches(/physiotherapy|rehabilitation/)) return { id: 49, name: "Physiotherapy & Rehabilitation" };
  if (matches(/nutrition|dietetics/)) return { id: 50, name: "Nutrition & Dietetics" };
  if (matches(/^dental$/)) return { id: 52, name: "Dental" };
  if (matches(/infection control|cssd/)) return { id: 53, name: "Infection Control & CSSD" };
  if (matches(/community health|\bchw\b/)) return { id: 56, name: "Community Health & CHW" };
  if (matches(/consent management/)) return { id: 54, name: "Consent Management" };
  if (matches(/inter-facility referral|referral management/)) return { id: 55, name: "Referral Management" };
  if (matches(/document management/)) return { id: 57, name: "Document Management" };
  if (matches(/sms & whatsapp|messaging|notifications/)) return { id: 58, name: "SMS & WhatsApp Messaging" };
  if (matches(/biomedical equipment/)) return { id: 61, name: "Biomedical Equipment" };
  if (matches(/^migration$/)) return { id: 64, name: "Migration" };
  if (matches(/quality assurance/)) return { id: 33, name: "Quality Assurance" };
  if (matches(/paediatrics|pediatrics/)) return { id: 59, name: "Paediatrics" };
  if (matches(/home care/)) return { id: 60, name: "Home Care" };
  if (matches(/clinical research/)) return { id: 32, name: "Clinical Research" };
  return null;
};
var withDesktopModuleParity = (module2) => {
  const canonical = canonicalModuleByName(module2.name);
  return {
    ...module2,
    ...canonical || {},
    premium: canonical ? true : module2.premium
  };
};
var supplementalWorkflowModules = [
  {
    id: 62,
    name: "Governance & Safety Controls",
    premium: true,
    stages: stageSet([
      "Control Register",
      "Risk Review",
      "Evidence Capture",
      "Clinical Governance Sign-off"
    ]),
    forms: [
      {
        id: "platform_control_review",
        title: "Platform Control Review Form",
        purpose: "Review DR, MPI, escalation, content, interoperability, localisation, and accessibility controls.",
        fields: [
          { key: "control_domain", label: "Control Domain", type: "select", required: true, options: ["Disaster Recovery", "Clinical Content", "Offline Sync", "Interoperability", "MPI", "Escalation", "Testing", "Accessibility"] },
          { key: "control_title", label: "Control Title", type: "text", required: true },
          { key: "status", label: "Status", type: "select", required: true, options: ["PLANNED", "IN_PROGRESS", "ACTIVE", "TESTED", "NEEDS_REVIEW"] },
          { key: "owner_role", label: "Owner Role", type: "text", required: true },
          { key: "review_cadence", label: "Review Cadence", type: "select", options: ["Weekly", "Monthly", "Quarterly", "Biannual"] },
          { key: "evidence_note", label: "Evidence Note", type: "textarea", required: true },
          { key: "next_review_at", label: "Next Review Date", type: "date" }
        ]
      },
      {
        id: "clinical_safety_signoff",
        title: "Clinical Safety Sign-off Form",
        purpose: "Record clinical governance review for pathways, order sets, content versions, and patient-safety controls.",
        fields: [
          { key: "safety_area", label: "Safety Area", type: "select", required: true, options: ["CDSS Rule", "Clinical Pathway", "Drug Database", "Order Set", "Downtime Procedure", "Critical Alert"] },
          { key: "version", label: "Version", type: "text", required: true },
          { key: "reviewer", label: "Clinical Reviewer", type: "text", required: true },
          { key: "decision", label: "Decision", type: "select", required: true, options: ["Approved", "Approved with Conditions", "Rejected", "Needs Revision"] },
          { key: "risk_level", label: "Risk Level", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
          { key: "review_notes", label: "Review Notes", type: "textarea", required: true }
        ]
      }
    ]
  },
  {
    id: 63,
    name: "Operations & Vendor Support",
    premium: true,
    stages: stageSet([
      "Subscription Monitoring",
      "Vendor Support",
      "Offline Reconciliation",
      "Legal Readiness"
    ]),
    forms: [
      {
        id: "vendor_support_ticket",
        title: "Vendor Support Ticket Form",
        purpose: "Create Medilink support tickets with priority, category, SLA ownership, and escalation tracking.",
        fields: [
          { key: "priority", label: "Priority", type: "select", required: true, options: ["P1 Patient Safety/System Down", "P2 Major Feature Unavailable", "P3 Minor Issue", "P4 Question"] },
          { key: "category", label: "Category", type: "select", required: true, options: ["Software Bug", "Integration", "License", "Billing", "Training", "Data Migration", "Vendor Support"] },
          { key: "subject", label: "Subject", type: "text", required: true },
          { key: "description", label: "Description", type: "textarea", required: true },
          { key: "affected_module", label: "Affected Module", type: "text" },
          { key: "requested_by", label: "Requested By", type: "text", required: true }
        ]
      },
      {
        id: "offline_sync_batch",
        title: "Offline Sync Batch Form",
        purpose: "Open a downtime/offline reconciliation batch where every clinical action is preserved by timestamp.",
        fields: [
          { key: "module_code", label: "Module", type: "text", required: true },
          { key: "client_id", label: "Client Device ID", type: "text", required: true },
          { key: "downtime_started_at", label: "Downtime Started", type: "datetime-local", required: true },
          { key: "downtime_ended_at", label: "Downtime Ended", type: "datetime-local" },
          { key: "conflict_policy", label: "Conflict Policy", type: "select", required: true, options: ["Preserve all records", "Flag for clinical review", "Hold sync until review"] },
          { key: "notes", label: "Reconciliation Notes", type: "textarea" }
        ]
      },
      {
        id: "subscription_safety_review",
        title: "Subscription Safety Review Form",
        purpose: "Review overdue subscription controls without disrupting active clinical care.",
        fields: [
          { key: "tenant_name", label: "Tenant", type: "text", required: true },
          { key: "subscription_status", label: "Subscription Status", type: "select", required: true, options: ["Active", "Grace Period", "Overdue", "Restricted", "Suspended"] },
          { key: "clinical_access_policy", label: "Clinical Access Policy", type: "select", required: true, options: ["Full access", "Restrict new registrations", "Read-only admin", "Emergency-only"] },
          { key: "finance_contacted", label: "Finance Contacted", type: "checkbox" },
          { key: "next_action_date", label: "Next Action Date", type: "date" },
          { key: "notes", label: "Notes", type: "textarea" }
        ]
      }
    ]
  }
];
var baseWorkflowModules = modules.map(withPatternMeta).map(withGeneratedForms).map(withDesktopModuleParity);
var usedModuleIds = /* @__PURE__ */ new Set([
  ...baseWorkflowModules.map((module2) => module2.id),
  ...supplementalWorkflowModules.map((module2) => module2.id)
]);
var usedModuleNames = /* @__PURE__ */ new Set([
  ...baseWorkflowModules.map((module2) => module2.name.trim().toLowerCase()),
  ...supplementalWorkflowModules.map((module2) => module2.name.trim().toLowerCase())
]);
var generatedWorkflowModules = GENERATED_WORKFLOW_MODULES.map(withDesktopModuleParity).filter((module2) => {
  const normalizedName = module2.name.trim().toLowerCase();
  if (usedModuleIds.has(module2.id) || usedModuleNames.has(normalizedName)) {
    return false;
  }
  usedModuleIds.add(module2.id);
  usedModuleNames.add(normalizedName);
  return true;
});
var canonicalModuleOrder = [
  1,
  4,
  28,
  36,
  2,
  25,
  26,
  5,
  37,
  38,
  51,
  11,
  27,
  55,
  6,
  48,
  7,
  42,
  8,
  9,
  10,
  35,
  12,
  32,
  33,
  49,
  50,
  52,
  53,
  59,
  13,
  14,
  44,
  39,
  45,
  15,
  16,
  40,
  17,
  18,
  61,
  19,
  46,
  23,
  21,
  24,
  22,
  20,
  41,
  34,
  47,
  54,
  57,
  58,
  62,
  64,
  29,
  63,
  30,
  31,
  43,
  56,
  60
];
var canonicalModuleRank = new Map(
  canonicalModuleOrder.map((moduleId, index) => [moduleId, index])
);
var WORKFLOW_MODULES = [
  ...baseWorkflowModules,
  ...generatedWorkflowModules,
  ...supplementalWorkflowModules
].sort(
  (a, b) => (canonicalModuleRank.get(a.id) ?? 999) - (canonicalModuleRank.get(b.id) ?? 999) || a.name.localeCompare(b.name)
);
var WORKFLOW_MODULE_BY_ID = WORKFLOW_MODULES.reduce((acc, mod) => {
  acc[mod.id] = mod;
  return acc;
}, {});

// src/lib/syncEngine.ts
var import_react4 = require("react");

// src/lib/liveRefresh.ts
var import_react3 = require("react");
var HMIS_LIVE_REFRESH_EVENT = "hmis:live-data-changed";
var HMIS_LIVE_REFRESH_STORAGE_KEY = "hmis_live_data_changed_at";
function notifyLiveDataChanged(detail = {}) {
  if (typeof window === "undefined") return;
  const payload = {
    ...detail,
    changedAt: detail.changedAt || (/* @__PURE__ */ new Date()).toISOString(),
    source: detail.source || "desktop"
  };
  window.dispatchEvent(new CustomEvent(HMIS_LIVE_REFRESH_EVENT, { detail: payload }));
  try {
    window.localStorage.setItem(HMIS_LIVE_REFRESH_STORAGE_KEY, JSON.stringify(payload));
  } catch {
  }
}
function useLiveRefresh(refresh, options = {}) {
  const refreshRef = (0, import_react3.useRef)(refresh);
  const enabled = options.enabled !== false;
  const intervalMs = options.intervalMs ?? 9e4;
  const triggerOnEvent = options.triggerOnEvent !== false;
  const lastRunRef = (0, import_react3.useRef)(0);
  (0, import_react3.useEffect)(() => {
    refreshRef.current = refresh;
  }, [refresh]);
  (0, import_react3.useEffect)(() => {
    if (!enabled || typeof window === "undefined") return;
    let running = false;
    const run = (force = false) => {
      const now = Date.now();
      if (!force && now - lastRunRef.current < 1500) return;
      if (running || document.visibilityState === "hidden" && !force) return;
      running = true;
      lastRunRef.current = now;
      Promise.resolve(refreshRef.current()).finally(() => {
        running = false;
      });
    };
    const timer = window.setInterval(() => run(false), intervalMs);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        run(false);
      }
    };
    const handleFocus = () => run(false);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    let handleLiveRefresh = null;
    let handleStorage = null;
    if (triggerOnEvent) {
      handleLiveRefresh = () => run(false);
      handleStorage = (e) => {
        if (e.key === HMIS_LIVE_REFRESH_STORAGE_KEY && e.newValue) {
          run(false);
        }
      };
      window.addEventListener(HMIS_LIVE_REFRESH_EVENT, handleLiveRefresh);
      window.addEventListener("storage", handleStorage);
    }
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (handleLiveRefresh) {
        window.removeEventListener(HMIS_LIVE_REFRESH_EVENT, handleLiveRefresh);
      }
      if (handleStorage) {
        window.removeEventListener("storage", handleStorage);
      }
    };
  }, [enabled, intervalMs, triggerOnEvent]);
}

// src/lib/syncEngine.ts
var import_meta = {};
var QUEUE_STORAGE_KEY = "hmis_offline_mutation_queue";
var SYNC_STATE_STORAGE_KEY = "hmis_sync_state";
var SYNC_STATUS_CHANGED_EVENT = "hmis:sync-status-changed";
var SyncEngine = class {
  status = navigator.onLine ? "online" : "offline";
  lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
  activeChannel = null;
  socket = null;
  reconnectTimer = null;
  queue = [];
  isFlushingQueue = false;
  constructor() {
    this.loadQueue();
    if (typeof window !== "undefined") {
      window.addEventListener("online", () => this.handleOnline());
      window.addEventListener("offline", () => this.handleOffline());
      window.addEventListener("storage", (e) => {
        if (e.key === QUEUE_STORAGE_KEY) {
          this.loadQueue();
        }
      });
    }
  }
  getState() {
    return {
      status: this.status,
      lastSyncedAt: this.lastSyncedAt,
      queuedCount: this.queue.length,
      activeChannel: this.activeChannel,
      error: null
    };
  }
  setStatus(status) {
    if (this.status !== status) {
      this.status = status;
      if (status === "online") {
        this.lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
      }
      this.broadcastState();
    }
  }
  broadcastState() {
    if (typeof window === "undefined") return;
    const state = this.getState();
    window.dispatchEvent(
      new CustomEvent(SYNC_STATUS_CHANGED_EVENT, { detail: state })
    );
    try {
      window.localStorage.setItem(
        SYNC_STATE_STORAGE_KEY,
        JSON.stringify(state)
      );
    } catch {
    }
  }
  loadQueue() {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
      if (raw) {
        this.queue = JSON.parse(raw);
      } else {
        this.queue = [];
      }
    } catch {
      this.queue = [];
    }
    this.broadcastState();
  }
  saveQueue() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        QUEUE_STORAGE_KEY,
        JSON.stringify(this.queue)
      );
    } catch {
    }
    this.broadcastState();
  }
  enqueueMutation(path, method, body, headers) {
    const sanitizedHeaders = headers ? Object.fromEntries(
      Object.entries(headers).filter(([key]) => {
        const lower = key.toLowerCase();
        return lower !== "authorization" && lower !== "cookie" && lower !== "x-csrf-token";
      })
    ) : void 0;
    const mutation = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      path,
      method: method.toUpperCase(),
      body,
      headers: sanitizedHeaders,
      timestamp: Date.now(),
      retryCount: 0
    };
    this.queue.push(mutation);
    this.saveQueue();
    return mutation;
  }
  async flushQueue(apiExecutor) {
    if (this.isFlushingQueue || this.queue.length === 0 || !navigator.onLine) {
      return;
    }
    this.isFlushingQueue = true;
    this.setStatus("syncing");
    try {
      const pending = [...this.queue];
      const remaining = [];
      for (const item of pending) {
        try {
          const success = await apiExecutor(item);
          if (!success) {
            item.retryCount += 1;
            remaining.push(item);
          }
        } catch {
          item.retryCount += 1;
          remaining.push(item);
        }
      }
      this.queue = remaining;
      this.saveQueue();
      this.lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
      this.setStatus(navigator.onLine ? "online" : "offline");
      notifyLiveDataChanged({ source: "sync_queue_flush" });
    } finally {
      this.isFlushingQueue = false;
    }
  }
  handleOnline() {
    this.setStatus("online");
    notifyLiveDataChanged({ source: "network_online" });
    if (this.activeChannel) {
      this.connectWebSocket();
    }
  }
  handleOffline() {
    this.setStatus("offline");
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
  subscribeToTenantChannel(tenantType, tenantId) {
    if (!tenantId) return;
    const channelName = `tenant-${tenantType}-${tenantId}`;
    if (this.activeChannel === channelName && this.socket) return;
    this.activeChannel = channelName;
    this.connectWebSocket();
  }
  connectWebSocket() {
    if (!navigator.onLine || !this.activeChannel) return;
    const pusherKey = import_meta.env?.VITE_PUSHER_KEY || "medilink-realtime-key";
    const pusherCluster = import_meta.env?.VITE_PUSHER_CLUSTER || "mt1";
    if (!pusherKey || pusherKey === "stub") return;
    try {
      if (this.socket) {
        this.socket.close();
      }
      this.setStatus("connecting");
      const wsUrl = `wss://ws-${pusherCluster}.pusher.com/app/${pusherKey}?protocol=7&client=js&version=8.0.0`;
      const ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        this.setStatus("online");
        if (this.activeChannel) {
          ws.send(
            JSON.stringify({
              event: "pusher:subscribe",
              data: { channel: this.activeChannel }
            })
          );
        }
      };
      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          this.handleInboundRealtimeEvent(message.event, message.data);
        } catch {
        }
      };
      ws.onclose = () => {
        this.socket = null;
        if (navigator.onLine) {
          this.setStatus("online");
          if (!this.reconnectTimer) {
            this.reconnectTimer = window.setTimeout(() => {
              this.reconnectTimer = null;
              this.connectWebSocket();
            }, 1e4);
          }
        } else {
          this.setStatus("offline");
        }
      };
      ws.onerror = () => {
        this.socket = null;
        this.setStatus(navigator.onLine ? "online" : "offline");
      };
      this.socket = ws;
    } catch {
      this.setStatus(navigator.onLine ? "online" : "offline");
    }
  }
  handleInboundRealtimeEvent(eventName, rawData) {
    let payload = {};
    if (typeof rawData === "string") {
      try {
        payload = JSON.parse(rawData);
      } catch {
        payload = { raw: rawData };
      }
    } else if (rawData && typeof rawData === "object") {
      payload = rawData;
    }
    switch (eventName) {
      case "patient_transfer_requested":
      case "patient_transfer_autoaccepted":
      case "patient_transfer_accepted":
      case "patient_transfer_rejected":
        window.dispatchEvent(
          new CustomEvent("hmis:patient-transfer-event", {
            detail: { event: eventName, payload }
          })
        );
        notifyLiveDataChanged({ url: "/tenant/transfers", source: "pusher" });
        break;
      case "patient_queued":
      case "patient_triaged":
      case "patient_consulted":
        window.dispatchEvent(
          new CustomEvent("hmis:patient-queued", { detail: payload })
        );
        notifyLiveDataChanged({ url: "/opd/queue", source: "pusher" });
        break;
      case "order_created":
      case "clinical_order_created":
        window.dispatchEvent(
          new CustomEvent("hmis:clinical-order-created", { detail: payload })
        );
        notifyLiveDataChanged({ url: "/orchestration/orders", source: "pusher" });
        break;
      case "order_updated":
      case "clinical_order_updated":
        window.dispatchEvent(
          new CustomEvent("hmis:clinical-order-updated", { detail: payload })
        );
        notifyLiveDataChanged({ url: "/orchestration/orders", source: "pusher" });
        break;
      default:
        notifyLiveDataChanged({ url: eventName, source: "pusher" });
        break;
    }
    this.lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.broadcastState();
  }
};
var syncEngine = new SyncEngine();

// src/lib/secureTokenStore.ts
var ACCESS_TOKEN_STORAGE_KEY = "hmis_access_token";
var REFRESH_TOKEN_STORAGE_KEY = "hmis_refresh_token";
var accessTokenMemory = null;
var refreshTokenMemory = null;
var initializedPromise = null;
var customAdapter = null;
function isTauriWebview() {
  if (typeof window === "undefined") return false;
  const win = window;
  return Boolean(win.__TAURI_INTERNALS__ || win.__TAURI__);
}
var tauriDefaultAdapter = {
  isAvailable: () => isTauriWebview(),
  async saveRefreshToken(refreshToken) {
    const { invoke: invoke2 } = await Promise.resolve().then(() => (init_core(), core_exports));
    await invoke2("save_secure_tokens", {
      refreshToken,
      accessToken: null
    });
  },
  async loadRefreshToken() {
    const { invoke: invoke2 } = await Promise.resolve().then(() => (init_core(), core_exports));
    const result = await invoke2("load_secure_tokens");
    return typeof result === "string" && result.trim() ? result.trim() : null;
  },
  async clearRefreshToken() {
    const { invoke: invoke2 } = await Promise.resolve().then(() => (init_core(), core_exports));
    await invoke2("clear_secure_tokens");
  }
};
function getAdapter() {
  return customAdapter || tauriDefaultAdapter;
}
function purgeLegacyWebStorageTokens() {
  let hadLegacyAccessToken = false;
  let hadLegacyRefreshToken = false;
  const win = typeof window !== "undefined" ? window : globalThis.window;
  if (!win) return { hadLegacyAccessToken, hadLegacyRefreshToken };
  for (const storeName of ["sessionStorage", "localStorage"]) {
    try {
      const store = win[storeName];
      if (!store) continue;
      if (store.getItem(ACCESS_TOKEN_STORAGE_KEY)) hadLegacyAccessToken = true;
      if (store.getItem(REFRESH_TOKEN_STORAGE_KEY)) hadLegacyRefreshToken = true;
      store.removeItem(ACCESS_TOKEN_STORAGE_KEY);
      store.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    } catch {
    }
  }
  return { hadLegacyAccessToken, hadLegacyRefreshToken };
}
function getInMemoryAccessToken() {
  return accessTokenMemory;
}
function getInMemoryRefreshToken() {
  return refreshTokenMemory;
}
async function persistSecureTokens(tokens) {
  purgeLegacyWebStorageTokens();
  if (tokens.accessToken) {
    accessTokenMemory = tokens.accessToken;
  }
  if (tokens.refreshToken) {
    const adapter = getAdapter();
    if (adapter.isAvailable()) {
      await adapter.saveRefreshToken(tokens.refreshToken);
    }
    refreshTokenMemory = tokens.refreshToken;
  }
}
async function clearSecureTokens() {
  accessTokenMemory = null;
  refreshTokenMemory = null;
  initializedPromise = null;
  purgeLegacyWebStorageTokens();
  const adapter = getAdapter();
  if (adapter.isAvailable()) {
    try {
      await adapter.clearRefreshToken();
    } catch {
    }
  }
}

// src/lib/apiClient.ts
var import_meta2 = {};
function normalizeBaseUrl(value, fallback = "") {
  const first = String(value || "").split(",").map((part) => part.trim()).filter(Boolean)[0] || "";
  const trimmed = first || fallback;
  if (!trimmed) return "";
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    if (url.username || url.password) return fallback;
    return url.toString().replace(/\/+$/, "");
  } catch {
    return fallback;
  }
}
var API_BASE_URL = normalizeBaseUrl(
  import_meta2.env?.VITE_API_BASE_URL,
  "http://localhost:3000"
);
var DEVICE_ID_STORAGE_KEY = "hmis_device_id";
var HMIS_LIVE_REFRESH_EVENT2 = "hmis:live-data-changed";
var HMIS_LIVE_REFRESH_STORAGE_KEY2 = "hmis_live_data_changed_at";
var DEFAULT_REQUEST_TIMEOUT_MS = 3e4;
var SAFE_REQUEST_RETRY_COUNT = 1;
var csrfTokenCache = null;
function notifyLiveDataChanged2(detail = {}) {
  if (typeof window === "undefined") return;
  const payload = {
    ...detail,
    changedAt: String(detail.changedAt || (/* @__PURE__ */ new Date()).toISOString()),
    source: String(detail.source || "desktop")
  };
  window.dispatchEvent(new CustomEvent(HMIS_LIVE_REFRESH_EVENT2, { detail: payload }));
  try {
    window.localStorage.setItem(HMIS_LIVE_REFRESH_STORAGE_KEY2, JSON.stringify(payload));
  } catch {
  }
}
function getAccessToken() {
  purgeLegacyWebStorageTokens();
  return getInMemoryAccessToken();
}
function getRefreshToken() {
  purgeLegacyWebStorageTokens();
  return getInMemoryRefreshToken();
}
async function setTokensAsync(tokens) {
  if (tokens.accessToken || tokens.refreshToken) refreshCircuitOpen = false;
  await persistSecureTokens({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken
  });
  if (tokens.deviceId) {
    try {
      localStorage.setItem(DEVICE_ID_STORAGE_KEY, tokens.deviceId);
    } catch {
    }
  }
}
function clearTokens() {
  void clearSecureTokens();
}
function getDeviceId() {
  const cached = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (cached) return cached;
  const generated = globalThis.crypto?.randomUUID?.() || `device-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
  return generated;
}
async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}
async function getCsrfToken() {
  if (csrfTokenCache) {
    return csrfTokenCache;
  }
  try {
    const response = await fetch(`${API_BASE_URL}/security/csrf-token`, {
      method: "GET",
      credentials: "include"
    });
    const body = await parseJsonSafe(response);
    if (response.ok && typeof body?.csrfToken === "string" && body.csrfToken) {
      csrfTokenCache = body.csrfToken;
      return csrfTokenCache;
    }
  } catch {
  }
  return null;
}
function clearCsrfToken() {
  csrfTokenCache = null;
}
async function isBadCsrfResponse(response) {
  if (response.status !== 403) return false;
  const clone = response.clone();
  const body = await parseJsonSafe(clone);
  const code = String(body?.code || "");
  const message = String(body?.message || body?.error || "");
  return code === "EBADCSRFTOKEN" || /csrf/i.test(message);
}
var refreshInFlight = null;
var refreshCircuitOpen = false;
async function refreshAccessToken() {
  if (refreshInFlight) return refreshInFlight;
  if (refreshCircuitOpen && !getAccessToken() && !getRefreshToken()) {
    return false;
  }
  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken();
    const csrfToken = await getCsrfToken();
    const headers = { "Content-Type": "application/json" };
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
    try {
      const requestRefresh = (includeDeviceId) => fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers,
        credentials: "include",
        // The backend accepts either the rotated token or its secure refresh
        // cookie. Keeping the token optional matches the web client and lets a
        // restored desktop WebView session recover safely.
        body: JSON.stringify({
          ...refreshToken ? { refreshToken } : {},
          ...includeDeviceId ? { deviceId: getDeviceId() } : {}
        })
      });
      let response = await requestRefresh(true);
      if (response.status === 401) {
        response = await requestRefresh(false);
      }
      const body = await parseJsonSafe(response);
      if (!response.ok) {
        clearTokens();
        if (!refreshToken) refreshCircuitOpen = true;
        return false;
      }
      await setTokensAsync(body);
      return true;
    } catch {
      clearTokens();
      if (!refreshToken) refreshCircuitOpen = true;
      return false;
    }
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}
function isAbortError(error) {
  return error instanceof DOMException && error.name === "AbortError";
}
async function fetchWithTimeout(input, init, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const callerSignal = init.signal;
  const abortFromCaller = () => controller.abort(callerSignal?.reason);
  if (callerSignal?.aborted) abortFromCaller();
  else callerSignal?.addEventListener("abort", abortFromCaller, { once: true });
  let timedOut = false;
  const timeout = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (timedOut) {
      throw new Error(`Request timed out after ${timeoutMs}ms`, { cause: error });
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  }
}
async function apiFetch(path, init = {}) {
  const headers = new Headers(init.headers || {});
  const method = (init.method || "GET").toUpperCase();
  const needsCsrf = method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
  if (needsCsrf) {
    const csrfToken = await getCsrfToken();
    if (csrfToken) {
      headers.set("X-CSRF-Token", csrfToken);
    }
  }
  let accessToken = getAccessToken();
  const isAuthRoute = path.startsWith("/auth/") || path.includes("/security/csrf-token");
  if (!accessToken && !isAuthRoute && !refreshCircuitOpen) {
    await refreshAccessToken().catch(() => false);
    accessToken = getAccessToken();
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  const request = (requestHeaders) => fetchWithTimeout(`${API_BASE_URL}${path}`, {
    ...init,
    headers: requestHeaders,
    credentials: "include"
  });
  let first = null;
  try {
    first = await request(headers);
  } catch (error) {
    if (needsCsrf) {
      const bodyStr = typeof init.body === "string" ? init.body : void 0;
      const headersObj = {};
      headers.forEach((val, key) => {
        const lower = key.toLowerCase();
        if (lower === "authorization" || lower === "cookie" || lower === "x-csrf-token") return;
        headersObj[key] = val;
      });
      syncEngine.enqueueMutation(path, method, bodyStr, headersObj);
      return new Response(JSON.stringify({ queued: true, message: "Mutation queued for background synchronization" }), {
        status: 202,
        headers: { "Content-Type": "application/json" }
      });
    }
    if (method === "GET" || method === "HEAD") {
      const cacheKey = `hmis_cache_${path}`;
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          return new Response(cached, {
            status: 200,
            headers: { "Content-Type": "application/json", "X-HMIS-Cache": "hit" }
          });
        }
      } catch {
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json", "X-HMIS-Offline": "true" }
      });
    }
    if (init.signal?.aborted || isAbortError(error)) throw error;
    let lastError = error;
    for (let attempt = 0; attempt < SAFE_REQUEST_RETRY_COUNT; attempt += 1) {
      try {
        first = await request(headers);
        lastError = null;
        break;
      } catch (retryError) {
        lastError = retryError;
      }
    }
    if (lastError) {
      return new Response(JSON.stringify({ success: false, offline: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (first && first.ok && method === "GET") {
    try {
      const clone = first.clone();
      clone.text().then((text) => {
        if (text && text.length < 5e5 && !path.includes("/auth/")) {
          localStorage.setItem(`hmis_cache_${path}`, text);
        }
      }).catch(() => {
      });
    } catch {
    }
  }
  if (needsCsrf && first && await isBadCsrfResponse(first)) {
    clearCsrfToken();
    const retryHeaders2 = new Headers(init.headers || {});
    const csrfToken = await getCsrfToken();
    if (csrfToken) {
      retryHeaders2.set("X-CSRF-Token", csrfToken);
    }
    const token = getAccessToken();
    if (token) {
      retryHeaders2.set("Authorization", `Bearer ${token}`);
    }
    const retry2 = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: retryHeaders2,
      credentials: "include"
    });
    if (retry2.ok) {
      notifyLiveDataChanged2({ method, url: path, source: "desktop" });
    }
    return retry2;
  }
  if (!first || first.status !== 401) {
    if (first && first.ok && needsCsrf) {
      notifyLiveDataChanged2({ method, url: path, source: "desktop" });
    }
    return first ?? new Response(null, { status: 500 });
  }
  const refreshed = await refreshAccessToken();
  if (!refreshed) {
    if (method === "GET") {
      const cacheKey = `hmis_cache_${path}`;
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          return new Response(cached, {
            status: 200,
            headers: { "Content-Type": "application/json", "X-HMIS-Cache": "hit" }
          });
        }
      } catch {
      }
    }
    return first ?? new Response(null, { status: 401 });
  }
  const retryHeaders = new Headers(init.headers || {});
  if (needsCsrf) {
    const csrfToken = await getCsrfToken();
    if (csrfToken) {
      retryHeaders.set("X-CSRF-Token", csrfToken);
    }
  }
  const newAccessToken = getAccessToken();
  if (newAccessToken) {
    retryHeaders.set("Authorization", `Bearer ${newAccessToken}`);
  }
  const retry = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: retryHeaders,
    credentials: "include"
  });
  if (retry.ok && needsCsrf) {
    notifyLiveDataChanged2({ method, url: path, source: "desktop" });
  }
  return retry;
}

// src/lib/api.ts
function sanitizeErrorMessage(status, rawMessage) {
  const msg = String(rawMessage || "").trim();
  if (!msg || /failed to fetch/i.test(msg) || /network\s?error/i.test(msg) || /load failed/i.test(msg)) {
    return "Hospital service is synchronizing. Please check connectivity.";
  }
  if (status === 401 || /status 401/i.test(msg) || /unauthorized/i.test(msg)) {
    return "Session verification in progress. Please re-authenticate if prompted.";
  }
  return msg;
}
var api = {
  get: async (path, options) => {
    let url = path;
    if (options?.params) {
      const sp = new URLSearchParams();
      for (const [k, v] of Object.entries(options.params)) {
        if (v !== void 0 && v !== null && v !== "") {
          sp.append(k, String(v));
        }
      }
      const qs = sp.toString();
      if (qs) url += (url.includes("?") ? "&" : "?") + qs;
    }
    try {
      const res = await apiFetch(url, {
        method: "GET",
        headers: options?.headers
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const safeMsg = sanitizeErrorMessage(res.status, data?.message || data?.error);
        const err = new Error(safeMsg);
        err.response = { status: res.status, data };
        throw err;
      }
      return { data, status: res.status, ok: true };
    } catch (err) {
      if (!err.response) {
        err.message = sanitizeErrorMessage(0, err.message);
      }
      throw err;
    }
  },
  post: async (path, body, options) => {
    try {
      const res = await apiFetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...options?.headers },
        body: body !== void 0 ? JSON.stringify(body) : void 0
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const safeMsg = sanitizeErrorMessage(res.status, data?.message || data?.error);
        const err = new Error(safeMsg);
        err.response = { status: res.status, data };
        throw err;
      }
      return { data, status: res.status, ok: true };
    } catch (err) {
      if (!err.response) {
        err.message = sanitizeErrorMessage(0, err.message);
      }
      throw err;
    }
  },
  patch: async (path, body, options) => {
    try {
      const res = await apiFetch(path, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...options?.headers },
        body: body !== void 0 ? JSON.stringify(body) : void 0
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const safeMsg = sanitizeErrorMessage(res.status, data?.message || data?.error);
        const err = new Error(safeMsg);
        err.response = { status: res.status, data };
        throw err;
      }
      return { data, status: res.status, ok: true };
    } catch (err) {
      if (!err.response) {
        err.message = sanitizeErrorMessage(0, err.message);
      }
      throw err;
    }
  },
  put: async (path, body, options) => {
    try {
      const res = await apiFetch(path, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...options?.headers },
        body: body !== void 0 ? JSON.stringify(body) : void 0
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const safeMsg = sanitizeErrorMessage(res.status, data?.message || data?.error);
        const err = new Error(safeMsg);
        err.response = { status: res.status, data };
        throw err;
      }
      return { data, status: res.status, ok: true };
    } catch (err) {
      if (!err.response) {
        err.message = sanitizeErrorMessage(0, err.message);
      }
      throw err;
    }
  },
  delete: async (path, options) => {
    try {
      const res = await apiFetch(path, {
        method: "DELETE",
        headers: options?.data !== void 0 ? { "Content-Type": "application/json", ...options?.headers } : options?.headers,
        body: options?.data !== void 0 ? JSON.stringify(options.data) : void 0
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const safeMsg = sanitizeErrorMessage(res.status, data?.message || data?.error);
        const err = new Error(safeMsg);
        err.response = { status: res.status, data };
        throw err;
      }
      return { data, status: res.status, ok: true };
    } catch (err) {
      if (!err.response) {
        err.message = sanitizeErrorMessage(0, err.message);
      }
      throw err;
    }
  }
};

// src/components/workspace/ConfirmDialogProvider.tsx
var import_react5 = require("react");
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

// src/views/TelemedicineView.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var useRouter = () => ({ push: (path) => window.dispatchEvent(new CustomEvent("hmis:navigate", { detail: { path } })) });
var unwrapRows = (value) => {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};
var formatDateTime = (value) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Not scheduled";
  return date.toLocaleString(void 0, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
var toDateTimeLocal = (value) => {
  const date = value ? new Date(value) : /* @__PURE__ */ new Date();
  if (!Number.isFinite(date.getTime())) return (/* @__PURE__ */ new Date()).toISOString().slice(0, 16);
  const pad = (input) => String(input).padStart(2, "0");
  return [
    date.getFullYear(),
    "-",
    pad(date.getMonth() + 1),
    "-",
    pad(date.getDate()),
    "T",
    pad(date.getHours()),
    ":",
    pad(date.getMinutes())
  ].join("");
};
var patientLabel = (row) => {
  const patient = row?.patient || {};
  return [patient?.firstName, patient?.middleName, patient?.lastName].filter(Boolean).join(" ").trim() || patient?.fullName || patient?.name || patient?.patientCode || patient?.mrn || row?.patientId || "Unknown patient";
};
var doctorLabel = (row) => {
  const doctor = row?.doctor || {};
  const base = [doctor?.firstName, doctor?.middleName, doctor?.lastName].filter(Boolean).join(" ").trim() || doctor?.fullName || doctor?.name || row?.doctorName || row?.doctorId || "Unassigned doctor";
  return /^dr\.?/i.test(base) ? base : `Dr. ${base}`;
};
var statusLabel = (value) => String(value || "BOOKED").replace(/_/g, " ");
var noticeTone = (message) => {
  const lower = message.toLowerCase();
  if (/(fail|error|cannot|outside|expired|required|blocked|forbidden)/.test(lower)) return "error";
  if (/(warning|partial|delay|wait|only)/.test(lower)) return "warning";
  return "success";
};
function ModalShell({
  modal,
  title,
  subtitle,
  icon,
  children,
  onClose,
  onSubmit,
  saving,
  saveText
}) {
  const tone = modal === "create" ? "blue" : modal === "room" ? "purple" : modal === "consent" ? "orange" : modal === "complete" ? "green" : "blue";
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "module-form-backdrop telemedicine-modal", onClick: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: `module-form-panel telemedicine-modal-panel telemedicine-modal-${tone}`, onClick: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "module-form-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "module-form-heading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "module-form-icon", children: icon }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "module-form-kicker", children: "Telemedicine" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: "module-form-title", children: title })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: onClose, "aria-label": "Close form", className: "module-form-close", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(X, { size: 18 }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("form", { onSubmit, className: "module-form-body telemedicine-modal-body", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "telemedicine-modal-note", children: subtitle }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "module-form-grid telemedicine-modal-grid w-full", children }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("footer", { className: "module-form-footer telemedicine-modal-footer", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: onClose, className: "module-form-cancel", children: "Cancel" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "submit", disabled: saving, className: "module-form-submit", children: saving ? "Saving..." : saveText })
      ] })
    ] })
  ] }) });
}
function Field({
  label,
  hint,
  children,
  span = 1
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: `module-form-field telemedicine-field${span > 1 ? " is-wide" : ""}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
      label,
      " ",
      hint && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { style: { fontWeight: "normal", color: "#64748b" }, children: [
        "(",
        hint,
        ")"
      ] })
    ] }),
    children
  ] });
}
function TelemedicineView() {
  const router = useRouter();
  const [loading, setLoading] = (0, import_react6.useState)(true);
  const [saving, setSaving] = (0, import_react6.useState)("");
  const [notice, setNotice] = (0, import_react6.useState)("");
  const [search, setSearch] = (0, import_react6.useState)("");
  const [statusFilter, setStatusFilter] = (0, import_react6.useState)("ALL");
  const [typeFilter, setTypeFilter] = (0, import_react6.useState)("ALL");
  const [modal, setModal] = (0, import_react6.useState)("");
  const [dashboard, setDashboard] = (0, import_react6.useState)({});
  const [sessions, setSessions] = (0, import_react6.useState)([]);
  const [patients, setPatients] = (0, import_react6.useState)([]);
  const [staff, setStaff] = (0, import_react6.useState)([]);
  const [selectedSessionId, setSelectedSessionId] = (0, import_react6.useState)("");
  const [expandedTable, setExpandedTable] = (0, import_react6.useState)(false);
  const [joinLinks, setJoinLinks] = (0, import_react6.useState)({});
  const [createForm, setCreateForm] = (0, import_react6.useState)({
    patientId: "",
    doctorId: "",
    scheduledAt: toDateTimeLocal(),
    appointmentId: "",
    sessionType: "VIDEO",
    appointmentMode: "VIRTUAL",
    meetingLink: "",
    consultationFee: "0",
    paymentMethod: "CASH",
    chiefComplaint: "",
    notes: ""
  });
  const [roomForm, setRoomForm] = (0, import_react6.useState)({
    sessionId: "",
    appointmentId: "",
    provider: "JITSI",
    roomCode: "",
    roomExpiresAt: toDateTimeLocal(),
    waitingRoom: true
  });
  const [consentForm, setConsentForm] = (0, import_react6.useState)({
    consentCaptured: true,
    consentRecording: false,
    consentVersion: "v1",
    consentNotes: ""
  });
  const [recordingForm, setRecordingForm] = (0, import_react6.useState)({
    recordingUrl: "",
    duration: "0",
    consentRecording: false,
    encryptionKeyRef: ""
  });
  const [connectionForm, setConnectionForm] = (0, import_react6.useState)({
    connectionState: "CONNECTED",
    networkQuality: "GOOD",
    latencyMs: "0",
    packetLossPercent: "0",
    notes: ""
  });
  const [completeForm, setCompleteForm] = (0, import_react6.useState)({
    summary: "",
    chiefComplaint: "",
    medication: "",
    dosage: "",
    frequency: "As directed",
    duration: "As prescribed",
    prescriptionNotes: "",
    prescriptionFulfillment: "HOSPITAL_PHARMACY",
    digitalSignatureRef: "",
    localPharmacyName: "",
    homeDeliveryAddress: "",
    labTestName: "",
    radiologyStudy: "",
    specialistReferral: "",
    admissionRequested: false,
    admissionWardId: "",
    admissionBedId: "",
    admissionDiagnosis: "",
    admissionSource: "TELEMEDICINE",
    billAmount: "0",
    markPaid: false,
    issueSickNote: false
  });
  const [asyncForm, setAsyncForm] = (0, import_react6.useState)({ patientId: "", subject: "", message: "" });
  const [fileForm, setFileForm] = (0, import_react6.useState)({ fileName: "", mimeType: "", sizeBytes: "0", storageReference: "", sha256: "" });
  const [participantForm, setParticipantForm] = (0, import_react6.useState)({ role: "INTERPRETER", participantId: "", authorization: "AUTHENTICATED", joined: true });
  const [followUpForm, setFollowUpForm] = (0, import_react6.useState)({ reviewDate: toDateTimeLocal(new Date(Date.now() + 7 * 864e5).toISOString()), mode: "TELEMEDICINE", departmentId: "", doctorId: "", prerequisites: "" });
  const [emergencyForm, setEmergencyForm] = (0, import_react6.useState)({ disposition: "EMERGENCY_DEPARTMENT", assessment: "", receivingFacility: "" });
  const [chatForm, setChatForm] = (0, import_react6.useState)({ message: "", senderRole: "CLINICIAN", isInternal: false });
  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => current === message ? "" : current), 7e3);
  };
  const load = async () => {
    setLoading(true);
    try {
      const [dashboardRes, sessionsRes, patientsRes, staffRes] = await Promise.all([
        api.get("/telemedicine/dashboard").catch(() => ({ data: {} })),
        api.get("/telemedicine/sessions").catch(() => ({ data: [] })),
        api.get("/patients").catch(() => ({ data: [] })),
        api.get("/staff?role=DOCTOR").catch(() => ({ data: [] }))
      ]);
      const nextSessions = unwrapRows(sessionsRes.data);
      setDashboard(dashboardRes.data || {});
      setSessions(nextSessions);
      setPatients(unwrapRows(patientsRes.data));
      setStaff(unwrapRows(staffRes.data));
      setSelectedSessionId((current) => current || nextSessions[0]?.id || "");
    } catch (error) {
      showNotice(error?.response?.data?.message || "Telemedicine data could not be loaded.");
      setDashboard({});
      setSessions([]);
      setPatients([]);
      setStaff([]);
    } finally {
      setLoading(false);
    }
  };
  (0, import_react6.useEffect)(() => {
    void load();
  }, []);
  useLiveRefresh(load, { intervalMs: 45e3 });
  const selectedSession = sessions.find((row) => row.id === selectedSessionId) || sessions[0] || null;
  (0, import_react6.useEffect)(() => {
    setJoinLinks({});
  }, [selectedSessionId]);
  const filteredSessions = (0, import_react6.useMemo)(() => {
    const query = search.trim().toLowerCase();
    return sessions.filter((row) => {
      if (statusFilter !== "ALL" && String(row?.status || "").toUpperCase() !== statusFilter) return false;
      if (typeFilter !== "ALL" && String(row?.sessionType || "").toUpperCase() !== typeFilter) return false;
      if (!query) return true;
      return `${patientLabel(row)} ${doctorLabel(row)} ${row?.meetingLink || ""} ${row?.status || ""} ${row?.sessionType || ""}`.toLowerCase().includes(query);
    });
  }, [search, sessions, statusFilter, typeFilter]);
  const totals = dashboard?.totals || {};
  const stats = [
    { label: "Today", value: Number(totals.sessionsToday || 0), color: "#0f766e" },
    { label: "Upcoming", value: Number(totals.upcoming || 0), color: "#7c3aed" },
    { label: "In Progress", value: Number(totals.inProgress || 0), color: "#2563eb" },
    { label: "Completed", value: Number(totals.completed || 0), color: "#16a34a" },
    { label: "Chat Messages", value: Number(totals.chatMessages || 0), color: "#f59e0b" },
    { label: "Connectivity Flags", value: Number(totals.connectivityIssues || 0), color: "#dc2626" }
  ];
  const formatPatient = (row) => patientLabel(row);
  const formatDoctor = (row) => doctorLabel(row);
  const formatType = (value) => String(value || "VIDEO").toUpperCase();
  const sessionTypeSummary = selectedSession ? `${formatType(selectedSession.sessionType)} / ${String(selectedSession.appointmentMode || "VIRTUAL").toUpperCase()}` : "No session selected";
  const openModal = (next) => {
    if (!selectedSession && next !== "create") {
      showNotice("Select a session first.");
      return;
    }
    if (next === "room" && selectedSession) {
      setRoomForm({
        sessionId: selectedSession.id,
        appointmentId: selectedSession.appointmentId || "",
        provider: "JITSI",
        roomCode: selectedSession.videoRoomCode || "",
        roomExpiresAt: toDateTimeLocal(selectedSession.roomExpiresAt || selectedSession.scheduledAt),
        waitingRoom: true
      });
    }
    if (next === "consent") {
      setConsentForm({
        consentCaptured: true,
        consentRecording: false,
        consentVersion: "v1",
        consentNotes: ""
      });
    }
    if (next === "recording") {
      setRecordingForm({
        recordingUrl: "",
        duration: "0",
        consentRecording: false,
        encryptionKeyRef: ""
      });
    }
    if (next === "connection") {
      setConnectionForm({
        connectionState: "CONNECTED",
        networkQuality: "GOOD",
        latencyMs: "0",
        packetLossPercent: "0",
        notes: ""
      });
    }
    if (next === "complete") {
      setCompleteForm((current) => ({
        ...current,
        chiefComplaint: selectedSession?.patient?.chiefComplaint || ""
      }));
    }
    if (next === "async") setAsyncForm({ patientId: patients[0]?.id || "", subject: "", message: "" });
    if (next === "file") setFileForm({ fileName: "", mimeType: "", sizeBytes: "0", storageReference: "", sha256: "" });
    if (next === "participant") setParticipantForm({ role: "INTERPRETER", participantId: "", authorization: "AUTHENTICATED", joined: true });
    if (next === "follow-up") setFollowUpForm({ reviewDate: toDateTimeLocal(new Date(Date.now() + 7 * 864e5).toISOString()), mode: "TELEMEDICINE", departmentId: "", doctorId: "", prerequisites: "" });
    if (next === "emergency") setEmergencyForm({ disposition: "EMERGENCY_DEPARTMENT", assessment: "", receivingFacility: "" });
    if (next === "chat") setChatForm({ message: "", senderRole: "CLINICIAN", isInternal: false });
    if (next === "create") {
      setCreateForm({
        patientId: patients[0]?.id || "",
        doctorId: staff[0]?.id || "",
        scheduledAt: toDateTimeLocal(),
        appointmentId: "",
        sessionType: "VIDEO",
        appointmentMode: "VIRTUAL",
        meetingLink: "",
        consultationFee: "0",
        paymentMethod: "CASH",
        chiefComplaint: "",
        notes: ""
      });
    }
    setModal(next);
  };
  const openRoomForSession = (row) => {
    setSelectedSessionId(row.id);
    setRoomForm({
      sessionId: row.id,
      appointmentId: row.appointmentId || "",
      provider: "JITSI",
      roomCode: row.videoRoomCode || "",
      roomExpiresAt: toDateTimeLocal(row.roomExpiresAt || row.scheduledAt),
      waitingRoom: true
    });
    setModal("room");
  };
  const requestJoinLinkForSession = async (row, role) => {
    setSelectedSessionId(row.id);
    setSaving(`join-${role}`);
    try {
      const response = await api.get(`/telemedicine/session/${row.id}/video-join`, {
        params: { participantRole: role }
      });
      const data = response.data || {};
      setJoinLinks((current) => ({ ...current, [role]: data }));
      showNotice(`${role === "doctor" ? "Doctor" : "Patient"} join link generated successfully.`);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Join link could not be generated.");
    } finally {
      setSaving("");
    }
  };
  const reloadAndFocus = async (sessionId) => {
    await load();
    if (sessionId) setSelectedSessionId(sessionId);
  };
  const copyText = async (value, message) => {
    if (!value) return showNotice("Nothing to copy.");
    try {
      await navigator.clipboard.writeText(value);
      showNotice(message);
    } catch {
      showNotice("Unable to copy the link right now.");
    }
  };
  const requestJoinLink = async (role) => {
    if (!selectedSession) return showNotice("Select a session first.");
    setSaving(`join-${role}`);
    try {
      const response = await api.get(`/telemedicine/session/${selectedSession.id}/video-join`, {
        params: { participantRole: role }
      });
      const data = response.data || {};
      setJoinLinks((current) => ({ ...current, [role]: data }));
      showNotice(`${role === "doctor" ? "Doctor" : "Patient"} join link generated successfully.`);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Join link could not be generated.");
    } finally {
      setSaving("");
    }
  };
  const provisionRoomNow = async () => {
    if (!selectedSession) return showNotice("Select a session first.");
    setSaving("room");
    try {
      const response = await api.post(`/telemedicine/session/${selectedSession.id}/video-room`, roomForm);
      const room = response.data || {};
      showNotice(`Video room provisioned with ${String(room.videoProvider || "JITSI")} successfully.`);
      setModal("");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Video room could not be provisioned.");
    } finally {
      setSaving("");
    }
  };
  const saveCreate = async (event) => {
    event.preventDefault();
    setSaving("create");
    try {
      const response = await api.post("/telemedicine/session", createForm);
      const session = response.data || {};
      showNotice("Telemedicine session created. Provision a room to generate secure join links.");
      setModal("");
      await reloadAndFocus(session.id || selectedSessionId);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Telemedicine session could not be created.");
    } finally {
      setSaving("");
    }
  };
  const saveConsent = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("consent");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/consent`, consentForm);
      showNotice("Consent captured and linked to the consultation.");
      setModal("");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Consent could not be saved.");
    } finally {
      setSaving("");
    }
  };
  const saveRecording = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("recording");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/recording`, recordingForm);
      showNotice("Recording linked to the consultation record.");
      setModal("");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Recording could not be saved.");
    } finally {
      setSaving("");
    }
  };
  const saveConnection = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("connection");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/connection-log`, connectionForm);
      showNotice("Connection quality logged for the telemedicine session.");
      setModal("");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Connection log could not be saved.");
    } finally {
      setSaving("");
    }
  };
  const saveCompletion = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("complete");
    try {
      const response = await api.post(`/telemedicine/session/${selectedSession.id}/complete`, completeForm);
      const data = response.data || {};
      showNotice("Telemedicine consultation completed with downstream orders routed.");
      setModal("");
      await reloadAndFocus(data.id || selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Consultation could not be completed.");
    } finally {
      setSaving("");
    }
  };
  const verifyIdentity = async () => {
    if (!selectedSession) return showNotice("Select a session first.");
    setSaving("identity");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/identity`, { verified: true, method: "STAFF_CONFIRMED" });
      showNotice("Patient identity verified and waiting room enabled.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Identity verification could not be completed.");
    } finally {
      setSaving("");
    }
  };
  const startConsultation = async () => {
    if (!selectedSession) return showNotice("Select a session first.");
    setSaving("start");
    try {
      await api.patch(`/telemedicine/session/${selectedSession.id}/status`, { status: "IN_PROGRESS" });
      showNotice("Consultation started.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Consultation could not be started.");
    } finally {
      setSaving("");
    }
  };
  const escalateEmergency = async () => {
    if (!selectedSession) return showNotice("Select a session first.");
    if (!await hmisConfirm("Escalate this patient to emergency care?", { title: "Emergency Escalation", danger: true, confirmLabel: "Escalate Now" })) return;
    setSaving("emergency");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/emergency`, { disposition: "EMERGENCY_DEPARTMENT", assessment: "Emergency identified during telemedicine consultation." });
      showNotice("Emergency escalation recorded. Proceed with clinical handover immediately.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Emergency escalation could not be recorded.");
    } finally {
      setSaving("");
    }
  };
  const requestFollowUp = async () => {
    if (!selectedSession) return showNotice("Select a session first.");
    setSaving("follow-up");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/follow-up`, { reviewDate: new Date(Date.now() + 7 * 864e5).toISOString(), mode: "TELEMEDICINE" });
      showNotice("Follow-up requirement recorded for Appointments.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Follow-up could not be recorded.");
    } finally {
      setSaving("");
    }
  };
  const closeEncounter = async () => {
    if (!selectedSession) return showNotice("Select a session first.");
    setSaving("close");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/close`);
      showNotice("Telemedicine encounter closed and audit trail completed.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Encounter cannot be closed yet.");
    } finally {
      setSaving("");
    }
  };
  const viewAuditEvents = async () => {
    if (!selectedSession) return showNotice("Select a session first.");
    try {
      const response = await api.get(`/telemedicine/session/${selectedSession.id}/events`);
      const events = Array.isArray(response.data) ? response.data : response.data?.data || [];
      showNotice(`${events.length} auditable event${events.length === 1 ? "" : "s"} recorded for this consultation.`);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Audit events could not be loaded.");
    }
  };
  const saveAsyncRequest = async (event) => {
    event.preventDefault();
    setSaving("async");
    try {
      await api.post("/telemedicine/async", asyncForm);
      setModal("");
      showNotice("Asynchronous consultation submitted for clinical review.");
    } catch (error) {
      showNotice(error?.response?.data?.message || "Asynchronous consultation could not be submitted.");
    } finally {
      setSaving("");
    }
  };
  const saveFile = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("file");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/files`, fileForm);
      setModal("");
      showNotice("File metadata linked to the encounter and queued for scanning.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "File could not be linked.");
    } finally {
      setSaving("");
    }
  };
  const saveParticipant = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("participant");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/participant`, participantForm);
      setModal("");
      showNotice("Participant event recorded.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Participant event could not be recorded.");
    } finally {
      setSaving("");
    }
  };
  const saveFollowUp = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("follow-up");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/follow-up`, { ...followUpForm, prerequisites: followUpForm.prerequisites.split(",").map((item) => item.trim()).filter(Boolean) });
      setModal("");
      showNotice("Follow-up requirement routed to Appointments.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Follow-up could not be saved.");
    } finally {
      setSaving("");
    }
  };
  const saveEmergency = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("emergency");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/emergency`, emergencyForm);
      setModal("");
      showNotice("Emergency escalation and handover record created.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Emergency escalation could not be saved.");
    } finally {
      setSaving("");
    }
  };
  const saveChat = async (event) => {
    event.preventDefault();
    if (!selectedSession) return;
    setSaving("chat");
    try {
      await api.post(`/telemedicine/session/${selectedSession.id}/chat`, chatForm);
      setModal("");
      showNotice("Secure consultation message sent.");
      await reloadAndFocus(selectedSession.id);
    } catch (error) {
      showNotice(error?.response?.data?.message || "Message could not be sent.");
    } finally {
      setSaving("");
    }
  };
  const selectedSessionJoinLink = selectedSession?.meetingLink || "";
  const selectedJoinDoctor = joinLinks.doctor?.joinUrl || "";
  const selectedJoinPatient = joinLinks.patient?.joinUrl || "";
  const selectedSessionOrderSummary = (0, import_react6.useMemo)(() => {
    if (!selectedSession) return [];
    return [
      { label: "Consent", value: selectedSession.consentCaptured ? "Captured" : "Pending" },
      { label: "Recording", value: selectedSession.recordingCount || 0 },
      { label: "Chats", value: selectedSession.chatMessageCount || 0 },
      { label: "Connections", value: selectedSession.connectionEventCount || 0 },
      { label: "Issues", value: selectedSession.connectivityIssueCount || 0 },
      { label: "Revenue", value: `KES ${Number(selectedSession.consultationFee || 0).toLocaleString()}` }
    ];
  }, [selectedSession]);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `nursing-view telemedicine-view${expandedTable ? " telemedicine-table-expanded" : ""}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mx-auto flex w-full max-w-[1700px] flex-col gap-4", children: [
      notice ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `hr-toast telemedicine-toast ${noticeTone(notice)}`, role: "status", "aria-live": "polite", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "telemedicine-toast-icon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CircleCheck, { size: 16 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-toast-copy", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: noticeTone(notice) === "error" ? "Error" : noticeTone(notice) === "warning" ? "Warning" : "Success" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: notice })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => setNotice(""), "aria-label": "Dismiss notification", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(X, { size: 14 }) })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "pv-header", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-title-block", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "telemedicine-title-mark", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size: 22 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "pv-kicker", children: "REMOTE CARE DELIVERY" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: "pv-title", children: "Telemedicine" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "pv-subtitle", children: "Secure virtual consultations, governed prescriptions, and remote orders connected to the hospital workflow." })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nursing-header-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              type: "button",
              className: "telemedicine-toolbar-btn is-refresh",
              onClick: () => void load(),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RefreshCw, { size: 15 }),
                " Refresh"
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              type: "button",
              className: "telemedicine-toolbar-btn is-primary",
              onClick: () => openModal("create"),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Plus, { size: 15 }),
                " New Session"
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              type: "button",
              className: "telemedicine-toolbar-btn is-info",
              onClick: () => openModal("room"),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size: 15 }),
                " Provision Room"
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-warning", onClick: () => openModal("complete"), children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ClipboardCheck, { size: 15 }),
            " Complete Consultation"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-neutral", onClick: () => openModal("async"), children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FilePenLine, { size: 15 }),
            " Async Review"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "pv-stats nursing-stats-grid", children: stats.map((stat) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: "pv-stat-card text-left transition hover:-translate-y-0.5 hover:shadow-lg",
          style: { borderLeft: `4px solid ${stat.color}` },
          onClick: () => {
            if (stat.label === "Upcoming") setStatusFilter("BOOKED");
            if (stat.label === "In Progress") setStatusFilter("IN_PROGRESS");
            if (stat.label === "Completed") setStatusFilter("COMPLETED");
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex flex-1 flex-col justify-between", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "pv-stat-label", children: stat.label }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "pv-stat-value", children: typeof stat.value === "number" ? stat.value.toLocaleString() : stat.value })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "flex items-center", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "rounded-2xl p-2.5 text-white", style: { background: stat.color }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Stethoscope, { size: 16 }) }) })
          ]
        },
        stat.label
      )) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nursing-layout telemedicine-layout", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nursing-worklist telemedicine-worklist", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "pv-search-bar telemedicine-filterbar", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "pv-search-wrap", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "input",
                {
                  value: search,
                  onChange: (event) => setSearch(event.target.value),
                  placeholder: "Search patient, doctor, room link, status...",
                  className: "pv-search"
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "select",
              {
                value: statusFilter,
                onChange: (event) => setStatusFilter(event.target.value),
                className: "rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-sky-500",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "ALL", children: "All statuses" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "BOOKED", children: "Booked" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "CONFIRMED", children: "Confirmed" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "IN_PROGRESS", children: "In progress" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "COMPLETED", children: "Completed" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "MISSED", children: "Missed" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "CANCELLED", children: "Cancelled" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "select",
              {
                value: typeFilter,
                onChange: (event) => setTypeFilter(event.target.value),
                className: "rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-sky-500",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "ALL", children: "All types" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "VIDEO", children: "Video" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "AUDIO", children: "Audio" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "CHAT", children: "Chat" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `pv-table-wrap telemedicine-table-wrap${expandedTable ? " is-expanded" : ""}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-table-toolbar", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "Telemedicine session worklist" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => setExpandedTable((current) => !current), "aria-label": expandedTable ? "Collapse session table" : "Expand session table", title: expandedTable ? "Collapse table" : "Expand table", children: expandedTable ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Minimize2, { size: 16 }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Maximize2, { size: 16 }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("table", { className: "pv-table telemedicine-table", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Patient" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Doctor" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Scheduled" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Room" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Type" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Fee" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Status" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Source" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { children: "Actions" })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("tbody", { children: loading ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { colSpan: 9, className: "pv-empty", children: "Loading telemedicine sessions..." }) }) : filteredSessions.length > 0 ? filteredSessions.map((row) => {
                const selected = row.id === selectedSession?.id;
                const joinLinkAvailable = Boolean(row.meetingLink);
                return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                  "tr",
                  {
                    onClick: () => setSelectedSessionId(row.id),
                    className: selected ? "selected" : "",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("td", { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: formatPatient(row) }),
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: row?.patient?.patientCode || row?.patient?.mrn || row?.patientId || "No MRN" })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { children: formatDoctor(row) }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { children: formatDateTime(row.scheduledAt) }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { children: row.videoRoomCode || "Pending room" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { children: String(row.sessionType || "VIDEO").toUpperCase() }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { children: Number(row.consultationFee || 0).toLocaleString() }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `telemedicine-status status-${String(row.status || "BOOKED").toLowerCase().replace(/_/g, "-")}`, children: statusLabel(row.status) }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { children: String(row.appointmentMode || "VIRTUAL").toUpperCase() }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("td", { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center justify-end gap-2", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                            "button",
                            {
                              type: "button",
                              onClick: (event) => {
                                event.stopPropagation();
                                openRoomForSession(row);
                              },
                              className: "telemedicine-toolbar-btn is-info px-3 py-2 text-[11px]",
                              children: [
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size: 14, className: "mr-1 inline-block" }),
                                "Room"
                              ]
                            }
                          ),
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                            "button",
                            {
                              type: "button",
                              onClick: (event) => {
                                event.stopPropagation();
                                void requestJoinLinkForSession(row, "doctor");
                              },
                              className: "telemedicine-toolbar-btn is-primary px-3 py-2 text-[11px]",
                              children: [
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Link2, { size: 14, className: "mr-1 inline-block" }),
                                "Join"
                              ]
                            }
                          ),
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                            "button",
                            {
                              type: "button",
                              onClick: (event) => {
                                event.stopPropagation();
                                setSelectedSessionId(row.id);
                              },
                              className: "telemedicine-toolbar-btn is-neutral px-3 py-2 text-[11px]",
                              children: [
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ExternalLink, { size: 14, className: "mr-1 inline-block" }),
                                "View"
                              ]
                            }
                          )
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "mt-2 text-right text-[11px] text-slate-400", children: joinLinkAvailable ? "Room ready" : "Secure room pending" })
                      ] })
                    ]
                  },
                  row.id
                );
              }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { colSpan: 9, className: "pv-empty", children: "No telemedicine sessions found." }) }) })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nursing-care-panel telemedicine-case-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nursing-care-header telemedicine-case-header", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Selected session" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: selectedSession ? formatPatient(selectedSession) : "No session selected" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: selectedSession ? `With ${formatDoctor(selectedSession)} | ${formatDateTime(selectedSession.scheduledAt)}` : "Pick a session to manage the virtual consultation." }),
            selectedSession ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "telemedicine-session-pill", children: statusLabel(selectedSession.status) }) : null
          ] }),
          selectedSession ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-case-body", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-toolbar", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-neutral", onClick: () => void verifyIdentity(), disabled: saving === "identity", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ShieldCheck, { size: 15 }),
                " Verify Identity"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-success", onClick: () => void startConsultation(), disabled: saving === "start", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size: 15 }),
                " Start"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-primary", onClick: () => void requestJoinLink("doctor"), disabled: saving === "join-doctor", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Link2, { size: 15 }),
                " Doctor Link"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-info", onClick: () => void requestJoinLink("patient"), disabled: saving === "join-patient", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Link2, { size: 15 }),
                " Patient Link"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-warning", onClick: () => openModal("complete"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ClipboardCheck, { size: 15 }),
                " Complete"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn", onClick: () => openModal("room"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size: 15 }),
                " Room"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn", onClick: () => openModal("consent"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FilePenLine, { size: 15 }),
                " Consent"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn", onClick: () => openModal("recording"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Mic, { size: 15 }),
                " Recording"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn", onClick: () => openModal("connection"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ShieldCheck, { size: 15 }),
                " Connection"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-danger", onClick: () => openModal("emergency"), disabled: saving === "emergency", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Stethoscope, { size: 15 }),
                " Emergency"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-success", onClick: () => openModal("follow-up"), disabled: saving === "follow-up", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RefreshCw, { size: 15 }),
                " Follow-up"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-neutral", onClick: () => void closeEncounter(), disabled: saving === "close", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CircleCheck, { size: 15 }),
                " Close"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-neutral", onClick: () => openModal("participant"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ShieldCheck, { size: 15 }),
                " Participant"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-info", onClick: () => openModal("file"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ExternalLink, { size: 15 }),
                " File"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-primary", onClick: () => openModal("chat"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ClipboardCheck, { size: 15 }),
                " Message"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "telemedicine-toolbar-btn is-neutral", onClick: () => void viewAuditEvents(), children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FilePenLine, { size: 15 }),
                " Audit"
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "telemedicine-summary-grid", children: selectedSessionOrderSummary.map((item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "pv-stat-card telemedicine-mini-card", style: { borderLeftColor: item.label === "Issues" ? "#dc2626" : item.label === "Revenue" ? "#0f766e" : "#2563eb" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "pv-stat-label", children: item.label }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "pv-stat-value", children: item.value })
            ] }, item.label)) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-info-grid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-info-card", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "telemedicine-info-kicker", children: "Video room" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { children: selectedSession.meetingLink ? "Secure room provisioned" : "Room not yet provisioned" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "Join links are only active during the consultation window and expire after the appointment." }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-link-grid", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-link-row", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Doctor" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: joinLinks.doctor?.joinUrl || selectedSessionJoinLink || "Generate a doctor join link" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-link-actions", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void requestJoinLink("doctor"), className: "telemedicine-link-btn", children: "Generate" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => copyText(joinLinks.doctor?.joinUrl || selectedSessionJoinLink, "Doctor join link copied to clipboard."), className: "telemedicine-link-icon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Copy, { size: 14 }) })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-link-row", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Patient" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: joinLinks.patient?.joinUrl || "Generate a patient join link" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-link-actions", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void requestJoinLink("patient"), className: "telemedicine-link-btn", children: "Generate" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => copyText(joinLinks.patient?.joinUrl || "", "Patient join link copied to clipboard."), className: "telemedicine-link-icon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Copy, { size: 14 }) })
                    ] })
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-info-card", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "telemedicine-info-kicker", children: "Session summary" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-summary-list", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Appointment mode" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: sessionTypeSummary })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Consultation fee" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("strong", { children: [
                      "KES ",
                      Number(selectedSession.consultationFee || 0).toLocaleString()
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Payment method" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: selectedSession.paymentMethod || "CASH" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Status" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: statusLabel(selectedSession.status) })
                  ] })
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-bottom-grid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-info-card", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "telemedicine-info-kicker", children: "Digital prescription" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "The completion workflow can issue a digitally signed prescription and route it to the pharmacy, local pharmacy, or home delivery." }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-summary-list", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Medication" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: completeForm.medication || "Not entered yet" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Fulfilment" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: completeForm.prescriptionFulfillment.replace(/_/g, " ") })
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-info-card", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "telemedicine-info-kicker", children: "Remote orders" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "Lab, radiology, specialist referrals, and admission requests route from the completed consultation into the wider HMIS." }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-summary-list", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Lab order" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: completeForm.labTestName || "None" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Radiology order" }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: completeForm.radiologyStudy || "None" })
                  ] })
                ] })
              ] })
            ] })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "telemedicine-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "telemedicine-empty-icon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size: 26 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { children: "No telemedicine session selected" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "Select a session from the worklist or create a new consultation to start a secure virtual visit." })
          ] })
        ] })
      ] })
    ] }),
    modal === "create" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      ModalShell,
      {
        modal: "create",
        title: "New Telemedicine Session",
        subtitle: "Create a secure virtual consultation and route it back into the HMIS workflow.",
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size: 20 }),
        onClose: () => setModal(""),
        onSubmit: saveCreate,
        saving: saving === "create",
        saveText: "Create Session",
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid w-full gap-4 md:col-span-2 md:grid-cols-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Patient", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: createForm.patientId,
              onChange: (event) => setCreateForm((current) => ({ ...current, patientId: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "Select patient" }),
                patients.map((patient) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("option", { value: patient.id, children: [
                  formatPatient(patient),
                  " ",
                  patient.patientCode || patient.mrn ? `(${patient.patientCode || patient.mrn})` : ""
                ] }, patient.id))
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Doctor", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: createForm.doctorId,
              onChange: (event) => setCreateForm((current) => ({ ...current, doctorId: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "Select doctor" }),
                staff.map((person) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("option", { value: person.id, children: [
                  formatDoctor(person),
                  " ",
                  person.specialization ? `(${person.specialization})` : ""
                ] }, person.id))
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Scheduled At", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              type: "datetime-local",
              value: createForm.scheduledAt,
              onChange: (event) => setCreateForm((current) => ({ ...current, scheduledAt: event.target.value }))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Appointment ID", hint: "Optional. If entered, it seeds the secure room code.", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              value: createForm.appointmentId,
              onChange: (event) => setCreateForm((current) => ({ ...current, appointmentId: event.target.value })),
              placeholder: "APPT-0001"
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Session Type", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: createForm.sessionType,
              onChange: (event) => setCreateForm((current) => ({ ...current, sessionType: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "VIDEO", children: "Video" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "AUDIO", children: "Audio" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "CHAT", children: "Chat" })
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Appointment Mode", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: createForm.appointmentMode,
              onChange: (event) => setCreateForm((current) => ({ ...current, appointmentMode: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "VIRTUAL", children: "Virtual" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "FOLLOW_UP", children: "Follow-up" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "REMOTE", children: "Remote consult" })
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Consultation Fee", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              type: "number",
              min: "0",
              value: createForm.consultationFee,
              onChange: (event) => setCreateForm((current) => ({ ...current, consultationFee: event.target.value }))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Payment Method", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: createForm.paymentMethod,
              onChange: (event) => setCreateForm((current) => ({ ...current, paymentMethod: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "CASH", children: "Cash" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "INSURANCE", children: "Insurance" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "MOBILE MONEY", children: "Mobile Money" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "WAIVED", children: "Waived" })
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Meeting Link", span: 2, hint: "Optional custom link. If empty, the backend can provision a Jitsi/Daily room automatically.", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              value: createForm.meetingLink,
              onChange: (event) => setCreateForm((current) => ({ ...current, meetingLink: event.target.value })),
              placeholder: "https://meet.jit.si/..."
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Chief Complaint", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "textarea",
            {
              rows: 3,
              value: createForm.chiefComplaint,
              onChange: (event) => setCreateForm((current) => ({ ...current, chiefComplaint: event.target.value })),
              placeholder: "Reason for the telemedicine visit"
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Notes", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "textarea",
            {
              rows: 3,
              value: createForm.notes,
              onChange: (event) => setCreateForm((current) => ({ ...current, notes: event.target.value })),
              placeholder: "Session notes, follow-up instructions, and anything relevant"
            }
          ) })
        ] })
      }
    ) : null,
    modal === "room" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      ModalShell,
      {
        modal: "room",
        title: "Provision Secure Video Room",
        subtitle: "Generate a room that is tied to the consultation and produces time-limited patient and doctor join links.",
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size: 20 }),
        onClose: () => setModal(""),
        onSubmit: (event) => {
          event.preventDefault();
          void provisionRoomNow();
        },
        saving: saving === "room",
        saveText: "Provision Room",
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid w-full gap-4 md:col-span-2 md:grid-cols-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Session", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: roomForm.sessionId,
              onChange: (event) => setRoomForm((current) => ({ ...current, sessionId: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "Select session" }),
                sessions.map((row) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("option", { value: row.id, children: [
                  formatPatient(row),
                  " \u2022 ",
                  formatDateTime(row.scheduledAt)
                ] }, row.id))
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Appointment ID", hint: "Used to seed the room code when available.", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              value: roomForm.appointmentId,
              onChange: (event) => setRoomForm((current) => ({ ...current, appointmentId: event.target.value })),
              placeholder: "APPT-0001"
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Provider", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: roomForm.provider,
              onChange: (event) => setRoomForm((current) => ({ ...current, provider: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "JITSI", children: "Jitsi" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "DAILY", children: "Daily" })
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Room Code", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              value: roomForm.roomCode,
              onChange: (event) => setRoomForm((current) => ({ ...current, roomCode: event.target.value })),
              placeholder: "leave blank to auto-generate"
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Room Expires At", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              type: "datetime-local",
              value: roomForm.roomExpiresAt,
              onChange: (event) => setRoomForm((current) => ({ ...current, roomExpiresAt: event.target.value }))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "module-form-field telemedicine-field telemedicine-check is-wide", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "input",
              {
                type: "checkbox",
                checked: roomForm.waitingRoom,
                onChange: (event) => setRoomForm((current) => ({ ...current, waitingRoom: event.target.checked }))
              }
            ),
            "Enable waiting room and controlled admission into the call"
          ] })
        ] })
      }
    ) : null,
    modal === "consent" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      ModalShell,
      {
        modal: "consent",
        title: "Capture Consent",
        subtitle: "Document consent for the consultation and optional recording.",
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FilePenLine, { size: 20 }),
        onClose: () => setModal(""),
        onSubmit: saveConsent,
        saving: saving === "consent",
        saveText: "Save Consent",
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid w-full gap-4 md:col-span-2 md:grid-cols-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "module-form-field telemedicine-field telemedicine-check", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "input",
              {
                type: "checkbox",
                checked: consentForm.consentCaptured,
                onChange: (event) => setConsentForm((current) => ({ ...current, consentCaptured: event.target.checked }))
              }
            ),
            "Consent captured"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "module-form-field telemedicine-field telemedicine-check", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "input",
              {
                type: "checkbox",
                checked: consentForm.consentRecording,
                onChange: (event) => setConsentForm((current) => ({ ...current, consentRecording: event.target.checked }))
              }
            ),
            "Recording consent given"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Consent Version", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              value: consentForm.consentVersion,
              onChange: (event) => setConsentForm((current) => ({ ...current, consentVersion: event.target.value }))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Consent Notes", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "textarea",
            {
              rows: 4,
              value: consentForm.consentNotes,
              onChange: (event) => setConsentForm((current) => ({ ...current, consentNotes: event.target.value })),
              placeholder: "Document what the patient agreed to, and any special remarks."
            }
          ) })
        ] })
      }
    ) : null,
    modal === "recording" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      ModalShell,
      {
        modal: "recording",
        title: "Attach Recording",
        subtitle: "Save the recording URL and record whether consent was captured for the recording itself.",
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Mic, { size: 20 }),
        onClose: () => setModal(""),
        onSubmit: saveRecording,
        saving: saving === "recording",
        saveText: "Save Recording",
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid w-full gap-4 md:col-span-2 md:grid-cols-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Recording URL", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              value: recordingForm.recordingUrl,
              onChange: (event) => setRecordingForm((current) => ({ ...current, recordingUrl: event.target.value })),
              placeholder: "https://..."
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Duration (seconds)", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              type: "number",
              min: "0",
              value: recordingForm.duration,
              onChange: (event) => setRecordingForm((current) => ({ ...current, duration: event.target.value }))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Encryption Key Ref", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              value: recordingForm.encryptionKeyRef,
              onChange: (event) => setRecordingForm((current) => ({ ...current, encryptionKeyRef: event.target.value })),
              placeholder: "PKI / storage reference"
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "module-form-field telemedicine-field telemedicine-check", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "input",
              {
                type: "checkbox",
                checked: recordingForm.consentRecording,
                onChange: (event) => setRecordingForm((current) => ({ ...current, consentRecording: event.target.checked }))
              }
            ),
            "Recording consent documented"
          ] })
        ] })
      }
    ) : null,
    modal === "connection" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      ModalShell,
      {
        modal: "connection",
        title: "Log Connection Quality",
        subtitle: "Record the state of the browser connection, latency, packet loss, and any quality concerns.",
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ShieldCheck, { size: 20 }),
        onClose: () => setModal(""),
        onSubmit: saveConnection,
        saving: saving === "connection",
        saveText: "Save Log",
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid w-full gap-4 md:col-span-2 md:grid-cols-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Connection State", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: connectionForm.connectionState,
              onChange: (event) => setConnectionForm((current) => ({ ...current, connectionState: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "CONNECTED", children: "Connected" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "STABLE", children: "Stable" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "UNSTABLE", children: "Unstable" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "DISCONNECTED", children: "Disconnected" })
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Network Quality", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "select",
            {
              value: connectionForm.networkQuality,
              onChange: (event) => setConnectionForm((current) => ({ ...current, networkQuality: event.target.value })),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "GOOD", children: "Good" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "FAIR", children: "Fair" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "POOR", children: "Poor" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "LOW", children: "Low" })
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Latency (ms)", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              type: "number",
              min: "0",
              value: connectionForm.latencyMs,
              onChange: (event) => setConnectionForm((current) => ({ ...current, latencyMs: event.target.value }))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Packet Loss (%)", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              type: "number",
              min: "0",
              value: connectionForm.packetLossPercent,
              onChange: (event) => setConnectionForm((current) => ({ ...current, packetLossPercent: event.target.value }))
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Notes", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "textarea",
            {
              rows: 4,
              value: connectionForm.notes,
              onChange: (event) => setConnectionForm((current) => ({ ...current, notes: event.target.value })),
              placeholder: "Describe any audio/video issues or mitigation performed."
            }
          ) })
        ] })
      }
    ) : null,
    modal === "complete" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      ModalShell,
      {
        modal: "complete",
        title: "Complete Consultation",
        subtitle: "Finalize the telemedicine encounter, issue the digital prescription, and route lab, radiology, referral, and admission orders.",
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ClipboardCheck, { size: 20 }),
        onClose: () => setModal(""),
        onSubmit: saveCompletion,
        saving: saving === "complete",
        saveText: "Complete Visit",
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid w-full gap-4 md:col-span-2 md:grid-cols-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Consultation Summary", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "textarea",
            {
              rows: 3,
              value: completeForm.summary,
              onChange: (event) => setCompleteForm((current) => ({ ...current, summary: event.target.value })),
              placeholder: "Clinical summary, plan, and advice"
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Chief Complaint", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              value: completeForm.chiefComplaint,
              onChange: (event) => setCompleteForm((current) => ({ ...current, chiefComplaint: event.target.value })),
              placeholder: "Reason for consultation"
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "md:col-span-2 grid gap-4 rounded-3xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "rounded-2xl bg-white p-4", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-sm font-semibold text-slate-900", children: "Digital Prescription" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mt-4 grid gap-4", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Medication", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.medication,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, medication: event.target.value })),
                    placeholder: "Drug name"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Dosage", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.dosage,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, dosage: event.target.value })),
                    placeholder: "500 mg"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Frequency", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.frequency,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, frequency: event.target.value })),
                    placeholder: "Twice daily"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Duration", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.duration,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, duration: event.target.value })),
                    placeholder: "5 days"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Fulfilment Option", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                  "select",
                  {
                    value: completeForm.prescriptionFulfillment,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, prescriptionFulfillment: event.target.value })),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "HOSPITAL_PHARMACY", children: "Hospital pharmacy" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "LOCAL_PHARMACY", children: "Specified local pharmacy" }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "HOME_DELIVERY", children: "Home delivery" })
                    ]
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Digital Signature / PKI Ref", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.digitalSignatureRef,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, digitalSignatureRef: event.target.value })),
                    placeholder: "PKI certificate or signing reference"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Local Pharmacy Name", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.localPharmacyName,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, localPharmacyName: event.target.value })),
                    placeholder: "If applicable"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Home Delivery Address", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.homeDeliveryAddress,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, homeDeliveryAddress: event.target.value })),
                    placeholder: "If applicable"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Prescription Notes", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "textarea",
                  {
                    rows: 3,
                    value: completeForm.prescriptionNotes,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, prescriptionNotes: event.target.value })),
                    placeholder: "Additional instructions for pharmacy / patient"
                  }
                ) })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "rounded-2xl bg-white p-4", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-sm font-semibold text-slate-900", children: "Remote Orders & Follow-up" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mt-4 grid gap-4", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Lab Test Name", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.labTestName,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, labTestName: event.target.value })),
                    placeholder: "CBC, HbA1c, etc."
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Radiology Study", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.radiologyStudy,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, radiologyStudy: event.target.value })),
                    placeholder: "Chest X-ray, CT, Ultrasound..."
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Specialist Referral", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.specialistReferral,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, specialistReferral: event.target.value })),
                    placeholder: "Specialist clinic or external hospital"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "module-form-field telemedicine-field telemedicine-check", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    "input",
                    {
                      type: "checkbox",
                      checked: completeForm.admissionRequested,
                      onChange: (event) => setCompleteForm((current) => ({ ...current, admissionRequested: event.target.checked }))
                    }
                  ),
                  "Admission requested"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid gap-4 md:grid-cols-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Admission Ward", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    "input",
                    {
                      value: completeForm.admissionWardId,
                      onChange: (event) => setCompleteForm((current) => ({ ...current, admissionWardId: event.target.value })),
                      placeholder: "Ward ID"
                    }
                  ) }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Admission Bed", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    "input",
                    {
                      value: completeForm.admissionBedId,
                      onChange: (event) => setCompleteForm((current) => ({ ...current, admissionBedId: event.target.value })),
                      placeholder: "Bed ID"
                    }
                  ) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Admission Diagnosis", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.admissionDiagnosis,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, admissionDiagnosis: event.target.value })),
                    placeholder: "Admission diagnosis / reason"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Admission Source", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    value: completeForm.admissionSource,
                    onChange: (event) => setCompleteForm((current) => ({ ...current, admissionSource: event.target.value })),
                    placeholder: "TELEMEDICINE"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid gap-4 md:grid-cols-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Bill Amount", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    "input",
                    {
                      type: "number",
                      min: "0",
                      value: completeForm.billAmount,
                      onChange: (event) => setCompleteForm((current) => ({ ...current, billAmount: event.target.value }))
                    }
                  ) }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "mt-7 module-form-field telemedicine-field telemedicine-check", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                      "input",
                      {
                        type: "checkbox",
                        checked: completeForm.markPaid,
                        onChange: (event) => setCompleteForm((current) => ({ ...current, markPaid: event.target.checked }))
                      }
                    ),
                    "Mark invoice paid"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "module-form-field telemedicine-field telemedicine-check is-wide", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    "input",
                    {
                      type: "checkbox",
                      checked: completeForm.issueSickNote,
                      onChange: (event) => setCompleteForm((current) => ({ ...current, issueSickNote: event.target.checked }))
                    }
                  ),
                  "Issue sick note"
                ] })
              ] })
            ] })
          ] })
        ] })
      }
    ) : null,
    modal === "async" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(ModalShell, { modal: "async", title: "Asynchronous Consultation", subtitle: "Submit a secure store-and-forward request for clinical triage and signed response.", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FilePenLine, { size: 20 }), onClose: () => setModal(""), onSubmit: saveAsyncRequest, saving: saving === "async", saveText: "Submit Request", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Patient", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { required: true, value: asyncForm.patientId, onChange: (event) => setAsyncForm((current) => ({ ...current, patientId: event.target.value })), children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "Select patient" }),
        patients.map((patient) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: patient.id, children: formatPatient(patient) }, patient.id))
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Subject", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { required: true, value: asyncForm.subject, onChange: (event) => setAsyncForm((current) => ({ ...current, subject: event.target.value })), placeholder: "Clinical question or reason" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Clinical message", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { required: true, rows: 5, value: asyncForm.message, onChange: (event) => setAsyncForm((current) => ({ ...current, message: event.target.value })), placeholder: "Describe symptoms, history, and requested review..." }) })
    ] }) : null,
    modal === "file" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(ModalShell, { modal: "file", title: "Secure File Exchange", subtitle: "Link a patient-provided report or image to this encounter. Files remain pending malware scan until cleared by Document Management.", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ExternalLink, { size: 20 }), onClose: () => setModal(""), onSubmit: saveFile, saving: saving === "file", saveText: "Link File", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Choose file", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { required: true, type: "file", accept: "application/pdf,image/jpeg,image/png,image/webp,text/plain", onChange: (event) => {
        const file = event.target.files?.[0];
        if (file) setFileForm((current) => ({ ...current, fileName: file.name, mimeType: file.type, sizeBytes: String(file.size) }));
      } }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Storage reference", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { required: true, value: fileForm.storageReference, onChange: (event) => setFileForm((current) => ({ ...current, storageReference: event.target.value })), placeholder: "Document storage reference or uploaded URL" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "SHA-256 (optional)", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { value: fileForm.sha256, onChange: (event) => setFileForm((current) => ({ ...current, sha256: event.target.value })), placeholder: "Integrity hash" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Selected file", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { readOnly: true, value: fileForm.fileName ? `${fileForm.fileName} (${fileForm.sizeBytes} bytes)` : "No file selected" }) })
    ] }) : null,
    modal === "participant" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(ModalShell, { modal: "participant", title: "Manage Participant", subtitle: "Record an authorized interpreter, guardian, caregiver, nurse, or specialist joining or leaving the consultation.", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ShieldCheck, { size: 20 }), onClose: () => setModal(""), onSubmit: saveParticipant, saving: saving === "participant", saveText: "Record Participant", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Role", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { value: participantForm.role, onChange: (event) => setParticipantForm((current) => ({ ...current, role: event.target.value })), children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "INTERPRETER" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "GUARDIAN" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "CAREGIVER" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "NURSE" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "CLINICIAN" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "PATIENT" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Participant ID", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { value: participantForm.participantId, onChange: (event) => setParticipantForm((current) => ({ ...current, participantId: event.target.value })), placeholder: "User or patient ID" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Authorization", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { required: true, value: participantForm.authorization, onChange: (event) => setParticipantForm((current) => ({ ...current, authorization: event.target.value })), placeholder: "Consent / authorization reference" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "module-form-field telemedicine-field telemedicine-check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { type: "checkbox", checked: participantForm.joined, onChange: (event) => setParticipantForm((current) => ({ ...current, joined: event.target.checked })) }),
        " Participant joined (untick to record leave)"
      ] })
    ] }) : null,
    modal === "follow-up" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(ModalShell, { modal: "follow-up", title: "Request Follow-up", subtitle: "Create a governed follow-up requirement for the Appointments module.", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RefreshCw, { size: 20 }), onClose: () => setModal(""), onSubmit: saveFollowUp, saving: saving === "follow-up", saveText: "Request Follow-up", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Review date", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { required: true, type: "datetime-local", value: followUpForm.reviewDate, onChange: (event) => setFollowUpForm((current) => ({ ...current, reviewDate: event.target.value })) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Care mode", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { value: followUpForm.mode, onChange: (event) => setFollowUpForm((current) => ({ ...current, mode: event.target.value })), children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "TELEMEDICINE" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "PHYSICAL" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "AUDIO" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Department ID", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { value: followUpForm.departmentId, onChange: (event) => setFollowUpForm((current) => ({ ...current, departmentId: event.target.value })), placeholder: "Optional" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Clinician ID", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { value: followUpForm.doctorId, onChange: (event) => setFollowUpForm((current) => ({ ...current, doctorId: event.target.value })), placeholder: "Optional" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Required results / preparation", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { value: followUpForm.prerequisites, onChange: (event) => setFollowUpForm((current) => ({ ...current, prerequisites: event.target.value })), placeholder: "Comma-separated prerequisites" }) })
    ] }) : null,
    modal === "emergency" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(ModalShell, { modal: "emergency", title: "Emergency Escalation", subtitle: "Telemedicine must never delay emergency care. Record the disposition and initiate the receiving-facility handover.", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Stethoscope, { size: 20 }), onClose: () => setModal(""), onSubmit: saveEmergency, saving: saving === "emergency", saveText: "Escalate Now", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Disposition", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { value: emergencyForm.disposition, onChange: (event) => setEmergencyForm((current) => ({ ...current, disposition: event.target.value })), children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "EMERGENCY_DEPARTMENT" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "AMBULANCE" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "PHYSICAL_CARE" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "EMERGENCY_TRANSFER" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Receiving facility", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { value: emergencyForm.receivingFacility, onChange: (event) => setEmergencyForm((current) => ({ ...current, receivingFacility: event.target.value })), placeholder: "Facility / department" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Assessment and handover", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { required: true, rows: 5, value: emergencyForm.assessment, onChange: (event) => setEmergencyForm((current) => ({ ...current, assessment: event.target.value })), placeholder: "Document emergency findings and immediate handover information..." }) })
    ] }) : null,
    modal === "chat" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(ModalShell, { modal: "chat", title: "Secure Consultation Message", subtitle: "Send an auditable message within the active consultation.", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ClipboardCheck, { size: 20 }), onClose: () => setModal(""), onSubmit: saveChat, saving: saving === "chat", saveText: "Send Message", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Sender role", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { value: chatForm.senderRole, onChange: (event) => setChatForm((current) => ({ ...current, senderRole: event.target.value })), children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "CLINICIAN" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "NURSE" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { children: "STAFF" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "module-form-field telemedicine-field telemedicine-check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { type: "checkbox", checked: chatForm.isInternal, onChange: (event) => setChatForm((current) => ({ ...current, isInternal: event.target.checked })) }),
        " Internal clinical message"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Message", span: 2, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { required: true, rows: 5, value: chatForm.message, onChange: (event) => setChatForm((current) => ({ ...current, message: event.target.value })), placeholder: "Type a secure consultation message..." }) })
    ] }) : null
  ] });
}
/*! Bundled license information:

lucide-react/dist/esm/shared/src/utils.js:
lucide-react/dist/esm/defaultAttributes.js:
lucide-react/dist/esm/Icon.js:
lucide-react/dist/esm/createLucideIcon.js:
lucide-react/dist/esm/icons/circle-check.js:
lucide-react/dist/esm/icons/clipboard-check.js:
lucide-react/dist/esm/icons/copy.js:
lucide-react/dist/esm/icons/external-link.js:
lucide-react/dist/esm/icons/file-pen-line.js:
lucide-react/dist/esm/icons/link-2.js:
lucide-react/dist/esm/icons/maximize-2.js:
lucide-react/dist/esm/icons/mic.js:
lucide-react/dist/esm/icons/minimize-2.js:
lucide-react/dist/esm/icons/plus.js:
lucide-react/dist/esm/icons/refresh-cw.js:
lucide-react/dist/esm/icons/search.js:
lucide-react/dist/esm/icons/shield-check.js:
lucide-react/dist/esm/icons/stethoscope.js:
lucide-react/dist/esm/icons/video.js:
lucide-react/dist/esm/icons/x.js:
lucide-react/dist/esm/lucide-react.js:
  (**
   * @license lucide-react v0.475.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
