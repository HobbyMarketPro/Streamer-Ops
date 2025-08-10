import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download,
  Upload,
  PlusCircle,
  CalendarDays,
  Users,
  Calculator as CalcIcon,
  FileSpreadsheet,
  ChevronDown,
  ChevronRight,
  Edit3,
  Save,
  X,
  DollarSign,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
// Inline presets so we don't depend on an external JSON file.
// If a preset for a given sport/year is empty, the calculator will
// auto-equalize percentages to 100% (and show a toast).
const TEAM_PRESETS_JSON: any = {
  NFL: {
    2025: {},
    2024: {},
    2023: {},
    2022: {},
    2021: {},
    2020: {},
  },
  NBA: {
    2025: {},
    2024: {},
    2023: {},
    2022: {},
    2021: {},
    2020: {},
  },
};

/* ======================= THEME ======================= */
const colors = {
  ink: "#131129",
  surface: "#1d1932",
  primary: "#6f4ff2",
  lime: "#dced31",
  border: "#2a2741",
  text: "#e7e6f3",
  textMuted: "#b6b3d1",
  tableAlt: "#1b1730",
  chartGross: "#6f4ff2",
  chartNet: "#dced31",
  chartProfit: "#6f4ff2", // ← no red anywhere
};

const softCard: React.CSSProperties = {
  background:
    "linear-gradient(180deg, rgba(111,79,242,0.06), rgba(111,79,242,0.02))",
  border: `1px solid ${colors.border}`,
  boxShadow: "0 10px 30px rgba(0,0,0,.35)",
  borderRadius: 16,
};

/* ======================= TYPES ======================= */
type CalendarRow = {
  status: "In progress" | "Completed" | "Did not fill";
  date: string;
  productDescription: string;
  poNumber?: string;
  breaker?: string;
  invoicePrice?: number;
  marketPrice?: number;
  gmPercent?: number;
  grossRevenue?: number;
  giveawayShipping?: number; // $ amount
  packages?: number;
  shippingCost?: number;
  feePct?: number; // %
  fees?: number;
  finalNetRevenue?: number;
  breakerHrs?: number;
  hourlyRate?: number;
  breakerPay?: number;
  grossNetProfit?: number;
  finalNetProfit?: number;
};

type ProfitRow = {
  date: string;
  person1?: number;
  checking?: number;
  savings?: number;
  creditCard1?: number;
  custom: Record<string, number | undefined>;
};

type InvoiceRow = {
  date: string;
  poNumber: string;
  description: string;
  qty: number;
  priceAfterTaxShipping: number;
  pfb?: number;
  investorDividend?: number;
  qtyBought?: number;
  qtySold?: number;
  qtyRemaining?: number; // derived
  paidToAccounts?: number;
  readyToPay?: number; // derived
  paymentMethod?: string;
  earnedAmount?: number;
  remainingAmount?: number; // derived
  totalCost?: number;
};

type TeamRow = {
  team: string;
  pct: number; // 0..100
  costShare: number; // derived
  askShare: number; // derived
  rounded: number; // editable
};

type Sport = "NFL" | "NBA";
type YearKey = 2020 | 2021 | 2022 | 2023 | 2024 | 2025;

/* ======================= DEMO STARTER ROWS ======================= */
const demoCalendar: CalendarRow[] = [
  {
    status: "In progress",
    date: "2025-08-14",
    productDescription: "2025 Luminance NFL Mixer (2x) PYT",
    poNumber: "201",
    breaker: "Ben/Ren",
    invoicePrice: 1250,
    marketPrice: 0,
    grossRevenue: 2450,
    giveawayShipping: 0,
    packages: 28,
    shippingCost: 120,
    feePct: 10,
    breakerHrs: 6.5,
    hourlyRate: 20,
  },
];

const demoProfit: ProfitRow[] = [
  {
    date: "2025-04-01",
    person1: 300,
    checking: 100,
    savings: 50,
    creditCard1: 241.37,
    custom: {},
  },
];

const demoInvoices: InvoiceRow[] = [
  {
    date: "2025-07-11",
    poNumber: "187",
    description: "2024 Select NFL Blasters",
    qty: 40,
    priceAfterTaxShipping: 1854,
    pfb: 46.58,
    investorDividend: 0.27,
    qtyBought: 40,
    qtySold: 40,
    paidToAccounts: 1863.27,
    paymentMethod: "3675",
    earnedAmount: 1863.27,
    totalCost: 1863.27,
  },
];

/* ======================= TEAMS ======================= */
const NFL_TEAMS = [
  "Arizona Cardinals",
  "Atlanta Falcons",
  "Baltimore Ravens",
  "Buffalo Bills",
  "Carolina Panthers",
  "Chicago Bears",
  "Cincinnati Bengals",
  "Cleveland Browns",
  "Dallas Cowboys",
  "Denver Broncos",
  "Detroit Lions",
  "Green Bay Packers",
  "Houston Texans",
  "Indianapolis Colts",
  "Jacksonville Jaguars",
  "Kansas City Chiefs",
  "Las Vegas Raiders",
  "Los Angeles Chargers",
  "Los Angeles Rams",
  "Miami Dolphins",
  "Minnesota Vikings",
  "New England Patriots",
  "New Orleans Saints",
  "New York Giants",
  "New York Jets",
  "Philadelphia Eagles",
  "Pittsburgh Steelers",
  "San Francisco 49ers",
  "Seattle Seahawks",
  "Tampa Bay Buccaneers",
  "Tennessee Titans",
  "Washington Commanders",
];

const NBA_TEAMS = [
  "Atlanta Hawks",
  "Boston Celtics",
  "Brooklyn Nets",
  "Charlotte Hornets",
  "Chicago Bulls",
  "Cleveland Cavaliers",
  "Dallas Mavericks",
  "Denver Nuggets",
  "Detroit Pistons",
  "Golden State Warriors",
  "Houston Rockets",
  "Indiana Pacers",
  "LA Clippers",
  "LA Lakers",
  "Memphis Grizzlies",
  "Miami Heat",
  "Milwaukee Bucks",
  "Minnesota Timberwolves",
  "New Orleans Pelicans",
  "New York Knicks",
  "Oklahoma City Thunder",
  "Orlando Magic",
  "Philadelphia 76ers",
  "Phoenix Suns",
  "Portland Trailblazers",
  "Sacramento Kings",
  "San Antonio Spurs",
  "Toronto Raptors",
  "Utah Jazz",
  "Washington Wizards",
];

/* ======================= PRESETS (from your JSON) ======================= */
type PresetMap = Record<
  Sport,
  Partial<Record<YearKey, Record<string, number>>>
>;
const TEAM_PRESETS: PresetMap = TEAM_PRESETS_JSON as PresetMap;

/* ======================= UTIL & TOAST ======================= */
const sum = (arr: number[]) => arr.reduce((a, b) => a + (b || 0), 0);

