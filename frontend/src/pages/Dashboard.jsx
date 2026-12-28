import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Filler,
} from "chart.js";
import {
  FolderOpen,
  Scan,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  Zap,
  SlidersHorizontal,
} from "lucide-react";
import StatCard from "../components/StatCard.jsx";
import SecurityMeter from "../components/SecurityMeter.jsx";
import RotaryDial from "../components/RotaryDial.jsx";
import Button from "../components/Button.jsx";
import { EqualizerBars, PageLoader } from "../components/Loaders.jsx";
import { api } from "../api/client.js";
import { useTheme } from "../context/ThemeContext.jsx";
import { usePreferences } from "../context/PreferencesContext.jsx";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler
);

// Static class lookup avoids Tailwind production purging (fixes previous bg-${color}-500/60 bug)
const QUICK_ACTIONS = [
  {
    label: "Upload & Scan New Project",
    desc: "Stream a ZIP or source file with pixel intake",
    href: "/dashboard/upload",
    barClass: "bg-glacier",
  },
  {
    label: "Fluid Project Cards",
    desc: "Inspect water levels, target gate & run scans",
    href: "/dashboard/projects",
    barClass: "bg-violet",
  },
  {
    label: "Browse Scan History",
    desc: "Filter findings & copy AI-generated fixes",
    href: "/dashboard/history",
    barClass: "bg-coral",
  },
  {
    label: "Download Audit Reports",
    desc: "Export PDF, JSON, or CSV snapshots",
    href: "/dashboard/reports",
    barClass: "bg-safe",
  },
];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const { isDark } = useTheme();
  const { targetScore, setTargetScore } = usePreferences();

  useEffect(() => {
    api("/dashboard").then(setData).catch(console.error);
    api("/scan-history").then((h) => setHistory(h.slice(0, 5))).catch(() => setHistory([]));
  }, []);

  const chartOptions = useMemo(() => {
    const gridColor = isDark ? "rgba(148,178,224,0.08)" : "rgba(15,23,42,0.08)";
    const tickColor = isDark ? "#7f91ad" : "#64748b";
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? "#0e172e" : "#ffffff",
          borderColor: isDark ? "rgba(56,189,248,0.28)" : "rgba(15,23,42,0.12)",
          borderWidth: 1,
          titleColor: isDark ? "#f1f5f9" : "#0f172a",
          bodyColor: isDark ? "#b6c4dc" : "#334155",
          padding: 10,
          cornerRadius: 12,
        },
      },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 11, family: "JetBrains Mono" } } },
        y: { grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 11, family: "JetBrains Mono" } } },
      },
    };
  }, [isDark]);

  if (!data) {
    return <PageLoader message="Loading security telemetry" />;
  }

  const cards = data.cards;
  const severityLabels = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
  const severityColors = ["#FF5C67", "#FB923C", "#F59E0B", "#10B981"];
  const typeLabels = Object.keys(data.vulnerability_types).slice(0, 6);
  const totalSeverity = severityLabels.reduce((sum, k) => sum + (data.severity_distribution[k] || 0), 0);

  const doughnutData = {
    labels: severityLabels,
    datasets: [
      {
        data: severityLabels.map((k) => data.severity_distribution[k] || 0),
        backgroundColor: severityColors.map((c) => `${c}CC`),
        borderColor: severityColors,
        borderWidth: 1.5,
        hoverOffset: 6,
      },
    ],
  };

  const barData = {
    labels: typeLabels.map((l) => (l.length > 20 ? `${l.slice(0, 18)}…` : l)),
    datasets: [
      {
        label: "Findings",
        data: typeLabels.map((k) => data.vulnerability_types[k]),
        backgroundColor: isDark ? "rgba(56,189,248,0.45)" : "rgba(2,132,199,0.55)",
        borderColor: isDark ? "#38BDF8" : "#0284C7",
        borderWidth: 1.5,
        borderRadius: 8,
      },
    ],
  };

  const lineData = {
    labels: data.security_trend.map((item) =>
      new Date(item.scan_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    ),
    datasets: [
      {
        label: "Security Score",
        data: data.security_trend.map((item) => item.security_score),
        borderColor: isDark ? "#38BDF8" : "#0284C7",
        backgroundColor: isDark ? "rgba(56,189,248,0.12)" : "rgba(2,132,199,0.10)",
        borderWidth: 2.5,
        pointRadius: 4,
        pointBackgroundColor: "#FF5C67",
        pointBorderColor: isDark ? "#060b18" : "#ffffff",
        pointBorderWidth: 1.5,
        tension: 0.4,
        fill: true,
      },
    ],
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            Security Dashboard
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Real-time health metrics &amp; risk gate controls for BugShield-AI
          </p>
        </div>
        <Link to="/dashboard/upload">
          <Button variant="coral" size="md">
            <Zap size={15} /> New Scan
          </Button>
        </Link>
      </div>

      {/* Bento Hero Row: Score Gauge + 4 KPI Cards + Tactile Rotary Gate Dial */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-12">
        <div className="xl:col-span-3 glass-embossed noise-overlay rounded-3xl p-5 flex flex-col items-center justify-center">
          <p className="text-[10.5px] font-mono font-semibold text-ink-muted uppercase tracking-[0.14em] mb-3">
            Overall Posture
          </p>
          <SecurityMeter score={cards.security_score} size={142} />
        </div>

        <div className="xl:col-span-6 grid gap-4 sm:grid-cols-2">
          <StatCard label="Total Projects" value={cards.total_projects} tone="glacier" icon={FolderOpen} />
          <StatCard label="Total Scans" value={cards.total_scans} tone="green" icon={Scan} />
          <StatCard label="Vulnerabilities" value={cards.total_vulnerabilities} tone="amber" icon={AlertTriangle} />
          <StatCard label="Critical Issues" value={cards.critical_issues} tone="red" icon={ShieldAlert} />
        </div>

        <div className="xl:col-span-3 glass-embossed noise-overlay rounded-3xl p-5 flex flex-col items-center justify-center">
          <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-semibold text-ink-muted uppercase tracking-[0.14em] mb-2">
            <SlidersHorizontal size={12} className="text-glacier" />
            <span>Target Gate</span>
          </div>
          <RotaryDial value={targetScore} onChange={setTargetScore} size={136} label="Project Waterline" />
        </div>
      </section>

      {/* Analytics Charts */}
      <section className="grid gap-5 xl:grid-cols-3">
        <Panel title="Severity Distribution" subtitle="Breakdown across all findings">
          <div className="h-52 flex items-center justify-center">
            <div className="relative w-44 h-44">
              <Doughnut
                data={doughnutData}
                options={{ ...chartOptions, scales: undefined, cutout: "72%" }}
              />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold text-ink tabular-nums">{totalSeverity}</span>
                <span className="text-[9.5px] font-mono uppercase tracking-wider text-ink-muted">Total</span>
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {severityLabels.map((label, i) => (
              <div key={label} className="flex items-center gap-2 text-xs text-ink-secondary">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: severityColors[i] }} />
                <span className="font-mono text-[10.5px]">{label}</span>
                <span className="ml-auto font-mono font-bold text-ink tabular-nums">
                  {data.severity_distribution[label] || 0}
                </span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Vulnerability Types" subtitle="Most frequent risk categories">
          <div className="h-56">
            {typeLabels.length > 0 ? (
              <Bar data={barData} options={{ ...chartOptions, indexAxis: "y" }} />
            ) : (
              <div className="h-full flex items-center justify-center text-ink-muted text-sm">
                No vulnerability data yet
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Security Trend" subtitle="Score trajectory across scans">
          <div className="h-56">
            {data.security_trend.length > 0 ? (
              <Line data={lineData} options={chartOptions} />
            ) : (
              <div className="h-full flex items-center justify-center text-ink-muted text-sm">
                Run a scan to plot trends
              </div>
            )}
          </div>
        </Panel>
      </section>

      {/* Activity + Quick Actions */}
      <section className="grid gap-5 xl:grid-cols-2">
        <Panel title="Recent Activity" subtitle="Latest scan executions">
          {history.length === 0 ? (
            <p className="text-ink-muted text-sm py-6">No scans yet. Upload a project to start.</p>
          ) : (
            <div className="divide-y divide-borderline">
              {history.map((scan) => {
                const scoreColor =
                  scan.security_score >= 70 ? "text-safe" : scan.security_score >= 40 ? "text-warn" : "text-coral";
                const isActive = scan.status === "queued" || scan.status === "running";
                return (
                  <Link
                    key={scan.id}
                    to={`/dashboard/history?projectId=${scan.project_id}&scanId=${scan.id}`}
                    className="flex items-center gap-4 py-3.5 px-2 -mx-2 rounded-xl hover:bg-[var(--bs-surface-hover)] transition-colors"
                  >
                    <div className="w-6 flex justify-center">
                      {isActive ? (
                        <EqualizerBars bars={3} size="sm" tone="glacier" />
                      ) : (
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            scan.status === "completed" ? "bg-safe" : "bg-coral"
                          }`}
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{scan.project_name}</p>
                      <p className="text-[11px] font-mono text-ink-muted mt-0.5">
                        Scan #{scan.id} · <span className="capitalize">{scan.status}</span>
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`font-mono text-sm font-bold tabular-nums ${scoreColor}`}>
                        {scan.security_score}
                      </span>
                      <span className="text-[10px] font-mono text-ink-muted">/100</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel title="Quick Actions" subtitle="Jump straight into security ops">
          <div className="space-y-2.5">
            {QUICK_ACTIONS.map(({ label, desc, href, barClass }) => (
              <Link
                key={href}
                to={href}
                className="flex items-center gap-4 p-3.5 rounded-2xl glass-panel hover:border-glacier/35 hover:bg-[var(--bs-surface-hover)] transition-all group"
              >
                <div className={`w-1.5 h-8 rounded-full flex-shrink-0 ${barClass}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink group-hover:text-glacier transition-colors">
                    {label}
                  </p>
                  <p className="text-xs text-ink-muted">{desc}</p>
                </div>
                <ArrowRight size={14} className="text-ink-muted group-hover:text-glacier group-hover:translate-x-0.5 transition-all" />
              </Link>
            ))}
          </div>
        </Panel>
      </section>
    </div>
  );
}

function Panel({ title, subtitle, children }) {
  return (
    <div className="glass-embossed noise-overlay rounded-3xl p-5 card-hover">
      <div className="mb-4">
        <h2 className="font-display text-sm font-bold text-ink">{title}</h2>
        {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
