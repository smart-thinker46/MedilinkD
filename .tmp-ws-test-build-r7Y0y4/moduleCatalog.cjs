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

// src/lib/moduleCatalog.ts
var moduleCatalog_exports = {};
__export(moduleCatalog_exports, {
  LAYER_ORDER: () => LAYER_ORDER,
  MODULE_BY_ID: () => MODULE_BY_ID,
  MODULE_BY_PATH: () => MODULE_BY_PATH,
  MODULE_CATALOG: () => MODULE_CATALOG,
  MODULE_SECTIONS: () => MODULE_SECTIONS
});
module.exports = __toCommonJS(moduleCatalog_exports);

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

// node_modules/lucide-react/dist/esm/icons/activity.js
var __iconNode = [
  [
    "path",
    {
      d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",
      key: "169zse"
    }
  ]
];
var Activity = createLucideIcon("Activity", __iconNode);

// node_modules/lucide-react/dist/esm/icons/arrow-right-left.js
var __iconNode2 = [
  ["path", { d: "m16 3 4 4-4 4", key: "1x1c3m" }],
  ["path", { d: "M20 7H4", key: "zbl0bi" }],
  ["path", { d: "m8 21-4-4 4-4", key: "h9nckh" }],
  ["path", { d: "M4 17h16", key: "g4d7ey" }]
];
var ArrowRightLeft = createLucideIcon("ArrowRightLeft", __iconNode2);

// node_modules/lucide-react/dist/esm/icons/baby.js
var __iconNode3 = [
  ["path", { d: "M9 12h.01", key: "157uk2" }],
  ["path", { d: "M15 12h.01", key: "1k8ypt" }],
  ["path", { d: "M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5", key: "1u7htd" }],
  [
    "path",
    {
      d: "M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1",
      key: "5yv0yz"
    }
  ]
];
var Baby = createLucideIcon("Baby", __iconNode3);

// node_modules/lucide-react/dist/esm/icons/brain.js
var __iconNode4 = [
  [
    "path",
    {
      d: "M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z",
      key: "l5xja"
    }
  ],
  [
    "path",
    {
      d: "M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z",
      key: "ep3f8r"
    }
  ],
  ["path", { d: "M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4", key: "1p4c4q" }],
  ["path", { d: "M17.599 6.5a3 3 0 0 0 .399-1.375", key: "tmeiqw" }],
  ["path", { d: "M6.003 5.125A3 3 0 0 0 6.401 6.5", key: "105sqy" }],
  ["path", { d: "M3.477 10.896a4 4 0 0 1 .585-.396", key: "ql3yin" }],
  ["path", { d: "M19.938 10.5a4 4 0 0 1 .585.396", key: "1qfode" }],
  ["path", { d: "M6 18a4 4 0 0 1-1.967-.516", key: "2e4loj" }],
  ["path", { d: "M19.967 17.484A4 4 0 0 1 18 18", key: "159ez6" }]
];
var Brain = createLucideIcon("Brain", __iconNode4);

// node_modules/lucide-react/dist/esm/icons/calendar.js
var __iconNode5 = [
  ["path", { d: "M8 2v4", key: "1cmpym" }],
  ["path", { d: "M16 2v4", key: "4m81vk" }],
  ["rect", { width: "18", height: "18", x: "3", y: "4", rx: "2", key: "1hopcy" }],
  ["path", { d: "M3 10h18", key: "8toen8" }]
];
var Calendar = createLucideIcon("Calendar", __iconNode5);

// node_modules/lucide-react/dist/esm/icons/circle-help.js
var __iconNode6 = [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3", key: "1u773s" }],
  ["path", { d: "M12 17h.01", key: "p32p05" }]
];
var CircleHelp = createLucideIcon("CircleHelp", __iconNode6);