const useToast = () => {
  const [msg, setMsg] = useState<string | null>(null);
  const show = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 2100);
  };
  const Toast = () => (
    <AnimatePresence>
      {msg && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          style={{
            position: "fixed",
            bottom: 18,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#150f2d",
            color: colors.text,
            border: `1px solid ${colors.border}`,
            borderRadius: 12,
            padding: "10px 14px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            boxShadow: "0 10px 30px rgba(0,0,0,.35)",
            zIndex: 9999,
          }}
        >
          <Info size={16} color={colors.lime} />
          <span style={{ fontSize: 13 }}>{msg}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
  return { show, Toast };
};

function Currency({ v }: { v?: number }) {
  if (v == null || Number.isNaN(v)) return <span />;
  return (
    <span>
      $
      {Number(v).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}
    </span>
  );
}
function Divider() {
  return (
    <div style={{ height: 1, background: colors.border, margin: "12px 0" }} />
  );
}

/* ======================= UI PRIMS ======================= */
function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        background: colors.surface,
        borderRadius: 16,
        border: `1px solid ${colors.border}`,
        boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
      }}
    >
      <header
        style={{
          padding: 14,
          borderBottom: `1px solid ${colors.border}`,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        {icon}
        <h2 style={{ color: colors.text, fontSize: 18, fontWeight: 700 }}>
          {title}
        </h2>
      </header>
      <div style={{ padding: 16 }}>{children}</div>
    </motion.section>
  );
}
function Pill({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "10px 14px",
        borderRadius: 999,
        background: active ? colors.primary : "transparent",
        color: active ? "#fff" : colors.text,
        border: `1px solid ${active ? colors.primary : colors.border}`,
        boxShadow: active ? "0 6px 16px rgba(111,79,242,0.35)" : "none",
        cursor: "pointer",
        fontWeight: 600,
        fontSize: 13,
        transition: "transform .05s ease",
      }}
      onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.98)")}
      onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
    >
      {children}
    </button>
  );
}
function Table({
  columns,
  children,
  onHeaderRef,
}: {
  columns: string[];
  children: React.ReactNode;
  onHeaderRef?: (el: HTMLTableSectionElement | null) => void;
}) {
  return (
    <div
      style={{
        overflowX: "auto",
        borderRadius: 12,
        border: `1px solid ${colors.border}`,
      }}
    >
      <table
        style={{
          width: "100%",
          minWidth: 900,
          borderCollapse: "separate",
          borderSpacing: 0,
          color: colors.text,
        }}
      >
        <thead
          ref={onHeaderRef || (() => {})}
          style={{
            position: "sticky",
            top: 0,
            zIndex: 1,
            background: colors.surface,
          }}
        >
          <tr>
            {columns.map((c, i) => (
              <th
                key={i}
                style={{
                  textAlign: "left",
                  padding: "10px 12px",
                  fontSize: 12,
                  color: colors.lime,
                  whiteSpace: "nowrap",
                  borderBottom: `1px solid ${colors.border}`,
                }}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
function Row({
  children,
  zebra,
}: {
  children: React.ReactNode;
  zebra?: boolean;
}) {
  return (
    <tr
      style={{
        background: zebra ? colors.tableAlt : "transparent",
        borderBottom: `1px solid ${colors.border}`,
      }}
    >
      {children}
    </tr>
  );
}
function Cell({
  children,
  colSpan,
}: {
  children: React.ReactNode;
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      style={{
        padding: "10px 12px",
        fontSize: 13,
        color: colors.text,
        verticalAlign: "top",
        borderBottom: `1px solid ${colors.border}`,
      }}
    >
      {children}
    </td>
  );
}
function Label({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ fontSize: 12, color: colors.textMuted, display: "block" }}>
      {children}
    </label>
  );
}
function CTA({
  tone = "primary",
  onClick,
  children,
}: {
  tone?: "primary" | "danger" | "ghost";
  onClick?: () => void;
  children: React.ReactNode;
}) {
  const bg =
    tone === "danger"
      ? "#ff312e"
      : tone === "ghost"
      ? "transparent"
      : colors.ink;
  const color = tone === "ghost" ? colors.text : "#fff";
  const border = tone === "ghost" ? colors.border : "transparent";
  return (
    <button
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "10px 14px",
        borderRadius: 12,
        background: bg,
        color,
        border: `1px solid ${border}`,
        cursor: "pointer",
        fontWeight: 600,
      }}
    >
      {children}
    </button>
  );
}
function GroupToggle({
  label,
  open,
  onToggle,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 10px",
        borderRadius: 10,
        border: `1px solid ${colors.border}`,
        background: colors.ink,
        color: colors.text,
      }}
    >
      {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      <span style={{ fontSize: 12, fontWeight: 600 }}>{label}</span>
    </button>
  );
}
const StatusChip = ({ s }: { s: CalendarRow["status"] }) => {
  const map = {
    "In progress": { bg: "rgba(220,237,49,0.15)", fg: colors.lime },
    Completed: { bg: "rgba(111,79,242,0.18)", fg: colors.primary },
    "Did not fill": { bg: "rgba(255,49,46,0.18)", fg: "#ff7a78" },
  } as const;
  const t = map[s];
  return (
    <span
      style={{
        padding: "4px 8px",
        borderRadius: 999,
        background: t.bg,
        color: t.fg,
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      {s}
    </span>
  );
};

/* ======================= FORMULAS ======================= */
function calcCalendarDerived(src: CalendarRow): CalendarRow {
  const invoice = src.invoicePrice || 0;
  const gross = src.grossRevenue || 0;
  const ship = src.shippingCost || 0;
  const feePct = src.feePct || 0;
  const fees = +(gross * (feePct / 100)).toFixed(2);
  const finalNetRevenue = +(gross - ship - fees).toFixed(2);
  const gmPercent =
    gross > 0 ? +(((gross - invoice) / gross) * 100).toFixed(1) : undefined;
  const breakerPay = +((src.breakerHrs || 0) * (src.hourlyRate || 0)).toFixed(
    2
  );
  const grossNetProfit = +(finalNetRevenue - invoice).toFixed(2);
  const finalNetProfit = +(
    grossNetProfit -
    breakerPay -
    (src.giveawayShipping || 0)
  ).toFixed(2);
  return {
    ...src,
    gmPercent,
    fees,
    finalNetRevenue,
    breakerPay,
    grossNetProfit,
    finalNetProfit,
  };
}

/* ======================= DASHBOARD ======================= */
type MonthAgg = {
  month: string;
  gross: number;
  fees: number;
  net: number;
  profit: number;
};
function aggregateByMonth(rows: CalendarRow[]): MonthAgg[] {
  const fmt = (d: string) => {
    if (!d) return "Unknown";
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return "Unknown";
    return dt.toLocaleString(undefined, { month: "short", year: "numeric" });
  };
  const map = new Map<string, MonthAgg>();
  for (const r of rows) {
    const key = fmt(r.date);
    if (!map.has(key))
      map.set(key, { month: key, gross: 0, fees: 0, net: 0, profit: 0 });
    const m = map.get(key)!;
    m.gross += r.grossRevenue || 0;
    m.fees += r.fees || 0;
    m.net += r.finalNetRevenue || 0;
    m.profit += r.finalNetProfit || 0;
  }
  return Array.from(map.values());
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const start = display;
    const end = value;
    const diff = end - start;
    const dur = 300;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(Math.max((t - t0) / dur, 0), 1);
      setDisplay(start + diff * p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <Currency v={display} />;
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ ...softCard, minWidth: 220, padding: 16 }}>
      <div style={{ fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontWeight: 700, color: colors.text, fontSize: 20 }}>
        <AnimatedNumber value={value} />
      </div>
    </div>
  );
}

