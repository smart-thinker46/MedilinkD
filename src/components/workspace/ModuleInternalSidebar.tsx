import React, { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  Ambulance,
  ArrowRightLeft,
  Award,
  Baby,
  Ban,
  Banknote,
  BarChart3,
  Barcode,
  BedDouble,
  BookOpen,
  BookOpenCheck,
  Bot,
  Brain,
  Briefcase,
  Building2,
  Cable,
  Calculator,
  Calendar,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Code2,
  Copy,
  Cpu,
  CreditCard,
  Crown,
  Database,
  DatabaseBackup,
  DollarSign,
  Droplets,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  FolderOpen,
  Gauge,
  GitBranch,
  GitMerge,
  Globe2,
  GraduationCap,
  Grid,
  Handshake,
  Headphones,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  History,
  Home,
  Hospital,
  IdCard,
  Inbox,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  ListChecks,
  ListTree,
  Lock,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  MessageSquarePlus,
  Monitor,
  MonitorPlay,
  Navigation,
  Network,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  PieChart,
  Pill,
  Play,
  PlayCircle,
  Plus,
  Receipt,
  RotateCcw,
  SearchCheck,
  Send,
  Server,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Siren,
  Sliders,
  Sparkles,
  Stethoscope,
  Sun,
  Tag,
  TestTube,
  TestTube2,
  Thermometer,
  TrendingUp,
  Truck,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
  UserX,
  Utensils,
  UtensilsCrossed,
  Video,
  Volume2,
  Wallet,
  Warehouse,
  Webhook,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { getModuleIcon } from "../../lib/moduleIconMap";
import type { ModuleWorkspaceConfig, WorkspaceNavItem } from "../../modules/moduleWorkspaceConfig";

const ICON_MAP: Record<string, LucideIcon> = {
  Activity,
  AlertTriangle,
  Ambulance,
  ArrowRightLeft,
  Award,
  Baby,
  Ban,
  Banknote,
  BarChart3,
  Barcode,
  BedDouble,
  BookOpen,
  BookOpenCheck,
  Bot,
  Brain,
  Briefcase,
  Building2,
  Cable,
  Calculator,
  Calendar,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Code2,
  Copy,
  Cpu,
  CreditCard,
  Crown,
  Database,
  DatabaseBackup,
  DollarSign,
  Droplets,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  FolderOpen,
  Gauge,
  GitBranch,
  GitMerge,
  Globe2,
  GraduationCap,
  Grid,
  Handshake,
  Headphones,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  History,
  Home,
  Hospital,
  IdCard,
  Inbox,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  ListChecks,
  ListTree,
  Lock,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  MessageSquarePlus,
  Monitor,
  MonitorPlay,
  Navigation,
  Network,
  Package,
  PhoneCall,
  PieChart,
  Pill,
  Play,
  PlayCircle,
  Plus,
  Receipt,
  RotateCcw,
  SearchCheck,
  Send,
  Server,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Siren,
  Sliders,
  Sparkles,
  Stethoscope,
  Sun,
  Tag,
  TestTube,
  TestTube2,
  Thermometer,
  TrendingUp,
  Truck,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
  UserX,
  Utensils,
  UtensilsCrossed,
  Video,
  Volume2,
  Wallet,
  Warehouse,
  Webhook,
  Wrench,
};

type ModuleInternalSidebarProps = {
  config: ModuleWorkspaceConfig;
  collapsed: boolean;
  mobileOpen: boolean;
  activeItemId: string;
  waitingCount: number;
  orderCount: number;
  isAdmin: boolean;
  onToggleCollapse: () => void;
  onSelectItem: (item: WorkspaceNavItem) => void;
  onCloseMobile: () => void;
};

export function ModuleInternalSidebar({
  config,
  collapsed,
  mobileOpen,
  activeItemId,
  waitingCount,
  orderCount,
  isAdmin,
  onToggleCollapse,
  onSelectItem,
  onCloseMobile,
}: ModuleInternalSidebarProps) {
  const HeaderIcon = getModuleIcon(config.moduleId);

  const grouped = useMemo(() => {
    const visible = config.items.filter((item) => !item.adminOnly || isAdmin);
    const groups = new Map<string, WorkspaceNavItem[]>();
    for (const item of visible) {
      const list = groups.get(item.group) || [];
      list.push(item);
      groups.set(item.group, list);
    }
    return Array.from(groups.entries());
  }, [config.items, isAdmin]);

  return (
    <>
      {mobileOpen ? (
        <div
          className="ml-mod-mobile-backdrop"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      ) : null}
      <aside
        className={`ml-mod-sidebar ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-mobile-open" : ""}`}
        aria-label={`${config.title} module navigation`}
      >
        <div className="ml-mod-sidebar-head">
          {!collapsed ? (
            <div className="ml-mod-identity" title={config.title}>
              <span className="ml-mod-icon-badge" aria-hidden="true">
                <HeaderIcon size={17} />
              </span>
              <div className="ml-mod-identity-text">
                <strong>{config.title}</strong>
                <span>{config.layer}</span>
              </div>
            </div>
          ) : (
            <span className="ml-mod-icon-badge" title={config.title} aria-hidden="true">
              <HeaderIcon size={17} />
            </span>
          )}
          <button
            type="button"
            className="ml-mod-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? `Expand ${config.title} sidebar` : `Collapse ${config.title} sidebar`}
            title={collapsed ? "Expand module navigation" : "Collapse module navigation"}
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        <nav className="ml-mod-sidebar-nav" aria-label={`${config.title} sections`}>
          {grouped.map(([groupName, items]) => (
            <div key={groupName} className="ml-mod-nav-group">
              {!collapsed ? (
                <div className="ml-mod-nav-group-label">{groupName}</div>
              ) : null}
              {items.map((item) => {
                const Icon = ICON_MAP[item.icon] || LayoutDashboard;
                const isActive = activeItemId === item.id;
                const badgeValue =
                  item.badgeSource === "waiting"
                    ? waitingCount
                    : item.badgeSource === "orders"
                    ? orderCount
                    : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`ml-mod-nav-btn ${isActive ? "is-active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    title={item.label}
                    onClick={() => {
                      onSelectItem(item);
                      onCloseMobile();
                    }}
                  >
                    <span className="ml-mod-nav-btn-left">
                      <Icon size={16} aria-hidden="true" />
                      {!collapsed ? <span>{item.label}</span> : null}
                    </span>
                    {!collapsed && badgeValue !== null && badgeValue > 0 ? (
                      <span className="ml-mod-nav-badge is-highlight">{badgeValue}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {!collapsed ? (
          <div className="ml-mod-sidebar-foot">
            <div style={{ fontSize: "0.71rem", color: "var(--ml-text-muted)", lineHeight: 1.35 }}>
              {config.subtitle}
            </div>
          </div>
        ) : null}
      </aside>
    </>
  );
}