// node_modules/lucide-react/dist/esm/icons/clipboard-check.js
var __iconNode7 = [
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
var ClipboardCheck = createLucideIcon("ClipboardCheck", __iconNode7);

// node_modules/lucide-react/dist/esm/icons/credit-card.js
var __iconNode8 = [
  ["rect", { width: "20", height: "14", x: "2", y: "5", rx: "2", key: "ynyp8z" }],
  ["line", { x1: "2", x2: "22", y1: "10", y2: "10", key: "1b3vmo" }]
];
var CreditCard = createLucideIcon("CreditCard", __iconNode8);

// node_modules/lucide-react/dist/esm/icons/crown.js
var __iconNode9 = [
  [
    "path",
    {
      d: "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z",
      key: "1vdc57"
    }
  ],
  ["path", { d: "M5 21h14", key: "11awu3" }]
];
var Crown = createLucideIcon("Crown", __iconNode9);

// node_modules/lucide-react/dist/esm/icons/dollar-sign.js
var __iconNode10 = [
  ["line", { x1: "12", x2: "12", y1: "2", y2: "22", key: "7eqyqh" }],
  ["path", { d: "M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6", key: "1b0p4s" }]
];
var DollarSign = createLucideIcon("DollarSign", __iconNode10);

// node_modules/lucide-react/dist/esm/icons/file-text.js
var __iconNode11 = [
  ["path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", key: "1rqfz7" }],
  ["path", { d: "M14 2v4a2 2 0 0 0 2 2h4", key: "tnqrlb" }],
  ["path", { d: "M10 9H8", key: "b1mrlr" }],
  ["path", { d: "M16 13H8", key: "t4e002" }],
  ["path", { d: "M16 17H8", key: "z1uh3a" }]
];
var FileText = createLucideIcon("FileText", __iconNode11);

// node_modules/lucide-react/dist/esm/icons/flask-conical.js
var __iconNode12 = [
  [
    "path",
    {
      d: "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2",
      key: "18mbvz"
    }
  ],
  ["path", { d: "M6.453 15h11.094", key: "3shlmq" }],
  ["path", { d: "M8.5 2h7", key: "csnxdl" }]
];
var FlaskConical = createLucideIcon("FlaskConical", __iconNode12);

// node_modules/lucide-react/dist/esm/icons/heart-pulse.js
var __iconNode13 = [
  [
    "path",
    {
      d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
      key: "c3ymky"
    }
  ],
  ["path", { d: "M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27", key: "1uw2ng" }]
];
var HeartPulse = createLucideIcon("HeartPulse", __iconNode13);

// node_modules/lucide-react/dist/esm/icons/hospital.js
var __iconNode14 = [
  ["path", { d: "M12 6v4", key: "16clxf" }],
  ["path", { d: "M14 14h-4", key: "esezmu" }],
  ["path", { d: "M14 18h-4", key: "16mqa2" }],
  ["path", { d: "M14 8h-4", key: "z8ypaz" }],
  [
    "path",
    {
      d: "M18 12h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2",
      key: "b1k337"
    }
  ],
  ["path", { d: "M18 22V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v18", key: "16g51d" }]
];
var Hospital = createLucideIcon("Hospital", __iconNode14);