function KpiStrip({ rows }: { rows: CalendarRow[] }) {
  const gross = sum(rows.map((r) => r.grossRevenue || 0));
  const fees = sum(rows.map((r) => r.fees || 0));
  const net = sum(rows.map((r) => r.finalNetRevenue || 0));
  const profit = sum(rows.map((r) => r.finalNetProfit || 0));
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: 12,
      }}
    >
      <Kpi label="Gross Revenue" value={gross} />
      <Kpi label="Fees" value={fees} />
      <Kpi label="Final Net Revenue" value={net} />
      <Kpi label="Final Net Profit" value={profit} />
    </div>
  );
}

function niceDomainPadding(max: number) {
  const m = Math.ceil(max * 1.25);
  // round up to nearest 100
  return Math.ceil(m / 100) * 100;
}

function Charts({ rows }: { rows: CalendarRow[] }) {
  const data = useMemo(() => aggregateByMonth(rows), [rows]);
  const dataMax = Math.max(
    0,
    ...data.flatMap((d) => [d.gross || 0, d.net || 0, d.profit || 0])
  );
  const yMax = niceDomainPadding(dataMax || 10);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16 }}>
      <div style={{ ...softCard, height: 220, padding: 10 }}>
        <div style={{ color: colors.textMuted, fontSize: 12, marginBottom: 6 }}>
          Revenue by Month
        </div>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 40 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={colors.border} />
            <XAxis dataKey="month" stroke={colors.textMuted} tickMargin={6} />
            <YAxis
              stroke={colors.textMuted}
              width={44}
              tickMargin={6}
              allowDecimals={false}
              domain={[0, (_: any) => yMax]}
              tickFormatter={(v) => Number(v).toLocaleString()}
            />
            <Tooltip
              cursor={false} // remove big gray highlight
              contentStyle={{
                background: "#140f2b",
                border: `1px solid ${colors.border}`,
                borderRadius: 10,
              }}
              formatter={(value: any) => Number(value).toLocaleString()}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar
              dataKey="gross"
              name="Gross"
              fill={colors.chartGross}
              barSize={10}
              radius={[6, 6, 0, 0]}
            />
            <Bar
              dataKey="net"
              name="Final Net Rev"
              fill={colors.chartNet}
              barSize={10}
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ ...softCard, height: 200, padding: 10 }}>
        <div style={{ color: colors.textMuted, fontSize: 12, marginBottom: 6 }}>
          Profit by Month
        </div>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 40 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={colors.border} />
            <XAxis dataKey="month" stroke={colors.textMuted} tickMargin={6} />
            <YAxis
              stroke={colors.textMuted}
              width={44}
              tickMargin={6}
              allowDecimals={false}
              domain={[0, (_: any) => yMax]}
              tickFormatter={(v) => Number(v).toLocaleString()}
            />
            <Tooltip
              cursor={false}
              contentStyle={{
                background: "#140f2b",
                border: `1px solid ${colors.border}`,
                borderRadius: 10,
              }}
              formatter={(value: any) => Number(value).toLocaleString()}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line
              type="monotone"
              dataKey="profit"
              name="Final Net Profit"
              stroke={colors.chartProfit} // purple now
              strokeWidth={2.2}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ======================= SUB-COMPONENTS ======================= */
function inputNumOrText(
  val: any,
  on: (v: string) => void,
  type: "number" | "text" = "text",
  w = 120
) {
  return (
    <input
      defaultValue={val as any}
      onBlur={(e) => on(e.currentTarget.value)}
      type={type}
      style={{
        width: w,
        background: "#140f2b",
        color: colors.text,
        border: `1px solid ${colors.border}`,
        borderRadius: 8,
        padding: 6,
      }}
    />
  );
}

