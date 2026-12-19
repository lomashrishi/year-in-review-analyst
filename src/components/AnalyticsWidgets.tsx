import React, { useMemo } from 'react';
import type { DataSource, SynthesisReport } from '../types';
import { formatINR } from '../utils/parsers';

interface AnalyticsWidgetsProps {
  sources: DataSource[];
  report: SynthesisReport | null;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const AnalyticsWidgets: React.FC<AnalyticsWidgetsProps> = React.memo(({ sources, report }) => {
  const stats = useMemo(() => {
    let totalRecords = 0;
    let totalSpend = 0;
    const categoryCounts = { journal: 0, calendar: 0, expense: 0, project: 0 };
    const monthCounts = new Array<number>(12).fill(0);
    const quarterCounts = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };

    for (const src of sources) {
      totalRecords += src.records.length;
      categoryCounts[src.category] += src.records.length;
      for (const rec of src.records) {
        if (typeof rec.amount === 'number') {
          totalSpend += rec.amount;
        }
        const m = rec.date.match(/^\d{4}-(\d{2})-/);
        if (m) {
          const monthIdx = Number(m[1]) - 1;
          if (monthIdx >= 0 && monthIdx < 12) {
            monthCounts[monthIdx] += 1;
            if (monthIdx <= 2) quarterCounts.Q1 += 1;
            else if (monthIdx <= 5) quarterCounts.Q2 += 1;
            else if (monthIdx <= 8) quarterCounts.Q3 += 1;
            else quarterCounts.Q4 += 1;
          }
        }
      }
    }

    const patterns = report?.insights.filter((i) => i.category === 'pattern').length ?? 0;
    const turning = report?.insights.filter((i) => i.category === 'turning_point').length ?? 0;
    const blind = report?.insights.filter((i) => i.category === 'blind_spot').length ?? 0;

    return {
      totalRecords,
      totalSpend,
      categoryCounts,
      monthCounts,
      quarterCounts,
      patterns,
      turning,
      blind,
    };
  }, [sources, report]);

  const maxCat = Math.max(
    1,
    stats.categoryCounts.journal,
    stats.categoryCounts.calendar,
    stats.categoryCounts.expense,
    stats.categoryCounts.project,
  );

  const maxQuarter = Math.max(
    1,
    stats.quarterCounts.Q1,
    stats.quarterCounts.Q2,
    stats.quarterCounts.Q3,
    stats.quarterCounts.Q4,
  );

  const maxMonth = Math.max(1, ...stats.monthCounts);

  // Build SVG polyline points for Jan-Dec trend curve
  const chartW = 420;
  const chartH = 110;
  const padX = 16;
  const padY = 14;
  const linePoints = stats.monthCounts
    .map((count, idx) => {
      const x = padX + (idx / 11) * (chartW - padX * 2);
      const y = chartH - padY - (count / maxMonth) * (chartH - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPoints = `${padX},${chartH - padY} ${linePoints} ${chartW - padX},${chartH - padY}`;

  // Donut ring circumference math (r = 36 -> C = 226.2)
  const r = 36;
  const C = 2 * Math.PI * r;
  const insightTotal = Math.max(1, stats.patterns + stats.turning + stats.blind);
  const pLen = ((stats.patterns || (report ? 0 : 1)) / (report ? insightTotal : 3)) * C;
  const tLen = ((stats.turning || (report ? 0 : 1)) / (report ? insightTotal : 3)) * C;
  const bLen = Math.max(0, C - pLen - tLen);

  return (
    <section
      aria-label="Year-in-review live analytics widgets"
      className="no-print grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {/* Card 1: Horizontal Category Bars (Google Material Blue/Green/Amber/Red) */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Ingested Records
          </h2>
          <span className="rounded-full bg-blue-50 dark:bg-blue-950/70 px-2.5 py-0.5 text-sm font-extrabold text-[#1a73e8] dark:text-blue-300">
            {stats.totalRecords}
          </span>
        </div>
        <div className="space-y-2 text-xs">
          {(
            [
              { label: 'Journal', val: stats.categoryCounts.journal, color: 'bg-[#1a73e8]' },
              { label: 'Calendar', val: stats.categoryCounts.calendar, color: 'bg-[#1e8e3e]' },
              { label: 'Expense', val: stats.categoryCounts.expense, color: 'bg-[#f9ab00]' },
              { label: 'Project', val: stats.categoryCounts.project, color: 'bg-[#d93025]' },
            ] as const
          ).map((item) => (
            <div key={item.label} className="space-y-0.5">
              <div className="flex justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>{item.label}</span>
                <span>{item.val}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.color} transition-all duration-300`}
                  style={{ width: `${Math.round((item.val / maxCat) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Card 2: Donut Chart (Insights / Logged Spend) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col justify-between space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Insight Mix &amp; Spend
          </h2>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {formatINR(stats.totalSpend, 0)}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <svg
            width="88"
            height="88"
            viewBox="0 0 96 96"
            role="img"
            aria-label="Donut chart of patterns, turning points, and blind spots"
            className="shrink-0"
          >
            <circle cx="48" cy="48" r={r} fill="none" stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="12" />
            <circle
              cx="48"
              cy="48"
              r={r}
              fill="none"
              stroke="#1a73e8"
              strokeWidth="12"
              strokeDasharray={`${pLen} ${C}`}
              transform="rotate(-90 48 48)"
            />
            <circle
              cx="48"
              cy="48"
              r={r}
              fill="none"
              stroke="#1e8e3e"
              strokeWidth="12"
              strokeDasharray={`${tLen} ${C}`}
              strokeDashoffset={-pLen}
              transform="rotate(-90 48 48)"
            />
            <circle
              cx="48"
              cy="48"
              r={r}
              fill="none"
              stroke="#f9ab00"
              strokeWidth="12"
              strokeDasharray={`${bLen} ${C}`}
              strokeDashoffset={-(pLen + tLen)}
              transform="rotate(-90 48 48)"
            />
            <text
              x="48"
              y="52"
              textAnchor="middle"
              className="fill-slate-900 dark:fill-white text-xs font-extrabold"
            >
              {report ? report.insights.length : 0}
            </text>
          </svg>

          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 flex-1">
            <li className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1a73e8]" />
                Patterns
              </span>
              <strong>{stats.patterns}</strong>
            </li>
            <li className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1e8e3e]" />
                Turning Pts
              </span>
              <strong>{stats.turning}</strong>
            </li>
            <li className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#f9ab00]" />
                Blind Spots
              </span>
              <strong>{stats.blind}</strong>
            </li>
          </ul>
        </div>
      </div>

      {/* Card 3: Quarterly Activity Bar Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col justify-between space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Q1–Q4 Coverage
          </h2>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Records / Qtr</span>
        </div>

        <div className="grid grid-cols-4 gap-3 items-end h-24 pt-2">
          {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => {
            const val = stats.quarterCounts[q];
            const pct = Math.max(10, Math.round((val / maxQuarter) * 100));
            return (
              <div key={q} className="flex flex-col items-center justify-end h-full gap-1">
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">{val}</span>
                <div className="w-full max-w-[26px] h-14 rounded-t-md bg-slate-200 dark:bg-slate-800 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-gradient-to-t from-[#1a73e8] to-sky-400 rounded-t-md transition-all duration-300"
                    style={{ height: `${val === 0 ? 6 : pct}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">{q}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Card 4: Monthly Activity History Area Line */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col justify-between space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Jan–Dec Rhythm
          </h2>
          <span className="text-[11px] font-semibold text-[#1a73e8] dark:text-blue-400">
            {sources.length} Source(s)
          </span>
        </div>

        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          role="img"
          aria-label="Monthly activity rhythm from January to December"
          className="w-full h-24 overflow-visible"
        >
          <defs>
            <linearGradient id="yiraAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1a73e8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1a73e8" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <polygon points={areaPoints} fill="url(#yiraAreaGrad)" />
          <polyline
            fill="none"
            stroke="#1a73e8"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePoints}
          />
          {stats.monthCounts.map((count, idx) => {
            const x = padX + (idx / 11) * (chartW - padX * 2);
            const y = chartH - padY - (count / maxMonth) * (chartH - padY * 2);
            return (
              <g key={MONTHS[idx]}>
                <circle cx={x} cy={y} r="3.5" fill="#1e8e3e" stroke="#ffffff" strokeWidth="1.5" />
                {idx % 3 === 0 && (
                  <text
                    x={x}
                    y={chartH - 1}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-semibold"
                  >
                    {MONTHS[idx]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
});

AnalyticsWidgets.displayName = 'AnalyticsWidgets';
