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

// src/modules/moduleWorkspaceConfig.ts
var moduleWorkspaceConfig_exports = {};
__export(moduleWorkspaceConfig_exports, {
  getModuleWorkspaceConfig: () => getModuleWorkspaceConfig
});
module.exports = __toCommonJS(moduleWorkspaceConfig_exports);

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

// src/modules/moduleWorkspaceConfig.ts
var ov = (label = "Overview", icon = "LayoutDashboard") => ({
  id: "overview",
  label,
  group: "Workspace",
  icon,
  target: { kind: "overview" }
});
var tabItem = (id, label, group, icon, tabKey, buttonMatch) => ({
  id,
  label,
  group,
  icon,
  target: { kind: "tab", tabKey, buttonMatch: buttonMatch || label }
});
var actItem = (id, label, group, icon, buttonMatch, modalKey, adminOnly) => ({
  id,
  label,
  group,
  icon,
  target: { kind: "action", buttonMatch, modalKey },
  ...adminOnly ? { adminOnly: true } : {}
});
var evtItem = (id, label, group, icon, eventName, detail, badgeSource) => ({
  id,
  label,
  group,
  icon,
  target: { kind: "event", eventName, detail },
  badgeSource
});
var pathItem = (id, label, group, icon, path) => ({
  id,
  label,
  group,
  icon,
  target: { kind: "subpath", path }
});
var waitingItem = (moduleKey, departmentId) => evtItem(
  "waiting-list",
  "Waiting List",
  "Queues & Orders",
  "Users",
  "hmis:open-module-waiting-list",
  { moduleKey, departmentId },
  "waiting"
);
var ordersItem = (destinationModule) => evtItem(
  "orders-inbox",
  "Orders Inbox",
  "Queues & Orders",
  "ClipboardList",
  "hmis:open-module-orders",
  { destinationModule },
  "orders"
);
var MODULE_ITEMS_BY_ID = {
  // ─── LAYER 1: PATIENT JOURNEY ───
  1: {
    subtitle: "Patient demographics, check-in, duplicate governance & identity cards",
    items: [
      ov("Registry Overview", "Users"),
      evtItem("register", "Register Patient", "Registration", "UserPlus", "hmis:patient-workspace-action", { action: "register" }),
      evtItem("monitor", "Monitor Patient", "Identity & Safety", "ClipboardList", "hmis:patient-workspace-action", { action: "monitor" }),
      evtItem("duplicates", "Duplicate Review", "Identity & Safety", "AlertTriangle", "hmis:patient-workspace-action", { action: "duplicates" }),
      evtItem("merge", "Patient Merge", "Identity & Safety", "GitMerge", "hmis:patient-workspace-action", { action: "merge" }),
      evtItem("status", "Lifecycle Status", "Identity & Safety", "ListChecks", "hmis:patient-workspace-action", { action: "status" }),
      evtItem("identity-card", "ID Card & QR", "Documents & Audit", "IdCard", "hmis:patient-workspace-action", { action: "identity-card" }),
      evtItem("documents", "Patient Documents", "Documents & Audit", "FileText", "hmis:patient-workspace-action", { action: "documents" }),
      evtItem("vulnerability", "Vulnerability Flags", "Documents & Audit", "HeartPulse", "hmis:patient-workspace-action", { action: "vulnerability" }),
      evtItem("audit", "Identity Audit", "Documents & Audit", "ShieldCheck", "hmis:patient-workspace-action", { action: "audit" })
    ]
  },
  4: {
    subtitle: "Scheduling calendar, slot availability & outpatient booking",
    queueDepartmentId: "APPOINTMENTS",
    items: [
      ov("Schedule Overview", "Calendar"),
      actItem("book", "Book Appointment", "Scheduling", "CalendarPlus", "Book Appointment", "book"),
      evtItem("recurring", "Recurring Series", "Scheduling", "CalendarClock", "hmis:appointment-sidebar-action", { action: "recurring" }),
      evtItem("waitlist", "Release Waitlist", "Scheduling", "ListChecks", "hmis:appointment-sidebar-action", { action: "waitlist" }),
      evtItem("no-show", "Mark No-Show", "Operations", "UserX", "hmis:appointment-sidebar-action", { action: "no-show" }),
      waitingItem("appointments", "APPOINTMENTS")
    ]
  },
  28: {
    subtitle: "Live token display, counter control & priority dispatch",
    items: [
      ov("Queue Board", "UsersRound"),
      evtItem("token", "Token Issuance", "Queue Control", "CalendarClock", "hmis:queue-sidebar-action", { action: "token-issuance" }),
      evtItem("monitor", "Monitor Patients", "Queue Control", "ClipboardList", "hmis:queue-sidebar-action", { action: "monitor-patients" }),
      evtItem("voice", "Voice Call Token", "Queue Control", "Volume2", "hmis:queue-sidebar-action", { action: "voice-call-token" }),
      evtItem("next", "Call Next Patient", "Queue Control", "Megaphone", "hmis:queue-sidebar-action", { action: "call-next-patient" })
    ]
  },
  36: {
    subtitle: "OPD triage, consultations, clinical orders & referrals",
    queueDepartmentId: "OPD",
    items: [
      ov("OPD Command", "Stethoscope"),
      evtItem("waiting", "OPD Waiting List", "Clinic Flow", "ListChecks", "hmis:opd-sidebar-action", { action: "open-waiting-list" }, "waiting"),
      evtItem("triage", "Triage Assessment", "Clinical Work", "HeartPulse", "hmis:opd-sidebar-action", { action: "triage" }),
      evtItem("consult", "Consultation Note", "Clinical Work", "FileText", "hmis:opd-sidebar-action", { action: "consultation" }),
      evtItem("orders", "Clinical Orders", "Clinical Work", "ShoppingCart", "hmis:opd-sidebar-action", { action: "orders" }),
      evtItem("referral", "Issue Referral", "Clinical Work", "Send", "hmis:opd-sidebar-action", { action: "referral" }),
      evtItem("monitor", "Monitor Patient", "Queues & Orders", "ClipboardList", "hmis:opd-sidebar-action", { action: "monitor-patient" })
    ]
  },
  2: {
    subtitle: "Admissions, ward allocation, bed transfers & inpatient billing",
    queueDepartmentId: "INPATIENT",
    orderDestination: "INPATIENT",
    items: [
      ov("Inpatient Census", "HeartPulse"),
      pathItem("ward-ws", "Ward Workspace", "Clinical Work", "Hospital", "/ipd/ward-workspace"),
      actItem("admit", "Admit Patient", "Admissions", "UserPlus", "Admit Patient", "admission"),
      actItem("allocate", "Bed Allocation", "Admissions", "BedDouble", "Allocate Bed", "allocate"),
      actItem("transfer", "Transfer Patient", "Admissions", "ArrowRightLeft", "Transfer", "transfer"),
      actItem("discharge", "Discharge Planning", "Admissions", "CheckCircle2", "Discharge", "discharge"),
      waitingItem("ipd", "INPATIENT"),
      ordersItem("INPATIENT")
    ]
  },
  25: {
    subtitle: "Emergency triage, resuscitation bays, STAT orders & urgent handoffs",
    queueDepartmentId: "EMERGENCY",
    orderDestination: "EMERGENCY",
    items: [
      ov("ED Worklist", "Activity"),
      evtItem("bay-board", "Bay Tracker Board", "Emergency Desk", "LayoutGrid", "hmis:emergency-sidebar-action", { action: "bay-board" }),
      evtItem("intake", "Emergency Arrival", "Emergency Desk", "Siren", "hmis:emergency-sidebar-action", { action: "intake" }),
      evtItem("triage", "Triage & Care Hub", "Clinical Care", "HeartPulse", "hmis:emergency-sidebar-action", { action: "triage" }),
      evtItem("orders-inbox", "Orders Worklist", "Clinical Care", "Layers", "hmis:emergency-sidebar-action", { action: "orders" }),
      evtItem("rules", "ED Rules & SLA", "Configuration", "Sliders", "hmis:emergency-sidebar-action", { action: "rules" }),
      waitingItem("emergency", "EMERGENCY")
    ]
  },
  26: {
    subtitle: "Emergency dispatch, fleet telemetry, pre-arrival & handoffs",
    items: [
      ov("Dispatch Center", "Ambulance"),
      actItem("dispatch", "New Dispatch", "Operations", "Send", "Dispatch", "dispatch"),
      actItem("fleet", "Fleet Status", "Operations", "Truck", "Fleet", "fleet"),
      actItem("gps", "GPS Telemetry", "Operations", "MapPin", "GPS", "gps"),
      actItem("maintenance", "Vehicle Maintenance", "Support", "Wrench", "Maintenance", "maintenance")
    ]
  },
  5: {
    subtitle: "Real-time bed map, ward transfers, housekeeping & maintenance",
    queueDepartmentId: "INPATIENT",
    orderDestination: "INPATIENT",
    items: [
      tabItem("dashboard", "Ward Dashboard", "Workspace", "LayoutDashboard", "dashboard", "Dashboard"),
      tabItem("map", "Live Bed Map", "Ward Operations", "Hospital", "map", "Bed Map"),
      tabItem("requests", "Transfer Requests", "Ward Operations", "ArrowRightLeft", "requests", "Requests"),
      tabItem("housekeeping", "Housekeeping", "Support", "Sparkles", "housekeeping", "Housekeeping"),
      tabItem("maintenance", "Bed Maintenance", "Support", "Wrench", "maintenance", "Maintenance"),
      waitingItem("ward", "INPATIENT"),
      ordersItem("INPATIENT")
    ]
  },
  37: {
    subtitle: "ANC follow-up, labour partograph, delivery & postnatal care",
    queueDepartmentId: "MATERNITY",
    items: [
      ov("Maternity Overview", "HeartPulse"),
      actItem("anc", "ANC Visits", "Antenatal & Labour", "ClipboardCheck", "ANC", "anc"),
      actItem("labour", "Labour & Partograph", "Antenatal & Labour", "Activity", "Labour", "labor"),
      actItem("delivery", "Delivery Record", "Delivery & Postnatal", "Baby", "Delivery", "delivery"),
      actItem("postnatal", "Postnatal Care", "Delivery & Postnatal", "HeartHandshake", "Postnatal", "postnatal"),
      actItem("worklists", "Worklists & Reports", "Governance", "BarChart3", "Worklists", "worklists"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:maternity-sidebar-action", { action: "queue-patient" }),
      waitingItem("maternity", "MATERNITY")
    ]
  },
  38: {
    subtitle: "Critical care census, mechanical ventilation & ICU scoring",
    queueDepartmentId: "ICU",
    orderDestination: "ICU",
    items: [
      ov("ICU Command", "HeartPulse"),
      actItem("admission", "ICU Admission", "Critical Care", "UserPlus", "Admission", "admission"),
      actItem("ventilator", "Ventilator & Lines", "Critical Care", "Activity", "Ventilator", "ventilator"),
      actItem("scores", "APACHE / SOFA Scores", "Monitoring", "Gauge", "Score", "score"),
      actItem("infusions", "Infusions & Fluids", "Monitoring", "Droplets", "Infusion", "infusion"),
      actItem("disposition", "Step-Down / Disposition", "Transitions", "ArrowRightLeft", "Disposition", "disposition"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:icu-sidebar-action", { action: "queue-patient" }),
      waitingItem("icu", "ICU"),
      ordersItem("ICU")
    ]
  },
  51: {
    subtitle: "Neonatal intensive care, incubators, jaundice & sepsis surveillance",
    queueDepartmentId: "NICU",
    items: [
      ov("NICU Overview", "Baby"),
      actItem("register", "Register Newborn", "Admissions", "UserPlus", "Newborn", "registerNewborn"),
      actItem("incubator", "Incubator & Telemetry", "Monitoring", "Thermometer", "Incubator", "incubator"),
      actItem("jaundice", "Jaundice & KMC", "Clinical Care", "Sun", "Jaundice", "jaundice"),
      actItem("handover", "Handover & Discharge", "Transitions", "ClipboardCheck", "Handover", "handover"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:nicu-sidebar-action", { action: "queue-patient" }),
      waitingItem("nicu", "NICU")
    ]
  },
  11: {
    subtitle: "Surgical theatre schedule, WHO checklists, counts & operative notes",
    queueDepartmentId: "THEATRE",
    orderDestination: "THEATRE",
    items: [
      ov("Theatre Overview", "Activity"),
      actItem("booking", "Book Surgery", "Scheduling", "CalendarPlus", "Book", "booking"),
      actItem("preop", "Pre-Op & WHO Checklist", "Safety & Prep", "ShieldCheck", "Pre-Op", "preop"),
      actItem("intraop", "Intra-Op & Anesthesia", "Surgery", "HeartPulse", "Intra-Op", "intraop"),
      actItem("counts", "Counts & Implants", "Surgery", "ClipboardList", "Count", "count"),
      actItem("postop", "Post-Op & Charges", "Recovery", "FileText", "Post-Op", "postop"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:ot-sidebar-action", { action: "queue-patient" }),
      waitingItem("ot", "THEATRE"),
      ordersItem("THEATRE")
    ]
  },
  27: {
    subtitle: "Deceased intake, cold chamber allocation & legal release custody",
    items: [
      ov("Mortuary Register", "ClipboardCheck"),
      actItem("reception", "Body Reception", "Intake", "UserPlus", "Reception", "reception"),
      actItem("allocate", "Chamber Allocation", "Storage", "Grid", "Allocate", "allocate"),
      actItem("certificate", "Death Certificates", "Documentation", "FileText", "Certificate", "certificate"),
      actItem("release", "Release & Belongings", "Release", "CheckCircle2", "Release", "release")
    ]
  },
  55: {
    subtitle: "Internal & external facility referrals and bed availability checks",
    items: [
      ov("Referral Desk", "ArrowRightLeft"),
      actItem("outgoing", "Outgoing Referral", "Referrals", "Send", "Outgoing", "outgoing"),
      actItem("incoming", "Incoming Referral", "Referrals", "Inbox", "Incoming", "incoming"),
      actItem("availability", "Facility Availability", "Network", "Hospital", "Availability", "availability")
    ]
  },
  // ─── LAYER 2: CLINICAL ───
  6: {
    subtitle: "Longitudinal medical record, SOAP notes, orders & clinical forms",
    items: [
      tabItem("timeline", "Patient Timeline", "Medical Record", "History", "timeline", "Timeline"),
      tabItem("notes", "Clinical Notes", "Medical Record", "FileText", "notes", "Clinical Notes"),
      tabItem("vitals", "Vital Signs", "Medical Record", "HeartPulse", "vitals", "Vitals"),
      tabItem("orders", "Orders & Results", "Clinical Work", "ShoppingCart", "orders", "Orders"),
      tabItem("documents", "Documents", "Clinical Work", "FolderOpen", "documents", "Documents"),
      tabItem("forms", "Structured Forms", "Clinical Work", "ClipboardList", "forms", "Forms"),
      tabItem("consent", "Consents", "Governance", "ShieldCheck", "consent", "Consent"),
      tabItem("ai", "Clinical AI Assist", "Intelligence", "Brain", "ai", "AI")
    ]
  },
  48: {
    subtitle: "Clinical decision support rules, interaction alerts & safety checks",
    items: [
      ov("Decision Alerts", "Brain"),
      actItem("rules", "Manage CDSS Rules", "Governance", "Sliders", "Rule", "rule")
    ]
  },
  7: {
    subtitle: "Patient assessments, vitals charting, care plans & MAR",
    queueDepartmentId: "NURSING",
    items: [
      tabItem("assessment", "Assessment", "Bedside Care", "ClipboardList", "assessment", "Assessment"),
      tabItem("vitals", "Vital Signs", "Bedside Care", "HeartPulse", "vitals", "Vitals"),
      tabItem("care-plan", "Care Plans", "Bedside Care", "ListChecks", "care-plan", "Care Plan"),
      tabItem("mar", "Medication Admin (MAR)", "Medications", "Pill", "mar", "MAR"),
      tabItem("reconciliation", "Med Reconciliation", "Medications", "CheckCircle2", "reconciliation", "Reconciliation"),
      tabItem("handover", "Shift Handover", "Safety & Scales", "Handshake", "handover", "Handover"),
      tabItem("fluid", "Fluid Balance", "Safety & Scales", "Droplets", "fluid", "Fluid"),
      tabItem("braden", "Braden Scale", "Safety & Scales", "ShieldAlert", "braden", "Braden"),
      tabItem("safety", "Safety Rounding", "Safety & Scales", "ShieldCheck", "safety", "Safety"),
      evtItem("queue-patient", "Queue Patient", "Patient Movement", "Send", "hmis:nursing-sidebar-action", { action: "queue-patient" }),
      waitingItem("nursing", "NURSING")
    ]
  },
  42: {
    subtitle: "Nursing shift rosters, clinical competencies & training compliance",
    items: [
      tabItem("roster", "Shift Roster", "Workforce", "CalendarDays", "roster", "Roster"),
      tabItem("competency", "Competencies", "Standards", "Award", "competency", "Competency"),
      tabItem("training", "Training Programmes", "Standards", "GraduationCap", "training", "Training")
    ]
  },
  8: {
    subtitle: "Specimen collection, chain-of-custody barcodes, QC & verification",
    queueDepartmentId: "LABORATORY",
    orderDestination: "LABORATORY",
    items: [
      ov("Lab Worklist", "TestTube"),
      actItem("orders-wl", "Orders Worklist", "Worklists", "Layers", "Orders Worklist"),
      actItem("collect", "Collect Specimen", "Bench Workflow", "TestTube2", "Collect", "collect"),
      actItem("barcode", "Barcode Scan", "Bench Workflow", "Barcode", "Scan", "barcode"),
      actItem("result", "Enter Results", "Bench Workflow", "FlaskConical", "Result", "result"),
      actItem("verify", "Verify & Release", "Quality & Sign-off", "ClipboardCheck", "Verify", "verify"),
      actItem("qc", "Quality Control", "Quality & Sign-off", "ShieldCheck", "Quality Control", "qc"),
      actItem("catalog", "Test Catalogue", "Administration", "BookOpenCheck", "Test Catalogue", "catalog"),
      waitingItem("lab", "LABORATORY")
    ]
  },
  9: {
    subtitle: "Imaging orders, modality scheduling, reporting & dose logs",
    queueDepartmentId: "RADIOLOGY",
    orderDestination: "RADIOLOGY",
    items: [
      ov("Imaging Worklist", "Activity"),
      actItem("request", "New Imaging Order", "Intake", "Plus", "New Request", "request"),
      actItem("schedule", "Modality Schedule", "Workflow", "Calendar", "Schedule", "schedule"),
      actItem("study", "Study Capture", "Workflow", "Monitor", "Study", "study"),
      actItem("report", "Radiology Report", "Reporting", "FileText", "Report", "report"),
      actItem("dose", "Radiation Dose Log", "Safety", "ShieldAlert", "Dose", "dose"),
      waitingItem("radiology", "RADIOLOGY"),
      ordersItem("RADIOLOGY")
    ]
  },
  10: {
    subtitle: "Prescription verification, safety checks, formulary & stewardship",
    queueDepartmentId: "PHARMACY",
    orderDestination: "PHARMACY",
    items: [
      ov("Dispensing Desk", "Pill"),
      actItem("orders-wl", "Orders Worklist", "Prescriptions", "Layers", "Orders Worklist"),
      actItem("new-rx", "New Prescription", "Prescriptions", "Plus", "New Prescription", "prescription"),
      actItem("formulary", "Formulary & KEML", "Inventory & Safety", "BookOpenCheck", "Formulary", "formulary"),
      actItem("reconcile", "Controlled Register", "Inventory & Safety", "ShieldCheck", "Reconcile", "reconcile"),
      actItem("return", "Drug Returns", "Operations", "RotateCcw", "Return", "return"),
      actItem("antibiogram", "Antibiogram Stewardship", "Stewardship", "Stethoscope", "Stewardship", "antibiogram"),
      waitingItem("pharmacy", "PHARMACY")
    ]
  },
  35: {
    subtitle: "Over-the-counter & prescription point-of-sale dispensing",
    items: [
      ov("POS Counter", "CreditCard"),
      actItem("checkout", "New Sale / Cart", "Counter", "ShoppingCart", "New Sale", "checkout"),
      actItem("reconcile", "Cash Reconciliation", "Counter", "Banknote", "Reconcile Cash", "reconcile"),
      actItem("history", "Sales & Receipts", "Counter", "Receipt", "Today Transactions", "history")
    ]
  },
  12: {
    subtitle: "Blood inventory, donor screening, crossmatching & hemovigilance",
    queueDepartmentId: "BLOOD_BANK",
    orderDestination: "BLOOD_BANK",
    items: [
      tabItem("stock", "Blood Stock & Units", "Blood Bank", "Droplets", "stock", "Stock"),
      tabItem("donors", "Donors & Screening", "Blood Bank", "Users", "donors", "Donors"),
      tabItem("testing", "Component Testing", "Laboratory", "FlaskConical", "testing", "Testing"),
      tabItem("requests", "Crossmatch Requests", "Clinical Issues", "ClipboardList", "requests", "Requests"),
      tabItem("transfusion", "Transfusion Monitor", "Clinical Issues", "HeartPulse", "transfusion", "Transfusion"),
      tabItem("quality", "Quality & Cold Chain", "Governance", "ShieldCheck", "quality", "Quality"),
      waitingItem("blood-bank", "BLOOD_BANK"),
      ordersItem("BLOOD_BANK")
    ]
  },
  32: {
    subtitle: "Clinical trial enrollment, eCRFs, adverse events & IP accountability",
    items: [
      ov("Trials Overview", "Brain"),
      actItem("enroll", "Participant Enrollment", "Study Operations", "UserPlus", "Enroll", "enroll"),
      actItem("crf", "Case Report Forms (eCRF)", "Study Operations", "ClipboardList", "CRF", "crf"),
      actItem("ae", "Adverse Events & Safety", "Safety", "AlertTriangle", "Report AE", "ae"),
      actItem("protocol", "Protocols & Dispensing", "Governance", "FileText", "Protocol", "protocol")
    ]
  },
  33: {
    subtitle: "Patient safety incidents, RCA, clinical audits & risk registers",
    items: [
      tabItem("incidents", "Safety Incidents", "Patient Safety", "AlertTriangle", "incidents", "Incidents"),
      tabItem("risks", "Risk Register", "Governance", "ShieldAlert", "risks", "Risk Register"),
      tabItem("capa_audits", "CAPA & Audits", "Improvement", "ClipboardCheck", "capa_audits", "CAPA"),
      tabItem("indicators", "Quality Indicators", "Monitoring", "BarChart3", "indicators", "Indicators"),
      tabItem("rca", "Root Cause Analysis", "Investigations", "GitBranch", "rca", "RCA"),
      tabItem("governance", "Governance & QIP", "Improvement", "Award", "governance", "Governance"),
      tabItem("safety_mm", "Safety Alerts & M&M", "Investigations", "HeartPulse", "safety_mm", "M&M")
    ]
  },
  49: {
    subtitle: "Functional assessments, therapy sessions & rehabilitation goals",
    queueDepartmentId: "PHYSIOTHERAPY",
    items: [
      ov("Therapy Overview", "Activity"),
      actItem("assessment", "Functional Assessment", "Clinical Care", "ClipboardList", "Assessment", "assessment"),
      actItem("plan", "Rehab Care Plans", "Clinical Care", "ListChecks", "Plan", "plan"),
      actItem("session", "Log Therapy Session", "Clinical Care", "PlayCircle", "Session", "session"),
      actItem("outcomes", "Outcomes & Home Program", "Follow-Up", "TrendingUp", "Outcome", "outcome"),
      waitingItem("physiotherapy", "PHYSIOTHERAPY")
    ]
  },
  50: {
    subtitle: "Nutritional screening, therapeutic diets, enteral & TPN management",
    queueDepartmentId: "NUTRITION",
    items: [
      ov("Nutrition Worklist", "UtensilsCrossed"),
      actItem("screening", "Malnutrition Screening", "Assessments", "ClipboardCheck", "Screening", "screening"),
      actItem("plan", "Dietary Care Plans", "Therapeutics", "ListChecks", "Nutrition Plan", "plan"),
      actItem("tpn", "Enteral & TPN", "Therapeutics", "Droplets", "TPN", "tpn"),
      actItem("meals", "Meal Orders & NPO", "Service", "Utensils", "Meal", "meal"),
      waitingItem("nutrition", "NUTRITION")
    ]
  },
  52: {
    subtitle: "Odontogram charting, periodontal exams & dental procedures",
    queueDepartmentId: "DENTAL",
    items: [
      ov("Dental Clinic", "Stethoscope"),
      actItem("chart", "Odontogram Chart", "Clinical Care", "ClipboardList", "Chart", "chart"),
      actItem("periodontal", "Periodontal Exam", "Clinical Care", "Activity", "Periodontal", "periodontal"),
      actItem("procedure", "Dental Procedures", "Treatments", "Wrench", "Procedure", "procedure"),
      actItem("lab", "Dental Lab & Rx", "Orders", "FileText", "Lab", "labCase"),
      waitingItem("dental", "DENTAL")
    ]
  },
  53: {
    subtitle: "HAI surveillance, isolation coordination, CSSD & occupational safety",
    queueDepartmentId: "INFECTION_CONTROL",
    items: [
      tabItem("surveillance", "HAI Surveillance", "Surveillance", "ShieldAlert", "surveillance", "Surveillance"),
      tabItem("audits", "Hand Hygiene & PPE", "Audits", "ClipboardCheck", "audits", "Audits"),
      tabItem("outbreaks", "Outbreaks & Tracing", "Outbreak Control", "AlertTriangle", "outbreaks", "Outbreaks"),
      tabItem("safety", "Occupational Safety", "Staff Safety", "ShieldCheck", "safety", "Safety"),
      tabItem("environment", "CSSD, Waste & Env", "CSSD & Environment", "Sparkles", "environment", "Environment"),
      waitingItem("infection-control", "INFECTION_CONTROL")
    ]
  },
  59: {
    subtitle: "Growth monitoring, IMCI guidelines, immunisations & child safety",
    queueDepartmentId: "PAEDIATRICS",
    items: [
      ov("Paediatrics Desk", "HeartPulse"),
      actItem("imci", "IMCI Triage", "Clinical Care", "Stethoscope", "IMCI", "imci"),
      actItem("growth", "Growth & Development", "Monitoring", "TrendingUp", "Growth", "growth"),
      actItem("immunisation", "Immunisation & AEFI", "Preventive Care", "ShieldCheck", "Immunisation", "immunisation"),
      actItem("dose", "Weight-Based Dosing", "Medications", "Pill", "Dose", "dose"),
      waitingItem("paediatrics", "PAEDIATRICS")
    ]
  },
  // ─── LAYER 3: ADMINISTRATION ───
  13: {
    subtitle: "Patient invoices, cashier drawers, deposits & charge reconciliation",
    queueDepartmentId: "BILLING",
    items: [
      ov("Invoices & Balances", "CreditCard"),
      actItem("audit", "Missed Charge Audit", "Reconciliation", "SearchCheck", "Missed Charge Audit"),
      actItem("shift", "Cashier Shift & Drawer", "Cashier Ops", "Wallet", "Cashier Shift"),
      actItem("deposit", "Patient Deposits", "Cashier Ops", "Banknote", "Record Deposit"),
      actItem("clearance", "Financial Clearance", "Clearance", "ShieldCheck", "Financial Clearance"),
      actItem("bed-bill", "Run Bed Billing", "Automation", "Hospital", "Run Bed Billing")
    ]
  },
  14: {
    subtitle: "Claims workbench, payer contracts, COB, pre-auth & remittances",
    items: [
      tabItem("overview", "Claims Workbench", "Claims", "ShieldAlert", "overview", "Overview"),
      tabItem("payers", "Payers & Plans", "Setup", "Building2", "payers", "Payers"),
      tabItem("contracts", "Payer Contracts", "Setup", "FileText", "contracts", "Contracts"),
      tabItem("cob", "Coverage & COB", "Eligibility", "Layers", "cob", "COB"),
      tabItem("coding", "Pre-Auth & Coding", "Clinical Coding", "Code2", "coding", "Pre-Auth"),
      tabItem("remittance", "Remittance & Denials", "Settlement", "DollarSign", "remittance", "Remittance")
    ]
  },
  44: {
    subtitle: "Days-in-AR analytics, claim follow-up worklists & denial recovery",
    items: [
      ov("RCM KPI Overview", "DollarSign"),
      actItem("followup", "Claim Follow-Ups", "Recovery", "PhoneCall", "Follow", "followup"),
      actItem("denial", "Denial Management", "Recovery", "AlertTriangle", "Denial", "denial")
    ]
  },
  39: {
    subtitle: "Chart of accounts, journals, AP/AR, treasury, budgets & statements",
    items: [
      ov("Accounting Overview", "DollarSign"),
      pathItem("journals", "GL Journal Entries", "General Ledger", "BookOpen", "/finance/journals"),
      actItem("coa", "Chart of Accounts", "General Ledger", "ListTree", "Chart", "coa"),
      actItem("ap", "Accounts Payable", "Payables & Expenses", "Receipt", "AP", "apInvoice"),
      actItem("treasury", "Treasury & Petty Cash", "Cash & Bank", "Landmark", "Petty", "pettyCash"),
      actItem("budget", "Enterprise Budgets", "Planning", "PieChart", "Budget", "entBudget"),
      actItem("statements", "Statements & Periods", "Reporting", "FileSpreadsheet", "Statement", "statement")
    ]
  },
  45: {
    subtitle: "Departmental cost centers, overhead allocation & service pricing",
    items: [
      ov("Cost Overview", "DollarSign"),
      actItem("service", "Service Costing", "Cost Models", "Calculator", "Service", "service"),
      actItem("center", "Cost Centers", "Cost Models", "Building2", "Cost Center", "center"),
      actItem("overhead", "Overhead Allocation", "Cost Models", "Layers", "Overhead", "overhead"),
      actItem("pricing", "Tariff Pricing", "Pricing", "Tag", "Pricing", "pricing")
    ]
  },
  15: {
    subtitle: "Stock catalogue, multi-store batches, requisitions & PO receiving",
    items: [
      tabItem("catalogue", "Stock Catalogue", "Inventory", "Package", "catalogue", "Catalogue"),
      tabItem("stores", "Stores & Batches", "Inventory", "Warehouse", "stores", "Stores"),
      tabItem("requisitions", "Dept Requisitions", "Stock Flow", "ClipboardList", "requisitions", "Requisitions"),
      tabItem("ledger", "Stock Ledger", "Audit", "BookOpen", "ledger", "Ledger"),
      pathItem("po", "Purchase Orders & GRN", "Procurement", "ShoppingCart", "/inventory/purchase-orders")
    ]
  },
  16: {
    subtitle: "Employee directory, licenses, clinical privileges & leave tracking",
    items: [
      tabItem("directory", "Staff Directory", "Workforce", "Users", "directory", "Directory"),
      tabItem("credentials", "Credentials & Privileges", "Compliance", "BadgeCheck", "credentials", "Credentials"),
      tabItem("operations", "Leave & HR Operations", "Operations", "CalendarDays", "operations", "Operations")
    ]
  },
  66: {
    subtitle: "Kenyan PAYE, NSSF, SHIF, housing levy & salary batch disbursement",
    items: [
      ov("Payroll Overview", "CreditCard"),
      actItem("run", "Generate Payslip", "Pay Runs", "Play", "Generate Payslip", "run"),
      actItem("hr", "HR Directory", "Navigation", "Users", "Back to HR", "hr")
    ]
  },
  40: {
    subtitle: "Duty rosters, shift swaps, establishment ceilings & skill-mix",
    items: [
      tabItem("rosters", "Duty Rosters", "Scheduling", "Calendar", "rosters", "Rosters"),
      tabItem("swaps", "Shift Swaps & On-Call", "Scheduling", "ArrowRightLeft", "swaps", "Swaps"),
      tabItem("planning", "Forecast & Establishments", "Workforce Plan", "TrendingUp", "planning", "Planning"),
      tabItem("policy", "Overtime & Policies", "Governance", "ShieldCheck", "policy", "Policy")
    ]
  },
  17: {
    subtitle: "Medical staff credentialing, clinical privileges & on-call schedules",
    items: [
      ov("Doctor Directory", "UserCheck"),
      actItem("profile", "New Doctor Profile", "Onboarding", "UserPlus", "Profile", "profile"),
      actItem("privilege", "Clinical Privileges", "Governance", "Award", "Privilege", "privilege"),
      actItem("oncall", "On-Call Rota", "Scheduling", "CalendarClock", "On-Call", "oncall"),
      actItem("cme", "CME & Credentials", "Compliance", "GraduationCap", "CME", "cme")
    ]
  },
  18: {
    subtitle: "Physical assets, work orders, organization hierarchy & departments",
    items: [
      tabItem("assets", "Equipment & Assets", "Asset Lifecycle", "Hospital", "assets", "Assets"),
      pathItem("work-orders", "Repair Work Orders", "Maintenance", "Wrench", "/facilities/work-orders"),
      tabItem("org", "Departments & Org Units", "Facility Setup", "Building2", "org", "Departments")
    ]
  },
  61: {
    subtitle: "Medical device fleet, preventive calibrations, safety holds & recalls",
    items: [
      ov("Device Inventory", "Cpu"),
      actItem("calibration", "Calibrations & PM", "Maintenance", "Settings2", "Calibration", "calibration"),
      actItem("interface", "Analyser Interfaces", "Connectivity", "Cable", "Interface", "interface"),
      actItem("safety", "Safety Holds & Recalls", "Patient Safety", "ShieldAlert", "Safety Hold", "safety"),
      actItem("commission", "Commission & Transfer", "Lifecycle", "GitMerge", "Commission", "commission"),
      actItem("incident", "Device Incidents", "Governance", "AlertTriangle", "Incident", "incident")
    ]
  },
  // ─── LAYER 4: TECHNOLOGY & INTELLIGENCE ───
  19: {
    subtitle: "Statutory MoH/DHIS2 returns, clinical & financial reports",
    items: [
      ov("Reports Center", "FileText"),
      actItem("moh", "MoH / DHIS2 Returns", "Statutory", "Landmark", "MoH", "moh"),
      actItem("builder", "Custom Report Builder", "Analytics", "Sliders", "Builder", "builder")
    ]
  },
  46: {
    subtitle: "Executive hospital KPIs, occupancy, revenue & throughput trends",
    items: [
      ov("Executive Summary", "Crown"),
      actItem("widget", "Configure Widgets", "Customization", "LayoutGrid", "Widget", "widget")
    ]
  },
  23: {
    subtitle: "Predictive clinical risk models, Medilink AI Central & assistant",
    items: [
      ov("AI Analytics Overview", "Brain"),
      pathItem("ai-central", "AI Central Workbench", "Workspaces", "Sparkles", "/ai-central"),
      pathItem("ai-chat", "Medilink AI Assistant", "Workspaces", "Bot", "/ai-chat"),
      actItem("care", "Care Gap Insights", "Models", "Activity", "Care", "care")
    ]
  },
  21: {
    subtitle: "Virtual video consultations, async reviews & remote consents",
    items: [
      ov("Telemedicine Queue", "Video"),
      actItem("create", "New Session", "Consultations", "CalendarPlus", "New Session", "create"),
      actItem("room", "Launch Video Room", "Consultations", "MonitorPlay", "Room", "room"),
      actItem("async", "Async Case Review", "Consultations", "MessageSquare", "Async", "async"),
      actItem("consent", "Tele-Consent & Files", "Governance", "ShieldCheck", "Consent", "consent")
    ]
  },
  24: {
    subtitle: "Patient portal enrollment, online appointment requests & feedback",
    items: [
      ov("Portal Accounts", "Users"),
      pathItem("portal-appts", "Portal Appointments", "Services", "Calendar", "/portal/appointments"),
      actItem("register", "Grant Portal Access", "Access", "UserPlus", "Grant Access", "register"),
      actItem("request", "Request Records", "Governance", "FileText", "Request Records", "request")
    ]
  },
  22: {
    subtitle: "Tamper-evident audit chain hashes, verification & security proofs",
    items: [
      ov("Audit Chain Overview", "ShieldAlert"),
      actItem("verify", "Verify Hash Proof", "Integrity", "CheckCircle2", "Verify", "verify"),
      actItem("submit", "Anchor Batch Proof", "Integrity", "Lock", "Submit", "submit"),
      actItem("incident", "Chain Incidents", "Security", "AlertTriangle", "Incident", "incident")
    ]
  },
  20: {
    subtitle: "Hospital staff accounts, RBAC role assignments & access sessions",
    adminOnly: true,
    items: [
      ov("Users & Roles Overview", "ShieldAlert"),
      actItem("create-user", "Create Staff User", "Access Control", "UserPlus", "New User", "create-user", true),
      actItem("roles", "Role Matrix & RBAC", "Access Control", "KeyRound", "Role", "roles", true)
    ]
  },
  41: {
    subtitle: "IT infrastructure, cybersecurity, SIEM, backups, DR & patching",
    items: [
      tabItem("assets", "IT Asset Inventory", "Infrastructure", "Server", "ASSETS", "Assets"),
      tabItem("security", "Security & SIEM", "Cybersecurity", "ShieldAlert", "SECURITY", "Security"),
      tabItem("backups", "Backups & Restore", "Continuity", "DatabaseBackup", "BACKUPS", "Backups"),
      tabItem("incidents", "IT & DR Incidents", "Continuity", "AlertTriangle", "INCIDENTS", "Incidents"),
      tabItem("licenses", "Software Licenses", "Compliance", "KeyRound", "LICENSES", "Licenses"),
      tabItem("risk", "IT Risk & Vulns", "Governance", "ShieldCheck", "RISK", "Risk")
    ]
  },
  34: {
    subtitle: "M-PESA Daraja, FHIR R4, SHA claims, KHIS/DHIS2, HL7 & webhooks",
    items: [
      tabItem("overview", "Health Overview", "Status", "Activity", "overview", "Overview"),
      tabItem("payments", "M-PESA Daraja", "Gateways", "HeartPulse", "payments", "M-PESA"),
      tabItem("fhir", "FHIR R4 API", "Interoperability", "Code2", "fhir", "FHIR R4"),
      tabItem("providers", "Providers", "Connectors", "Network", "providers", "Providers"),
      tabItem("submissions", "Claims / DHIS2", "Connectors", "Send", "submissions", "Claims / DHIS2"),
      tabItem("hl7", "HL7 / Lab Dead-Letters", "Interoperability", "FlaskConical", "hl7", "HL7 / Lab"),
      tabItem("sync", "Sync Queue", "Monitoring", "RotateCcw", "sync", "Sync Queue"),
      tabItem("webhooks", "Webhooks", "Monitoring", "Webhook", "webhooks", "Webhooks"),
      tabItem("sandbox", "Environments", "Configuration", "Globe2", "sandbox", "Environments"),
      tabItem("mappings", "Code Mappings", "Configuration", "Code2", "mappings", "Mappings"),
      tabItem("logs", "Audit Logs", "Audit", "Database", "logs", "Audit Logs")
    ]
  },
  47: {
    subtitle: "Cross-module clinical order routing, workflows & escalation chains",
    items: [
      ov("Workflow Monitor", "ArrowRightLeft"),
      actItem("task", "Route Tasks", "Orchestration", "ListChecks", "Task", "task"),
      actItem("chain", "Approval Chains", "Configuration", "GitBranch", "Chain", "chain"),
      actItem("escalation", "Escalations & Events", "Monitoring", "AlertTriangle", "Escalation", "escalation")
    ]
  },
  54: {
    subtitle: "Informed patient consent registry, verification & withdrawals",
    items: [
      ov("Consent Registry", "FileText"),
      actItem("request", "New Consent Request", "Workflows", "FilePlus", "Request", "request"),
      actItem("verify", "Verify Consent", "Workflows", "ShieldCheck", "Verify", "verify"),
      actItem("withdraw", "Record Withdrawal", "Governance", "Ban", "Withdraw", "withdrawal"),
      actItem("template", "Consent Templates", "Administration", "BookOpen", "Template", "template")
    ]
  },
  57: {
    subtitle: "Enterprise clinical document archive, versions, holds & retention",
    items: [
      ov("Document Repository", "FileText"),
      actItem("upload", "Upload Document", "Authoring", "Upload", "Upload", "upload"),
      actItem("templates", "Template Library", "Authoring", "Copy", "Templates", "templates"),
      actItem("hold", "Legal Holds & Retention", "Governance", "Lock", "Hold", "hold")
    ]
  },
  58: {
    subtitle: "SMS, WhatsApp & email outbound notifications and opt-in rules",
    items: [
      ov("Message History", "MessageCircle"),
      actItem("send", "Send Message", "Messaging", "Send", "Send Message", "send"),
      actItem("template", "Notification Templates", "Configuration", "FileText", "New Template", "template"),
      actItem("campaign", "Patient Campaigns", "Outreach", "Megaphone", "New Campaign", "campaign"),
      actItem("preference", "Opt-In Preferences", "Compliance", "Settings2", "Preferences", "preference")
    ]
  },
  71: {
    subtitle: "Inbound/outbound triage desk, call queues & patient follow-ups",
    items: [
      tabItem("overview", "Call Overview", "Workspace", "PhoneCall", "overview", "Overview"),
      tabItem("workspace", "Agent Console", "Telephony", "Headphones", "workspace", "Workspace"),
      tabItem("queues", "Call Queues", "Telephony", "UsersRound", "queues", "Queues"),
      tabItem("follow-ups", "Follow-ups & Campaigns", "Outreach", "Megaphone", "follow-ups", "Follow-ups"),
      tabItem("patients", "Patient Calls", "Directory", "Users", "patients", "Patients"),
      tabItem("analytics", "Call Analytics", "Reporting", "BarChart3", "analytics", "Analytics"),
      tabItem("settings", "Telephony Settings", "Administration", "Settings2", "settings", "Settings")
    ]
  },
  62: {
    subtitle: "Patient safety events, RCA/CAPA governance & accreditation standards",
    items: [
      tabItem("safety", "Safety Events", "Patient Safety", "AlertTriangle", "SAFETY", "Safety Events"),
      tabItem("rca", "RCA & CAPA", "Investigations", "GitBranch", "RCA", "RCA & CAPA"),
      tabItem("quality", "Clinical Audits", "Compliance", "ClipboardCheck", "QUALITY", "Clinical Audits"),
      tabItem("accreditation", "Accreditation (KQMH)", "Compliance", "Award", "ACCREDITATION", "Accreditation"),
      tabItem("risk", "Risk Register", "Governance", "ShieldAlert", "RISK", "Risk Register"),
      tabItem("controls", "Platform Controls", "Governance", "Lock", "CONTROLS", "Controls"),
      tabItem("continuity", "DR & MPI Duplicate", "Continuity", "DatabaseBackup", "CONTINUITY", "DR & MPI")
    ]
  },
  65: {
    subtitle: "Enterprise hospital initialization, facility branding & module defaults",
    adminOnly: true,
    items: [
      ov("Setup Sections", "Settings2")
    ]
  },
  64: {
    subtitle: "Legacy HMIS data import, CSV/JSON validation & backfill batches",
    adminOnly: true,
    items: [
      ov("Migration Center", "Upload")
    ]
  },
  // ─── LAYER 5: SUPPORT SERVICES ───
  29: {
    subtitle: "Internal IT & facility support tickets, SLAs & resolution queue",
    items: [
      ov("Ticket Queue", "HelpCircle"),
      actItem("new-ticket", "Create Routed Ticket", "Support", "Plus", "Create Routed Ticket", "new-ticket")
    ]
  },
  63: {
    subtitle: "Vendor contracts, SLA tickets & outsourced maintenance support",
    items: [
      ov("Operations Desk", "Briefcase"),
      actItem("vendor", "Vendor Tickets", "Operations", "ClipboardList", "Ticket")
    ]
  },
  30: {
    subtitle: "Hospital canteen POS, meal orders, menu catalogue & daily totals",
    items: [
      ov("Canteen POS", "UtensilsCrossed"),
      actItem("menu", "Menu Catalogue", "Operations", "BookOpen", "Menu")
    ]
  },
  31: {
    subtitle: "Patient complaints, compliments & satisfaction follow-up workflows",
    items: [
      ov("Feedback Register", "ClipboardCheck"),
      actItem("complaint", "Log Complaint / Feedback", "Intake", "MessageSquarePlus", "Complaint", "complaint"),
      actItem("response", "Record Response", "Resolution", "CheckCircle2", "Response", "response")
    ]
  },
  43: {
    subtitle: "Mortality reviews, clinical protocols, risk alerts & doctor oversight",
    items: [
      ov("Director Overview", "Crown"),
      actItem("protocol", "Clinical Protocols", "Standards", "FileText", "Clinical Protocol", "clinical-protocols"),
      actItem("mortality", "Mortality & M&M", "Reviews", "HeartPulse", "Mortality Review", "mortality-reviews"),
      actItem("risk", "Clinical Risk Alerts", "Safety", "ShieldAlert", "Risk Alert", "clinical-risk-alerts"),
      actItem("drug", "Restricted Drug Approval", "Approvals", "Pill", "Restricted Drug Approval", "restricted-drug-approvals")
    ]
  },
  56: {
    subtitle: "CHW registration, household field visits, referrals & surveillance",
    items: [
      ov("CHW Command", "UsersRound"),
      evtItem("chw", "Register CHW", "Field Team", "UserPlus", "hmis:community-sidebar-action", { action: "chw" }),
      evtItem("visit", "Log Field Visit", "Field Operations", "ClipboardList", "hmis:community-sidebar-action", { action: "visit" }),
      evtItem("referral", "Issue Referral", "Field Operations", "Send", "hmis:community-sidebar-action", { action: "referral" }),
      evtItem("attendance", "Referral Feedback", "Follow-Up", "Handshake", "hmis:community-sidebar-action", { action: "attendance" }),
      evtItem("surveillance", "Surveillance Return", "Reporting", "ShieldAlert", "hmis:community-sidebar-action", { action: "surveillance" }),
      evtItem("operations", "Operational Registers", "Registers", "Settings2", "hmis:community-sidebar-action", { action: "operations" })
    ]
  },
  60: {
    subtitle: "Home care plans, route dispatch, GPS check-in & clinical escalations",
    items: [
      ov("Home Care Desk", "Home"),
      evtItem("dispatch", "Dispatch Route", "Logistics", "Navigation", "hmis:home-care-sidebar-action", { action: "dispatch" }),
      evtItem("checkin", "GPS Check In", "Field Visits", "MapPin", "hmis:home-care-sidebar-action", { action: "checkin" }),
      evtItem("checkout", "Complete Visit", "Field Visits", "CheckCircle2", "hmis:home-care-sidebar-action", { action: "checkout" }),
      evtItem("visitStatus", "Visit Status", "Care Plans", "ListChecks", "hmis:home-care-sidebar-action", { action: "visitStatus" }),
      evtItem("escalation", "Escalate Patient", "Clinical Safety", "AlertTriangle", "hmis:home-care-sidebar-action", { action: "escalation" }),
      evtItem("operation", "Care Records", "Clinical Care", "ClipboardList", "hmis:home-care-sidebar-action", { action: "operation" })
    ]
  }
};
function getModuleWorkspaceConfig(moduleId) {
  const catalog = MODULE_BY_ID.get(moduleId);
  if (!catalog) return null;
  const spec = MODULE_ITEMS_BY_ID[moduleId];
  return {
    moduleId: catalog.id,
    title: catalog.name.replace(/\n/g, " "),
    layer: catalog.layer,
    subtitle: spec?.subtitle || `${catalog.layer} workspace`,
    queueDepartmentId: spec?.queueDepartmentId,
    orderDestination: spec?.orderDestination,
    items: spec?.items || [ov()]
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  getModuleWorkspaceConfig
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