function CalendarTable({
  rows,
  setRows,
  toast,
}: {
  rows: CalendarRow[];
  setRows: React.Dispatch<React.SetStateAction<CalendarRow[]>>;
  toast: (m: string) => void;
}) {
  const [pricingOpen, setPricingOpen] = useState(false);
  const [revenueOpen, setRevenueOpen] = useState(false);
  const [costsOpen, setCostsOpen] = useState(false);
  const [laborOpen, setLaborOpen] = useState(false);
  const [profitOpen, setProfitOpen] = useState(true);
  const headerRef = useRef<HTMLTableSectionElement | null>(null);

  const scrollToEnd = () => {
    const thead = headerRef.current;
    if (!thead) return;
    const container = thead.parentElement?.parentElement;
    if (container)
      container.scrollTo({ left: container.scrollWidth, behavior: "smooth" });
  };
  const toggle = (setter: React.Dispatch<React.SetStateAction<boolean>>) =>
    setter((v) => {
      const next = !v;
      if (next) setTimeout(scrollToEnd, 0);
      return next;
    });

  const columns = [
    "Status",
    "Date",
    "Product",
    "P.O.",
    "Breaker",
    ...(pricingOpen ? ["Invoice", "Market", "G.M.%"] : []),
    ...(revenueOpen ? ["Gross", "Giveaway Shipping", "Packages"] : []),
    ...(costsOpen
      ? ["Shipping", "Fee %", "Fees", "Final Net Rev"]
      : ["Final Net Rev"]),
    ...(laborOpen ? ["Hrs", "Rate", "Breaker $"] : []),
    ...(profitOpen ? ["Gross Net", "Final Net"] : []),
    "",
  ];

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editModel, setEditModel] = useState<CalendarRow | null>(null);

  const beginEdit = (i: number) => {
    setEditingIndex(i);
    setEditModel(rows[i]);
  };
  const cancelEdit = () => {
    setEditingIndex(null);
    setEditModel(null);
  };
  const saveEdit = () => {
    if (editingIndex == null || !editModel) return;
    setRows((prev) => {
      const copy = [...prev];
      copy[editingIndex] = calcCalendarDerived(editModel);
      return copy;
    });
    setEditingIndex(null);
    setEditModel(null);
    toast("Row updated");
  };

  return (
    <>
      <div
        style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}
      >
        <GroupToggle
          label="Pricing"
          open={pricingOpen}
          onToggle={() => toggle(setPricingOpen)}
        />
        <GroupToggle
          label="Revenue"
          open={revenueOpen}
          onToggle={() => toggle(setRevenueOpen)}
        />
        <GroupToggle
          label="Costs"
          open={costsOpen}
          onToggle={() => toggle(setCostsOpen)}
        />
        <GroupToggle
          label="Labor"
          open={laborOpen}
          onToggle={() => toggle(setLaborOpen)}
        />
        <GroupToggle
          label="Profit"
          open={profitOpen}
          onToggle={() => toggle(setProfitOpen)}
        />
      </div>

      <Table columns={columns} onHeaderRef={(el) => (headerRef.current = el)}>
        {rows.map((r, i) => {
          const editing = i === editingIndex;
          const EM = editModel || r;
          return (
            <Row key={i} zebra={i % 2 === 1}>
              <Cell>
                {editing ? (
                  <select
                    value={EM.status}
                    onChange={(e) =>
                      setEditModel((m) => ({
                        ...(m as CalendarRow),
                        status: e.target.value as CalendarRow["status"],
                      }))
                    }
                    style={{
                      background: "#140f2b",
                      color: colors.text,
                      border: `1px solid ${colors.border}`,
                      borderRadius: 8,
                      padding: 6,
                    }}
                  >
                    <option>In progress</option>
                    <option>Completed</option>
                    <option>Did not fill</option>
                  </select>
                ) : (
                  <StatusChip s={r.status} />
                )}
              </Cell>

              <Cell>
                {editing
                  ? inputNumOrText(
                      EM.date,
                      (v) =>
                        setEditModel((m) => ({
                          ...(m as CalendarRow),
                          date: v,
                        })),
                      "text"
                    )
                  : r.date}
              </Cell>
              <Cell>
                {editing
                  ? inputNumOrText(
                      EM.productDescription,
                      (v) =>
                        setEditModel((m) => ({
                          ...(m as CalendarRow),
                          productDescription: v,
                        })),
                      "text",
                      260
                    )
                  : r.productDescription}
              </Cell>
              <Cell>
                {editing
                  ? inputNumOrText(EM.poNumber || "", (v) =>
                      setEditModel((m) => ({
                        ...(m as CalendarRow),
                        poNumber: v,
                      }))
                    )
                  : r.poNumber}
              </Cell>
              <Cell>
                {editing
                  ? inputNumOrText(EM.breaker || "", (v) =>
                      setEditModel((m) => ({
                        ...(m as CalendarRow),
                        breaker: v,
                      }))
                    )
                  : r.breaker}
              </Cell>

              {pricingOpen && (
                <>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        EM.invoicePrice,
                        (v) =>
                          setEditModel((m) => ({
                            ...(m as CalendarRow),
                            invoicePrice: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.invoicePrice} />
                    )}
                  </Cell>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        EM.marketPrice,
                        (v) =>
                          setEditModel((m) => ({
                            ...(m as CalendarRow),
                            marketPrice: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.marketPrice} />
                    )}
                  </Cell>
                  <Cell>{r.gmPercent != null ? `${r.gmPercent}%` : ""}</Cell>
                </>
              )}

              {revenueOpen && (
                <>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        EM.grossRevenue,
                        (v) =>
                          setEditModel((m) => ({
                            ...(m as CalendarRow),
                            grossRevenue: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.grossRevenue} />
                    )}
                  </Cell>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        EM.giveawayShipping,
                        (v) =>
                          setEditModel((m) => ({
                            ...(m as CalendarRow),
                            giveawayShipping: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.giveawayShipping} />
                    )}
                  </Cell>
                  <Cell>
                    {editing
                      ? inputNumOrText(
                          EM.packages,
                          (v) =>
                            setEditModel((m) => ({
                              ...(m as CalendarRow),
                              packages: +v,
                            })),
                          "number"
                        )
                      : r.packages}
                  </Cell>
                </>
              )}

              {costsOpen ? (
                <>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        EM.shippingCost,
                        (v) =>
                          setEditModel((m) => ({
                            ...(m as CalendarRow),
                            shippingCost: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.shippingCost} />
                    )}
                  </Cell>
                  <Cell>
                    {editing
                      ? inputNumOrText(
                          EM.feePct,
                          (v) =>
                            setEditModel((m) => ({
                              ...(m as CalendarRow),
                              feePct: +v,
                            })),
                          "number"
                        )
                      : r.feePct != null
                      ? `${r.feePct}%`
                      : ""}
                  </Cell>
                  <Cell>
                    <Currency v={r.fees} />
                  </Cell>
                  <Cell>
                    <Currency v={r.finalNetRevenue} />
                  </Cell>
                </>
              ) : (
                <Cell>
                  <Currency v={r.finalNetRevenue} />
                </Cell>
              )}

              {laborOpen && (
                <>
                  <Cell>
                    {editing
                      ? inputNumOrText(
                          EM.breakerHrs,
                          (v) =>
                            setEditModel((m) => ({
                              ...(m as CalendarRow),
                              breakerHrs: +v,
                            })),
                          "number"
                        )
                      : r.breakerHrs}
                  </Cell>
                  <Cell>
                    {editing
                      ? inputNumOrText(
                          EM.hourlyRate,
                          (v) =>
                            setEditModel((m) => ({
                              ...(m as CalendarRow),
                              hourlyRate: +v,
                            })),
                          "number"
                        )
                      : r.hourlyRate}
                  </Cell>
                  <Cell>
                    <Currency v={r.breakerPay} />
                  </Cell>
                </>
              )}

              {profitOpen && (
                <>
                  <Cell>
                    <Currency v={r.grossNetProfit} />
                  </Cell>
                  <Cell>
                    <Currency v={r.finalNetProfit} />
                  </Cell>
                </>
              )}

              <Cell>
                {editing ? (
                  <div style={{ display: "flex", gap: 6 }}>
                    <CTA onClick={saveEdit}>
                      <Save size={14} /> Save
                    </CTA>
                    <CTA tone="ghost" onClick={cancelEdit}>
                      <X size={14} /> Cancel
                    </CTA>
                  </div>
                ) : (
                  <CTA tone="ghost" onClick={() => beginEdit(i)}>
                    <Edit3 size={14} /> Edit
                  </CTA>
                )}
              </Cell>
            </Row>
          );
        })}
      </Table>
    </>
  );
}

function inputStyle(): React.CSSProperties {
  return {
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
    padding: "12px 14px",
    borderRadius: 12,
    border: `1px solid ${colors.border}`,
    background: "#140f2b",
    color: colors.text,
    outline: "none",
    marginTop: 6,
  };
}