// node_modules/lucide-react/dist/esm/icons/house.js
var __iconNode15 = [
  ["path", { d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8", key: "5wwlr5" }],
  [
    "path",
    {
      d: "M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
      key: "1d0kgt"
    }
  ]
];
var House = createLucideIcon("House", __iconNode15);

// node_modules/lucide-react/dist/esm/icons/message-circle.js
var __iconNode16 = [
  ["path", { d: "M7.9 20A9 9 0 1 0 4 16.1L2 22Z", key: "vv11sd" }]
];
var MessageCircle = createLucideIcon("MessageCircle", __iconNode16);

// node_modules/lucide-react/dist/esm/icons/phone-call.js
var __iconNode17 = [
  [
    "path",
    {
      d: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z",
      key: "foiqr5"
    }
  ],
  ["path", { d: "M14.05 2a9 9 0 0 1 8 7.94", key: "vmijpz" }],
  ["path", { d: "M14.05 6A5 5 0 0 1 18 10", key: "13nbpp" }]
];
var PhoneCall = createLucideIcon("PhoneCall", __iconNode17);

// node_modules/lucide-react/dist/esm/icons/pill.js
var __iconNode18 = [
  [
    "path",
    { d: "m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z", key: "wa1lgi" }
  ],
  ["path", { d: "m8.5 8.5 7 7", key: "rvfmvr" }]
];
var Pill = createLucideIcon("Pill", __iconNode18);

// node_modules/lucide-react/dist/esm/icons/settings-2.js
var __iconNode19 = [
  ["path", { d: "M20 7h-9", key: "3s1dr2" }],
  ["path", { d: "M14 17H5", key: "gfn3mx" }],
  ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
  ["circle", { cx: "7", cy: "7", r: "3", key: "dfmy0x" }]
];
var Settings2 = createLucideIcon("Settings2", __iconNode19);

// node_modules/lucide-react/dist/esm/icons/shield-alert.js
var __iconNode20 = [
  [
    "path",
    {
      d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
      key: "oel41y"
    }
  ],
  ["path", { d: "M12 8v4", key: "1got3b" }],
  ["path", { d: "M12 16h.01", key: "1drbdi" }]
];
var ShieldAlert = createLucideIcon("ShieldAlert", __iconNode20);

// node_modules/lucide-react/dist/esm/icons/stethoscope.js
var __iconNode21 = [
  ["path", { d: "M11 2v2", key: "1539x4" }],
  ["path", { d: "M5 2v2", key: "1yf1q8" }],
  ["path", { d: "M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1", key: "rb5t3r" }],
  ["path", { d: "M8 15a6 6 0 0 0 12 0v-3", key: "x18d4x" }],
  ["circle", { cx: "20", cy: "10", r: "2", key: "ts1r5v" }]
];
var Stethoscope = createLucideIcon("Stethoscope", __iconNode21);

// node_modules/lucide-react/dist/esm/icons/test-tube.js
var __iconNode22 = [
  ["path", { d: "M14.5 2v17.5c0 1.4-1.1 2.5-2.5 2.5c-1.4 0-2.5-1.1-2.5-2.5V2", key: "125lnx" }],
  ["path", { d: "M8.5 2h7", key: "csnxdl" }],
  ["path", { d: "M14.5 16h-5", key: "1ox875" }]
];
var TestTube = createLucideIcon("TestTube", __iconNode22);

// node_modules/lucide-react/dist/esm/icons/upload.js
var __iconNode23 = [
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
  ["polyline", { points: "17 8 12 3 7 8", key: "t8dd8p" }],
  ["line", { x1: "12", x2: "12", y1: "3", y2: "15", key: "widbto" }]
];
var Upload = createLucideIcon("Upload", __iconNode23);

// node_modules/lucide-react/dist/esm/icons/user-check.js
var __iconNode24 = [
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "1yyitq" }],
  ["circle", { cx: "9", cy: "7", r: "4", key: "nufk8" }],
  ["polyline", { points: "16 11 18 13 22 9", key: "1pwet4" }]
];
var UserCheck = createLucideIcon("UserCheck", __iconNode24);

// node_modules/lucide-react/dist/esm/icons/users-round.js
var __iconNode25 = [
  ["path", { d: "M18 21a8 8 0 0 0-16 0", key: "3ypg7q" }],
  ["circle", { cx: "10", cy: "8", r: "5", key: "o932ke" }],
  ["path", { d: "M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3", key: "10s06x" }]
];
var UsersRound = createLucideIcon("UsersRound", __iconNode25);

// node_modules/lucide-react/dist/esm/icons/users.js
var __iconNode26 = [
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "1yyitq" }],
  ["circle", { cx: "9", cy: "7", r: "4", key: "nufk8" }],
  ["path", { d: "M22 21v-2a4 4 0 0 0-3-3.87", key: "kshegd" }],
  ["path", { d: "M16 3.13a4 4 0 0 1 0 7.75", key: "1da9ce" }]
];
var Users = createLucideIcon("Users", __iconNode26);