function ProfitTable({
  rows,
  setRows,
}: {
  rows: ProfitRow[];
  setRows: React.Dispatch<React.SetStateAction<ProfitRow[]>>;
}) {
  const [customCols, setCustomCols] = useState<string[]>([]);
  const columns = [
    "Date",
    "Person 1",
    "Checking",
    "Savings",
    "Credit Card 1",
    ...customCols,
    "",
  ];

  const addCustom = () => {
    const name = prompt("Add column name:");
    if (!name) return;
    if (customCols.includes(name)) return;
    setCustomCols((c) => [...c, name]);
  };
  const removeCustom = (name: string) =>
    setCustomCols((c) => c.filter((x) => x !== name));

  return (
    <>
      <div
        style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}
      >
        <CTA tone="ghost" onClick={addCustom}>
          + Add Column
        </CTA>
        {customCols.map((c) => (
          <button
            key={c}
            onClick={() => removeCustom(c)}
            style={{
              background: colors.ink,
              color: colors.text,
              border: `1px solid ${colors.border}`,
              borderRadius: 10,
              padding: "6px 10px",
            }}
            title="Remove column"
          >
            × {c}
          </button>
        ))}
      </div>

      <Table columns={columns}>
        {rows.map((r, i) => (
          <Row key={i} zebra={i % 2 === 1}>
            <Cell>{r.date}</Cell>
            <Cell>
              <Currency v={r.person1} />
            </Cell>
            <Cell>
              <Currency v={r.checking} />
            </Cell>
            <Cell>
              <Currency v={r.savings} />
            </Cell>
            <Cell>
              <Currency v={r.creditCard1} />
            </Cell>
            {customCols.map((c) => (
              <Cell key={c}>
                <Currency v={r.custom?.[c]} />
              </Cell>
            ))}
            <Cell />
          </Row>
        ))}
      </Table>

      <Divider />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        <div>
          <Label>Date</Label>
          <input id="pr-date" style={inputStyle()} placeholder="YYYY-MM-DD" />
        </div>
        <div>
          <Label>Person 1</Label>
          <input id="pr-p1" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Checking</Label>
          <input id="pr-check" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Savings</Label>
          <input id="pr-save" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Credit Card 1</Label>
          <input id="pr-cc1" type="number" style={inputStyle()} />
        </div>
        {customCols.map((c) => (
          <div key={c}>
            <Label>{c}</Label>
            <input id={`pr-${c}`} type="number" style={inputStyle()} />
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12 }}>
        <CTA
          onClick={() => {
            const v = (id: string) =>
              (document.getElementById(id) as HTMLInputElement)?.value || "";
            const n = (id: string) =>
              Number(
                (document.getElementById(id) as HTMLInputElement)?.value || 0
              ) || undefined;
            const custom: Record<string, number | undefined> = {};
            customCols.forEach((c) => (custom[c] = n(`pr-${c}`)));
            setRows((prev) => [
              ...prev,
              {
                date: v("pr-date"),
                person1: n("pr-p1"),
                checking: n("pr-check"),
                savings: n("pr-save"),
                creditCard1: n("pr-cc1"),
                custom,
              },
            ]);
          }}
        >
          <PlusCircle size={16} /> Add Distribution
        </CTA>
      </div>
    </>
  );
}

function InventoryTable({
  rows,
  setRows,
}: {
  rows: InvoiceRow[];
  setRows: React.Dispatch<React.SetStateAction<InvoiceRow[]>>;
}) {
  const [flowOpen, setFlowOpen] = useState(true);
  const [moneyOpen, setMoneyOpen] = useState(true);
  const headerRef = useRef<HTMLTableSectionElement | null>(null);
  const scrollToEnd = () => {
    const thead = headerRef.current;
    if (!thead) return;
    const container = thead.parentElement?.parentElement;
    if (container)
      container.scrollTo({ left: container.scrollWidth, behavior: "smooth" });
  };
  const toggle = (setter: React.Dispatch<React.SetStateAction<boolean>>) =>
    setter((v) => {
      const next = !v;
      if (next) setTimeout(scrollToEnd, 0);
      return next;
    });

  const columns = [
    "Date",
    "P.O.",
    "Description",
    "Qty",
    "Price after Tax/Ship",
    ...(flowOpen
      ? ["PFB", "Investor Div.", "Bought", "Sold", "Qty Remaining"]
      : []),
    ...(moneyOpen
      ? [
          "Paid to Accounts",
          "Ready to Pay",
          "Method",
          "Earned",
          "Remaining Amt",
          "Total Cost",
        ]
      : ["Total Cost"]),
    "",
  ];

  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [model, setModel] = useState<InvoiceRow | null>(null);

  const begin = (i: number) => {
    setEditIndex(i);
    setModel(rows[i]);
  };
  const cancel = () => {
    setEditIndex(null);
    setModel(null);
  };
  const save = () => {
    if (editIndex == null || !model) return;
    const m = { ...model };
    m.qtyRemaining = (m.qtyBought || 0) - (m.qtySold || 0);
    m.readyToPay = (m.earnedAmount || 0) - (m.paidToAccounts || 0);
    m.remainingAmount = (m.totalCost || 0) - (m.paidToAccounts || 0);
    setRows((prev) => {
      const copy = [...prev];
      copy[editIndex] = m;
      return copy;
    });
    cancel();
  };

  return (
    <>
      <div
        style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}
      >
        <GroupToggle
          label="Flow"
          open={flowOpen}
          onToggle={() => toggle(setFlowOpen)}
        />
        <GroupToggle
          label="Money"
          open={moneyOpen}
          onToggle={() => toggle(setMoneyOpen)}
        />
      </div>

      <Table columns={columns} onHeaderRef={(el) => (headerRef.current = el)}>
        {rows.map((r, i) => {
          const editing = i === editIndex;
          const M = model || r;
          return (
            <Row key={i} zebra={i % 2 === 1}>
              <Cell>
                {editing
                  ? inputNumOrText(
                      M.date,
                      (v) =>
                        setModel((m) => ({ ...(m as InvoiceRow), date: v })),
                      "text"
                    )
                  : r.date}
              </Cell>
              <Cell>
                {editing
                  ? inputNumOrText(M.poNumber, (v) =>
                      setModel((m) => ({ ...(m as InvoiceRow), poNumber: v }))
                    )
                  : r.poNumber}
              </Cell>
              <Cell>
                {editing
                  ? inputNumOrText(
                      M.description,
                      (v) =>
                        setModel((m) => ({
                          ...(m as InvoiceRow),
                          description: v,
                        })),
                      "text",
                      260
                    )
                  : r.description}
              </Cell>
              <Cell>
                {editing
                  ? inputNumOrText(
                      M.qty,
                      (v) =>
                        setModel((m) => ({ ...(m as InvoiceRow), qty: +v })),
                      "number"
                    )
                  : r.qty}
              </Cell>
              <Cell>
                {editing ? (
                  inputNumOrText(
                    M.priceAfterTaxShipping,
                    (v) =>
                      setModel((m) => ({
                        ...(m as InvoiceRow),
                        priceAfterTaxShipping: +v,
                      })),
                    "number"
                  )
                ) : (
                  <Currency v={r.priceAfterTaxShipping} />
                )}
              </Cell>

              {flowOpen && (
                <>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        M.pfb,
                        (v) =>
                          setModel((m) => ({ ...(m as InvoiceRow), pfb: +v })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.pfb} />
                    )}
                  </Cell>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        M.investorDividend,
                        (v) =>
                          setModel((m) => ({
                            ...(m as InvoiceRow),
                            investorDividend: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.investorDividend} />
                    )}
                  </Cell>
                  <Cell>
                    {editing
                      ? inputNumOrText(
                          M.qtyBought,
                          (v) =>
                            setModel((m) => ({
                              ...(m as InvoiceRow),
                              qtyBought: +v,
                            })),
                          "number"
                        )
                      : r.qtyBought}
                  </Cell>
                  <Cell>
                    {editing
                      ? inputNumOrText(
                          M.qtySold,
                          (v) =>
                            setModel((m) => ({
                              ...(m as InvoiceRow),
                              qtySold: +v,
                            })),
                          "number"
                        )
                      : r.qtySold}
                  </Cell>
                  <Cell>{r.qtyRemaining}</Cell>
                </>
              )}

              {moneyOpen ? (
                <>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        M.paidToAccounts,
                        (v) =>
                          setModel((m) => ({
                            ...(m as InvoiceRow),
                            paidToAccounts: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.paidToAccounts} />
                    )}
                  </Cell>
                  <Cell>
                    {r.readyToPay != null ? <Currency v={r.readyToPay} /> : ""}
                  </Cell>
                  <Cell>
                    {editing
                      ? inputNumOrText(M.paymentMethod || "", (v) =>
                          setModel((m) => ({
                            ...(m as InvoiceRow),
                            paymentMethod: v,
                          }))
                        )
                      : r.paymentMethod}
                  </Cell>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        M.earnedAmount,
                        (v) =>
                          setModel((m) => ({
                            ...(m as InvoiceRow),
                            earnedAmount: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.earnedAmount} />
                    )}
                  </Cell>
                  <Cell>
                    {r.remainingAmount != null ? (
                      <Currency v={r.remainingAmount} />
                    ) : (
                      ""
                    )}
                  </Cell>
                  <Cell>
                    {editing ? (
                      inputNumOrText(
                        M.totalCost,
                        (v) =>
                          setModel((m) => ({
                            ...(m as InvoiceRow),
                            totalCost: +v,
                          })),
                        "number"
                      )
                    ) : (
                      <Currency v={r.totalCost} />
                    )}
                  </Cell>
                </>
              ) : (
                <Cell>
                  <Currency v={r.totalCost} />
                </Cell>
              )}

              <Cell>
                {editing ? (
                  <div style={{ display: "flex", gap: 6 }}>
                    <CTA onClick={save}>
                      <Save size={14} /> Save
                    </CTA>
                    <CTA tone="ghost" onClick={cancel}>
                      <X size={14} /> Cancel
                    </CTA>
                  </div>
                ) : (
                  <CTA tone="ghost" onClick={() => begin(i)}>
                    <Edit3 size={14} /> Edit
                  </CTA>
                )}
              </Cell>
            </Row>
          );
        })}
      </Table>

      {/* Add Invoice Form */}
      <Divider />
      <div style={{ color: colors.textMuted, fontSize: 12, marginBottom: 8 }}>
        Add Inventory Line
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
        }}
      >
        <div>
          <Label>Date</Label>
          <input id="inv-date" placeholder="YYYY-MM-DD" style={inputStyle()} />
        </div>
        <div>
          <Label>P.O. #</Label>
          <input id="inv-po" style={inputStyle()} />
        </div>
        <div style={{ gridColumn: "span 2" }}>
          <Label>Description</Label>
          <input id="inv-desc" style={inputStyle()} />
        </div>
        <div>
          <Label>Qty</Label>
          <input id="inv-qty" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Price after Tax/Shipping</Label>
          <input id="inv-price" type="number" style={inputStyle()} />
        </div>

        <div>
          <Label>PFB</Label>
          <input id="inv-pfb" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Investor Dividend</Label>
          <input id="inv-div" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Qty Bought</Label>
          <input id="inv-bought" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Qty Sold</Label>
          <input id="inv-sold" type="number" style={inputStyle()} />
        </div>

        <div>
          <Label>Paid to Accounts</Label>
          <input id="inv-paid" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Payment Method</Label>
          <input id="inv-method" style={inputStyle()} />
        </div>
        <div>
          <Label>Earned Amount</Label>
          <input id="inv-earned" type="number" style={inputStyle()} />
        </div>
        <div>
          <Label>Total Cost</Label>
          <input id="inv-total" type="number" style={inputStyle()} />
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <CTA
          onClick={() => {
            const v = (id: string) =>
              (document.getElementById(id) as HTMLInputElement)?.value || "";
            const n = (id: string) =>
              Number(
                (document.getElementById(id) as HTMLInputElement)?.value || 0
              );
            const m: InvoiceRow = {
              date: v("inv-date"),
              poNumber: v("inv-po"),
              description: v("inv-desc"),
              qty: n("inv-qty"),
              priceAfterTaxShipping: n("inv-price"),
              pfb: n("inv-pfb"),
              investorDividend: n("inv-div"),
              qtyBought: n("inv-bought"),
              qtySold: n("inv-sold"),
              paidToAccounts: n("inv-paid"),
              paymentMethod: v("inv-method"),
              earnedAmount: n("inv-earned"),
              totalCost: n("inv-total"),
            };
            m.qtyRemaining = (m.qtyBought || 0) - (m.qtySold || 0);
            m.readyToPay = (m.earnedAmount || 0) - (m.paidToAccounts || 0);
            m.remainingAmount = (m.totalCost || 0) - (m.paidToAccounts || 0);
            setRows((prev) => [...prev, m]);
          }}
        >
          <PlusCircle size={16} /> Add Invoice
        </CTA>
      </div>
    </>
  );
}