// node_modules/lucide-react/dist/esm/icons/utensils-crossed.js
var __iconNode27 = [
  ["path", { d: "m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8", key: "n7qcjb" }],
  [
    "path",
    { d: "M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7", key: "d0u48b" }
  ],
  ["path", { d: "m2.1 21.8 6.4-6.3", key: "yn04lh" }],
  ["path", { d: "m19 5-7 7", key: "194lzd" }]
];
var UtensilsCrossed = createLucideIcon("UtensilsCrossed", __iconNode27);

// src/lib/moduleCatalog.ts
var MODULE_CATALOG = [
  // Patient Journey (Layer 1)
  { id: 1, name: "Patient Registration", path: "/patients", layer: "Patient Journey", premium: false, icon: Users },
  { id: 4, name: "Appointments", path: "/appointments", layer: "Patient Journey", premium: false, icon: Calendar },
  { id: 28, name: "Queue Management", path: "/queue", layer: "Patient Journey", premium: true, icon: UsersRound },
  { id: 36, name: "Outpatient", path: "/opd", layer: "Patient Journey", premium: false, icon: Stethoscope },
  { id: 2, name: "Inpatient", path: "/ipd", layer: "Patient Journey", premium: true, icon: HeartPulse },
  { id: 25, name: "Emergency", path: "/emergency", layer: "Patient Journey", premium: true, icon: Activity },
  { id: 26, name: "Ambulance", path: "/ambulance", layer: "Patient Journey", premium: true, icon: ArrowRightLeft },
  { id: 5, name: "Bed & Ward", path: "/wards", layer: "Patient Journey", premium: true, icon: Hospital },
  { id: 37, name: "Maternity", path: "/maternity", layer: "Patient Journey", premium: true, icon: HeartPulse },
  { id: 38, name: "ICU", path: "/icu", layer: "Patient Journey", premium: true, icon: HeartPulse },
  { id: 51, name: "NICU", path: "/nicu", layer: "Patient Journey", premium: true, icon: Baby },
  { id: 11, name: "Operating Theatre", path: "/ot", layer: "Patient Journey", premium: true, icon: Activity },
  { id: 27, name: "Mortuary", path: "/mortuary", layer: "Patient Journey", premium: true, icon: ClipboardCheck },
  { id: 55, name: "Referral Management", path: "/referrals", layer: "Patient Journey", premium: true, icon: ArrowRightLeft },
  // Clinical (Layer 2)
  { id: 6, name: "EMR & Clinical Notes", path: "/ehr", layer: "Clinical", premium: true, icon: FileText },
  { id: 48, name: "Clinical Decision Support", path: "/cdss", layer: "Clinical", premium: true, icon: Brain },
  { id: 7, name: "Nursing", path: "/nursing", layer: "Clinical", premium: true, icon: UserCheck },
  { id: 42, name: "Nursing Admin", path: "/nursing-admin", layer: "Clinical", premium: true, icon: ShieldAlert },
  { id: 8, name: "Laboratory", path: "/lab", layer: "Clinical", premium: true, icon: TestTube },
  { id: 9, name: "Radiology", path: "/radiology", layer: "Clinical", premium: true, icon: Activity },
  { id: 10, name: "Pharmacy", path: "/pharmacy", layer: "Clinical", premium: false, icon: Pill },
  { id: 35, name: "Pharmacy POS", path: "/pharmacy/pos", layer: "Clinical", premium: true, icon: CreditCard },
  { id: 12, name: "Blood Bank", path: "/blood-bank", layer: "Clinical", premium: true, icon: FlaskConical },
  { id: 32, name: "Clinical Research", path: "/clinical-research", layer: "Clinical", premium: true, icon: Brain },
  { id: 33, name: "Quality Assurance", path: "/quality-assurance", layer: "Clinical", premium: true, icon: ClipboardCheck },
  { id: 49, name: "Physiotherapy & Rehabilitation", path: "/physiotherapy", layer: "Clinical", premium: true, icon: Activity },
  { id: 50, name: "Nutrition & Dietetics", path: "/nutrition", layer: "Clinical", premium: true, icon: UtensilsCrossed },
  { id: 52, name: "Dental", path: "/dental", layer: "Clinical", premium: true, icon: Stethoscope },
  { id: 53, name: "Infection Control & CSSD", path: "/infection-control", layer: "Clinical", premium: true, icon: ShieldAlert },
  { id: 59, name: "Paediatrics", path: "/paediatrics", layer: "Clinical", premium: true, icon: HeartPulse },
  // Administration (Layer 3)
  { id: 13, name: "Billing", path: "/billing", layer: "Administration", premium: false, icon: CreditCard },
  { id: 14, name: "Insurance", path: "/insurance", layer: "Administration", premium: true, icon: ShieldAlert },
  { id: 44, name: "Revenue Cycle", path: "/revenue", layer: "Administration", premium: true, icon: DollarSign },
  { id: 39, name: "Financial Accounting", path: "/accounting", layer: "Administration", premium: true, icon: DollarSign },
  { id: 45, name: "Cost Accounting", path: "/cost-accounting", layer: "Administration", premium: true, icon: DollarSign },
  { id: 15, name: "Inventory", path: "/inventory", layer: "Administration", premium: true, icon: Hospital },
  { id: 16, name: "Human Resources", path: "/hr", layer: "Administration", premium: true, icon: Users },
  // 38 is already reserved by ICU; keep Payroll's catalogue identity unique.
  { id: 66, name: "Payroll & Compensation", path: "/payroll", layer: "Administration", premium: true, icon: CreditCard },
  { id: 40, name: "Workforce Planning", path: "/workforce-planning", layer: "Administration", premium: true, icon: UsersRound },
  { id: 17, name: "Doctor Management", path: "/doctors", layer: "Administration", premium: true, icon: UserCheck },
  { id: 18, name: "Facility Management", path: "/facility", layer: "Administration", premium: true, icon: Hospital },
  { id: 61, name: "Biomedical Equipment", path: "/biomedical", layer: "Administration", premium: true, icon: Hospital },
  // Technology & Intelligence (Layer 4)
  { id: 19, name: "Reporting", path: "/reports", layer: "Technology & Intelligence", premium: true, icon: FileText },
  { id: 46, name: "Executive Dashboard", path: "/executive", layer: "Technology & Intelligence", premium: true, icon: Crown },
  { id: 23, name: "AI Analytics", path: "/ai-analytics", layer: "Technology & Intelligence", premium: true, icon: Brain },
  { id: 21, name: "Telemedicine", path: "/telemedicine", layer: "Technology & Intelligence", premium: true, icon: Activity },
  { id: 24, name: "Patient Portal", path: "/patient-portal", layer: "Technology & Intelligence", premium: true, icon: Users },
  { id: 22, name: "Blockchain Audit", path: "/blockchain", layer: "Technology & Intelligence", premium: true, icon: ShieldAlert },
  { id: 20, name: "User & Security", path: "/users", layer: "Technology & Intelligence", premium: true, icon: ShieldAlert },
  { id: 41, name: "ICT & Security Operations", path: "/ict", layer: "Technology & Intelligence", premium: true, icon: Activity },
  { id: 34, name: "External Integrations", path: "/integrations", layer: "Technology & Intelligence", premium: true, icon: ArrowRightLeft },
  { id: 47, name: "Orchestration & Automation", path: "/orchestration", layer: "Technology & Intelligence", premium: true, icon: ArrowRightLeft },
  { id: 54, name: "Consent Management", path: "/consent", layer: "Technology & Intelligence", premium: true, icon: FileText },
  { id: 57, name: "Document Management", path: "/documents", layer: "Technology & Intelligence", premium: true, icon: FileText },
  { id: 58, name: "SMS & WhatsApp Messaging", path: "/messaging", layer: "Technology & Intelligence", premium: true, icon: MessageCircle },
  { id: 71, name: "Call Center & Telephony", path: "/call-center", layer: "Technology & Intelligence", premium: true, icon: PhoneCall },
  { id: 62, name: "Governance & Safety Controls", path: "/governance", layer: "Technology & Intelligence", premium: true, icon: ShieldAlert },
  { id: 65, name: "Full System Setup (FSS)", path: "/full-system-setup", layer: "Technology & Intelligence", premium: true, icon: Settings2 },
  { id: 64, name: "Migration", path: "/migration", layer: "Technology & Intelligence", premium: true, icon: Upload },
  // Support Services (Layer 5)
  { id: 29, name: "Helpdesk", path: "/helpdesk", layer: "Support Services", premium: true, icon: CircleHelp },
  { id: 63, name: "Operations & Vendor Support", path: "/operations", layer: "Support Services", premium: true, icon: CircleHelp },
  { id: 30, name: "Canteen", path: "/canteen", layer: "Support Services", premium: true, icon: UtensilsCrossed },
  { id: 31, name: "Patient Feedback", path: "/feedback", layer: "Support Services", premium: true, icon: ClipboardCheck },
  { id: 43, name: "Medical Director Dashboard", path: "/medical-director", layer: "Support Services", premium: true, icon: Crown },
  { id: 56, name: "Community Health & CHW", path: "/community-health", layer: "Support Services", premium: true, icon: UsersRound },
  { id: 60, name: "Home Care", path: "/home-care", layer: "Support Services", premium: true, icon: House }
];
var LAYER_ORDER = [
  "Patient Journey",
  "Clinical",
  "Administration",
  "Technology & Intelligence",
  "Support Services"
];
var MODULE_SECTIONS = LAYER_ORDER.map((layer) => ({
  layer,
  items: MODULE_CATALOG.filter((item) => item.layer === layer)
}));
var MODULE_BY_ID = new Map(
  MODULE_CATALOG.map((item) => [item.id, item])
);
var MODULE_BY_PATH = new Map(
  MODULE_CATALOG.map((item) => [item.path, item])
);
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  LAYER_ORDER,
  MODULE_BY_ID,
  MODULE_BY_PATH,
  MODULE_CATALOG,
  MODULE_SECTIONS
});
/*! Bundled license information:

lucide-react/dist/esm/shared/src/utils.js:
lucide-react/dist/esm/defaultAttributes.js:
lucide-react/dist/esm/Icon.js:
lucide-react/dist/esm/createLucideIcon.js:
lucide-react/dist/esm/icons/activity.js:
lucide-react/dist/esm/icons/arrow-right-left.js:
lucide-react/dist/esm/icons/baby.js:
lucide-react/dist/esm/icons/brain.js:
lucide-react/dist/esm/icons/calendar.js:
lucide-react/dist/esm/icons/circle-help.js:
lucide-react/dist/esm/icons/clipboard-check.js:
lucide-react/dist/esm/icons/credit-card.js:
lucide-react/dist/esm/icons/crown.js:
lucide-react/dist/esm/icons/dollar-sign.js:
lucide-react/dist/esm/icons/file-text.js:
lucide-react/dist/esm/icons/flask-conical.js:
lucide-react/dist/esm/icons/heart-pulse.js:
lucide-react/dist/esm/icons/hospital.js:
lucide-react/dist/esm/icons/house.js:
lucide-react/dist/esm/icons/message-circle.js:
lucide-react/dist/esm/icons/phone-call.js:
lucide-react/dist/esm/icons/pill.js:
lucide-react/dist/esm/icons/settings-2.js:
lucide-react/dist/esm/icons/shield-alert.js:
lucide-react/dist/esm/icons/stethoscope.js:
lucide-react/dist/esm/icons/test-tube.js:
lucide-react/dist/esm/icons/upload.js:
lucide-react/dist/esm/icons/user-check.js:
lucide-react/dist/esm/icons/users-round.js:
lucide-react/dist/esm/icons/users.js:
lucide-react/dist/esm/icons/utensils-crossed.js:
lucide-react/dist/esm/lucide-react.js:
  (**
   * @license lucide-react v0.475.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