function Calculator({
  sport,
  setSport,
  toast,
}: {
  sport: Sport;
  setSport: React.Dispatch<React.SetStateAction<Sport>>;
  toast: (m: string) => void;
}) {
  const [year, setYear] = useState<YearKey>(2024);
  const [totalCost, setTotalCost] = useState(0);
  const [desiredClose, setDesiredClose] = useState(0);

  const teamsMaster = useMemo(
    () => (sport === "NFL" ? NFL_TEAMS : NBA_TEAMS),
    [sport]
  );
  const [rows, setRows] = useState<TeamRow[]>(
    teamsMaster.map((t) => ({
      team: t,
      pct: 0,
      costShare: 0,
      askShare: 0,
      rounded: 0,
    }))
  );

  useEffect(() => {
    setRows(
      teamsMaster.map((t) => ({
        team: t,
        pct: 0,
        costShare: 0,
        askShare: 0,
        rounded: 0,
      }))
    );
  }, [sport, teamsMaster]);

  const recalc = (list: TeamRow[], cost = totalCost, close = desiredClose) =>
    list.map((r) => ({
      ...r,
      costShare: +(cost * (r.pct / 100)).toFixed(2),
      askShare: +(close * (r.pct / 100)).toFixed(2),
    }));

  useEffect(() => {
    setRows((prev) => recalc(prev));
  }, [totalCost, desiredClose]);

  const pctSum = rows.reduce((a, r) => a + (r.pct || 0), 0);
  const needsFix = Math.round(pctSum * 10) / 10 !== 100;

  const loadPreset = () => {
    const preset = (TEAM_PRESETS[sport] && TEAM_PRESETS[sport]![year]) || {};
    if (preset && Object.keys(preset).length) {
      const mapped = teamsMaster.map((team) => ({
        team,
        pct: preset[team] ?? 0,
        costShare: 0,
        askShare: 0,
        rounded: 0,
      }));
      setRows(recalc(mapped));
      toast(`Loaded preset: ${sport} ${year}`);
      return;
    }
    // Fallback: equalize to 100%
    const pct = +(100 / teamsMaster.length).toFixed(4);
    const equalized = teamsMaster.map((team) => ({
      team,
      pct,
      costShare: 0,
      askShare: 0,
      rounded: 0,
    }));
    const drift = 100 - equalized.reduce((a, r) => a + r.pct, 0);
    equalized[equalized.length - 1].pct = +(
      equalized[equalized.length - 1].pct + drift
    ).toFixed(4);
    setRows(recalc(equalized));
    toast("No preset found — equalized to 100%");
  };

  return (
    <>
      {/* Sport + Year FIRST */}
      <div
        style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}
      >
        <Pill active={sport === "NFL"} onClick={() => setSport("NFL")}>
          NFL
        </Pill>
        <Pill active={sport === "NBA"} onClick={() => setSport("NBA")}>
          NBA
        </Pill>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.currentTarget.value) as YearKey)}
          style={{
            background: "#140f2b",
            color: colors.text,
            border: `1px solid ${colors.border}`,
            borderRadius: 10,
            padding: "8px 12px",
          }}
        >
          {[2025, 2024, 2023, 2022, 2021, 2020].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <CTA tone="ghost" onClick={loadPreset}>
          Load preset
        </CTA>
      </div>

      {/* Cost targets */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        <div>
          <Label>Total break cost</Label>
          <input
            id="bc-cost"
            type="number"
            style={inputStyle()}
            defaultValue={0}
          />
        </div>
        <div>
          <Label>Desired break close</Label>
          <input
            id="bc-close"
            type="number"
            style={inputStyle()}
            defaultValue={0}
          />
        </div>
        <div style={{ alignSelf: "end" }}>
          <CTA
            onClick={() => {
              const cost = Number(
                (document.getElementById("bc-cost") as HTMLInputElement)
                  .value || 0
              );
              const close = Number(
                (document.getElementById("bc-close") as HTMLInputElement)
                  .value || 0
              );
              setTotalCost(cost);
              setDesiredClose(close);
              setRows((prev) => recalc(prev, cost, close));
            }}
          >
            Apply
          </CTA>
        </div>
      </div>

      <div
        style={{
          marginTop: 8,
          color: needsFix ? "#ff7a78" : colors.textMuted,
          fontSize: 12,
        }}
      >
        Percent total: <b>{pctSum.toFixed(2)}%</b>{" "}
        {needsFix && "— must equal 100%"}
      </div>

      <Table
        columns={["Team", "Percent %", "Cost Share", "Ask Share", "Rounded"]}
      >
        {rows.map((r, i) => (
          <Row key={i} zebra={i % 2 === 1}>
            <Cell>{r.team}</Cell>
            <Cell>
              {inputNumOrText(
                r.pct,
                (v) =>
                  setRows((prev) => {
                    const copy = [...prev];
                    copy[i] = { ...copy[i], pct: +v };
                    return recalc(copy);
                  }),
                "number"
              )}
            </Cell>
            <Cell>
              <Currency v={r.costShare} />
            </Cell>
            <Cell>
              <Currency v={r.askShare} />
            </Cell>
            <Cell>
              {inputNumOrText(
                r.rounded,
                (v) =>
                  setRows((prev) => {
                    const copy = [...prev];
                    copy[i] = { ...copy[i], rounded: +v };
                    return copy;
                  }),
                "number"
              )}
            </Cell>
          </Row>
        ))}
      </Table>

      <div style={{ marginTop: 8, textAlign: "right", color: colors.text }}>
        Total Ask (Rounded):{" "}
        <Currency v={rows.reduce((a, r) => a + (r.rounded || 0), 0)} />
      </div>
    </>
  );
}

/* ======================= MAIN APP ======================= */
export default function StreamerOpsDashboard() {
  // Poppins font
  useEffect(() => {
    const id = "poppins-font-link";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";
      document.head.appendChild(link);
    }
    document.body.style.fontFamily =
      'Poppins, system-ui, -apple-system, Segoe UI, Roboto, "Helvetica Neue", Arial';
  }, []);

  const [tab, setTab] = useState<
    "calendar" | "profit" | "invoices" | "calculator" | "customers"
  >("calendar");
  const [sport, setSport] = useState<Sport>("NFL");

  const [calendar, setCalendar] = useState<CalendarRow[]>(
    demoCalendar.map(calcCalendarDerived)
  );
  const [profitRows, setProfitRows] = useState<ProfitRow[]>(demoProfit);
  const [invoiceRows, setInvoiceRows] = useState<InvoiceRow[]>(
    demoInvoices.map((m) => ({
      ...m,
      qtyRemaining: (m.qtyBought || 0) - (m.qtySold || 0),
      readyToPay: (m.earnedAmount || 0) - (m.paidToAccounts || 0),
      remainingAmount: (m.totalCost || 0) - (m.paidToAccounts || 0),
    }))
  );

  const { show, Toast } = useToast();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: `linear-gradient(180deg, ${colors.ink}, ${colors.surface})`,
      }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: 24 }}>
        {/* Header */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <div>
            <h1
              style={{
                color: colors.text,
                fontSize: 28,
                margin: 0,
                letterSpacing: 0.3,
              }}
            >
              Streamer Ops Dashboard
            </h1>
            <p style={{ color: colors.textMuted, marginTop: 6 }}>
              Break Calendar • Inventory • Calculator • Customers
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <CTA tone="ghost">
              <Upload size={16} /> Import CSV
            </CTA>
            <CTA tone="ghost">
              <Download size={16} /> Export CSV
            </CTA>
          </div>
        </header>

        {/* Sticky Tabs */}
        <div
          style={{
            position: "sticky",
            top: 8,
            zIndex: 5,
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            background: colors.surface,
            padding: 8,
            borderRadius: 14,
            border: `1px solid ${colors.border}`,
            boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
            marginBottom: 16,
          }}
        >
          <Pill active={tab === "calendar"} onClick={() => setTab("calendar")}>
            <CalendarDays size={16} /> Break Calendar
          </Pill>
          <Pill active={tab === "profit"} onClick={() => setTab("profit")}>
            <FileSpreadsheet size={16} /> Profit Distribution
          </Pill>
          <Pill active={tab === "invoices"} onClick={() => setTab("invoices")}>
            <FileSpreadsheet size={16} /> Inventory Tracker
          </Pill>
          <Pill
            active={tab === "calculator"}
            onClick={() => setTab("calculator")}
          >
            <CalcIcon size={16} /> Break Calculator
          </Pill>
          <Pill
            active={tab === "customers"}
            onClick={() => setTab("customers")}
          >
            <Users size={16} /> Customers
          </Pill>
        </div>

        {/* BREAK CALENDAR */}
        {tab === "calendar" && (
          <Section
            title="Break Calendar"
            icon={<CalendarDays color={colors.lime} />}
          >
            <KpiStrip rows={calendar} />
            <Divider />
            <Charts rows={calendar} />
            <Divider />

            <div
              style={{
                color: colors.textMuted,
                fontSize: 12,
                marginBottom: 12,
              }}
            >
              Toggle detail groups to reduce horizontal scroll. Core + Profit
              visible by default.
            </div>

            <CalendarTable rows={calendar} setRows={setCalendar} toast={show} />

            <Divider />

            {/* Add row (source inputs only) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 16,
              }}
            >
              <div>
                <Label>Status</Label>
                <select
                  id="cal-status"
                  defaultValue="In progress"
                  style={inputStyle()}
                >
                  <option>In progress</option>
                  <option>Completed</option>
                  <option>Did not fill</option>
                </select>
              </div>
              <div>
                <Label>Date</Label>
                <input
                  id="cal-date"
                  placeholder="YYYY-MM-DD"
                  style={inputStyle()}
                />
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <Label>Product Description</Label>
                <input
                  id="cal-desc"
                  placeholder="2025 Luminance NFL Mixer (2x) PYT"
                  style={inputStyle()}
                />
              </div>
              <div>
                <Label>P.O. #</Label>
                <input id="cal-po" style={inputStyle()} />
              </div>
              <div>
                <Label>Breaker</Label>
                <input id="cal-breaker" style={inputStyle()} />
              </div>

              <div>
                <Label>Invoice Price</Label>
                <input id="cal-invoice" type="number" style={inputStyle()} />
              </div>
              <div>
                <Label>Market Price</Label>
                <input id="cal-market" type="number" style={inputStyle()} />
              </div>
              <div>
                <Label>Gross Revenue</Label>
                <input id="cal-gross" type="number" style={inputStyle()} />
              </div>
              <div>
                <Label>Giveaway Shipping</Label>
                <input id="cal-give" type="number" style={inputStyle()} />
              </div>
              <div>
                <Label>Packages</Label>
                <input id="cal-pack" type="number" style={inputStyle()} />
              </div>
              <div>
                <Label>Shipping Cost</Label>
                <input id="cal-shipcost" type="number" style={inputStyle()} />
              </div>

              <div>
                <Label>Platform Fee %</Label>
                <select
                  id="cal-feePreset"
                  defaultValue="10"
                  style={inputStyle()}
                >
                  <option value="10">TikTok (10%)</option>
                  <option value="13">Whatnot (13%)</option>
                  <option value="0">Instagram (0%)</option>
                  <option value="">Custom (enter % below)</option>
                </select>
              </div>
              <div>
                <Label>Custom Fee % (if blank, uses preset)</Label>
                <input
                  id="cal-feePct"
                  type="number"
                  placeholder="10"
                  style={inputStyle()}
                />
              </div>

              <div>
                <Label>Breaker Hrs</Label>
                <input id="cal-hrs" type="number" style={inputStyle()} />
              </div>
              <div>
                <Label>Hourly Rate</Label>
                <input
                  id="cal-hourly"
                  type="number"
                  defaultValue={20}
                  style={inputStyle()}
                />
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <CTA
                onClick={() => {
                  const v = (id: string) =>
                    (document.getElementById(id) as HTMLInputElement)?.value ||
                    "";
                  const n = (id: string) =>
                    Number(
                      (document.getElementById(id) as HTMLInputElement)
                        ?.value || 0
                    );
                  const preset = Number(
                    (
                      document.getElementById(
                        "cal-feePreset"
                      ) as HTMLSelectElement
                    )?.value || 0
                  );
                  const custom = n("cal-feePct");
                  const row: CalendarRow = {
                    status: (
                      document.getElementById("cal-status") as HTMLSelectElement
                    ).value as CalendarRow["status"],
                    date: v("cal-date"),
                    productDescription: v("cal-desc"),
                    poNumber: v("cal-po"),
                    breaker: v("cal-breaker"),
                    invoicePrice: n("cal-invoice"),
                    marketPrice: n("cal-market"),
                    grossRevenue: n("cal-gross"),
                    giveawayShipping: n("cal-give"),
                    packages: n("cal-pack"),
                    shippingCost: n("cal-shipcost"),
                    feePct: custom || preset,
                    breakerHrs: n("cal-hrs"),
                    hourlyRate: n("cal-hourly") || 20,
                  };
                  if (!row.date || !row.productDescription) return;
                  setCalendar((prev) => [...prev, calcCalendarDerived(row)]);
                  show("Row added");
                }}
              >
                <PlusCircle size={16} /> Add Row
              </CTA>
            </div>
          </Section>
        )}

        {/* PROFIT DISTRIBUTION */}
        {tab === "profit" && (
          <Section
            title="Profit Distribution"
            icon={<DollarSign color={colors.lime} />}
          >
            <ProfitTable rows={profitRows} setRows={setProfitRows} />
          </Section>
        )}

        {/* INVENTORY */}
        {tab === "invoices" && (
          <Section
            title="Inventory Tracker"
            icon={<FileSpreadsheet color={colors.lime} />}
          >
            <InventoryTable rows={invoiceRows} setRows={setInvoiceRows} />
          </Section>
        )}

        {/* BREAK CALCULATOR */}
        {tab === "calculator" && (
          <Section
            title="Break Calculator (PYT)"
            icon={<CalcIcon color={colors.lime} />}
          >
            <Calculator sport={sport} setSport={setSport} toast={show} />
          </Section>
        )}

        {/* CUSTOMERS */}
        {tab === "customers" && (
          <Section title="Customers" icon={<Users color={colors.lime} />}>
            <p style={{ color: colors.textMuted, marginBottom: 8 }}>
              Simple list to start — we can expand with CRM fields later.
            </p>
            <CustomersLite />
          </Section>
        )}
      </div>
      <Toast />
    </div>
  );
}

/* ----------------- Tiny Customers demo ----------------- */
function CustomersLite() {
  const [rows, setRows] = useState<
    { name: string; handle?: string; email?: string }[]
  >([{ name: "Alex R.", handle: "@alexbreaks", email: "alex@example.com" }]);
  return (
    <>
      <Table columns={["Name", "Handle", "Email"]}>
        {rows.map((r, i) => (
          <Row key={i} zebra={i % 2 === 1}>
            <Cell>{r.name}</Cell>
            <Cell>{r.handle}</Cell>
            <Cell>{r.email}</Cell>
          </Row>
        ))}
      </Table>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 12,
          marginTop: 16,
        }}
      >
        <div>
          <Label>Name</Label>
          <input id="cu-name" style={inputStyle()} />
        </div>
        <div>
          <Label>Handle</Label>
          <input id="cu-handle" placeholder="@handle" style={inputStyle()} />
        </div>
        <div>
          <Label>Email</Label>
          <input
            id="cu-email"
            placeholder="email@example.com"
            style={inputStyle()}
          />
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <CTA
          onClick={() => {
            const v = (id: string) =>
              (document.getElementById(id) as HTMLInputElement)?.value || "";
            if (!v("cu-name")) return;
            setRows((prev) => [
              ...prev,
              {
                name: v("cu-name"),
                handle: v("cu-handle"),
                email: v("cu-email"),
              },
            ]);
          }}
        >
          <PlusCircle size={16} /> Add Customer
        </CTA>
      </div>
    </>
  );
}
