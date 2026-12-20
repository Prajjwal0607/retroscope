import { useMemo } from 'react';
import type { ClaimCheckResult } from '../../ai';
import { getProfile } from '../../profiles';
import type { EvidenceItem, Finding, ProfileId } from '../../types';
import type { ScreenId } from '../NavTabs';
import { EmptyState, PageHeader } from '../ui/PageHeader';
import { useToast } from '../ui/Toast';
import {
  BarList,
  ChartCard,
  ColumnChart,
  LineChart,
  ORDINAL_BLUE,
  STATUS,
  StackedBar,
  StatTile,
  formatCompact,
} from './charts';
import { buildReportData, monthLabel, reportToMarkdown } from './reportData';

interface ReportScreenProps {
  profile: ProfileId;
  evidence: EvidenceItem[];
  findings: Finding[];
  claimsResults?: ClaimCheckResult[];
  onNavigate?: (screen: ScreenId) => void;
}

const money = (v: number) => `$${formatCompact(v)}`;

/** Year-in-numbers dashboard: KPI tiles, monthly charts, contributors, findings and promise outcomes. */
export function ReportScreen({ profile, evidence, findings, claimsResults = [], onNavigate }: ReportScreenProps) {
  const profileConfig = getProfile(profile);
  const toast = useToast();
  const data = useMemo(() => buildReportData(evidence, findings, claimsResults), [evidence, findings, claimsResults]);

  const handleDownload = () => {
    const blob = new Blob([reportToMarkdown(data, profileConfig.label)], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `retroscope-${profile}-report.md`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Report downloaded', description: link.download });
  };

  const header = (
    <PageHeader
      id="report-heading"
      eyebrow={`${profileConfig.label} · Year in numbers`}
      title="Report"
      description="Every number on this page is computed in code from your evidence, not estimated by the AI. Hover a chart for details or open its table."
      actions={
        data.evidenceCount > 0 ? (
          <>
            <button type="button" onClick={() => window.print()} className="btn-secondary">
              Print / Save PDF
            </button>
            <button type="button" onClick={handleDownload} className="btn-primary">
              Download report
            </button>
          </>
        ) : undefined
      }
    />
  );

  if (data.evidenceCount === 0) {
    return (
      <section aria-labelledby="report-heading" className="space-y-6">
        {header}
        <EmptyState title="No evidence yet">
          Load a sample year or upload your files on the Upload screen to see charts here.
          {onNavigate && (
            <div className="mt-4">
              <button type="button" className="btn-primary" onClick={() => onNavigate('upload')}>
                Go to Upload
              </button>
            </div>
          )}
        </EmptyState>
      </section>
    );
  }

  const keptRate =
    data.promises.length > 0 ? `${Math.round((data.promiseCounts.kept / data.promises.length) * 100)}%` : '—';
  const showSpend = data.totals.spend > 0;
  const showMeetings = data.totals.meetingHours > 0;
  const oddCards = (4 + (showSpend ? 1 : 0) + (showMeetings ? 1 : 0)) % 2 === 1;

  return (
    <section aria-labelledby="report-heading" className="space-y-6">
      {header}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatTile
          label="Evidence items"
          value={formatCompact(data.evidenceCount)}
          numeric={data.evidenceCount}
          hint={data.dateRange ? `${data.dateRange.from} → ${data.dateRange.to}` : undefined}
        />
        <StatTile label="Months covered" value={String(data.months.length)} numeric={data.months.length} />
        <StatTile label="Contributors" value={String(data.authors.length)} numeric={data.authors.length} hint={data.authors[0]?.label && `Most active: ${data.authors[0].label}`} />
        <StatTile label="Findings" value={String(findings.length)} numeric={findings.length} hint={findings.length === 0 ? 'Run analysis first' : `${data.confidence.thin} thin`} />
        <StatTile label="Promises kept" value={keptRate} hint={`${data.promises.length} commitments found`} />
        <StatTile label="Marked private" value={String(data.privateCount)} numeric={data.privateCount} hint="Never in shared stories" />
      </div>

      {data.takeaways.length > 0 && (
        <section className="card relative overflow-hidden p-5">
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-brand-600 to-sky-500" />
          <h3 className="section-title">Key takeaways</h3>
          <ul className="mt-3 grid gap-2 text-sm text-slate-700 md:grid-cols-2">
            {data.takeaways.map((t) => (
              <li key={t} className="flex gap-2">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                {t}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Activity by month"
          subtitle="Evidence entries per month"
          table={{ headers: ['Month', 'Entries'], rows: data.activity }}
        >
          <ColumnChart data={data.activity} ariaLabel="Column chart of evidence entries per month" valueLabel="entries" />
        </ChartCard>

        <ChartCard
          title="Strain signal"
          subtitle='Mentions of words like "stressed", "tired" or "burnout" per month'
          table={{ headers: ['Month', 'Mentions'], rows: data.strain }}
          footer={
            data.toughestMonth ? (
              <p className="text-xs text-slate-600">
                Peak: <span className="font-medium text-slate-900">{monthLabel(data.toughestMonth.month, true)}</span>{' '}
                with {data.toughestMonth.negativeWords} mentions.
              </p>
            ) : null
          }
        >
          <LineChart data={data.strain} ariaLabel="Line chart of strain-word mentions per month" valueLabel="mentions" />
        </ChartCard>

        {showSpend && (
          <ChartCard
            title="Spend by month"
            subtitle={`Total ${money(data.totals.spend)}${data.totals.income > 0 ? ` · income ${money(data.totals.income)}` : ''}`}
            table={{ headers: ['Month', 'Spend'], rows: data.spend, format: money }}
          >
            <ColumnChart data={data.spend} ariaLabel="Column chart of spend per month" format={money} />
          </ChartCard>
        )}

        {showMeetings && (
          <ChartCard
            title="Meeting hours by month"
            subtitle={`${formatCompact(data.totals.meetingHours)} hours in total · ${data.totals.lateEvents} late-evening events`}
            table={{ headers: ['Month', 'Hours'], rows: data.meetingHours }}
          >
            <ColumnChart data={data.meetingHours} ariaLabel="Column chart of meeting hours per month" valueLabel="hours" />
          </ChartCard>
        )}

        <ChartCard
          title="Who contributed"
          subtitle="Evidence items by author"
          table={{ headers: ['Author', 'Items'], rows: data.authors }}
        >
          <BarList data={data.authors.slice(0, 8)} ariaLabel="Evidence items by author" />
        </ChartCard>

        <ChartCard
          title="Sources"
          subtitle="Evidence items by file"
          className={oddCards ? 'lg:col-span-2' : ''}
          table={{ headers: ['File', 'Items'], rows: data.sources }}
        >
          <BarList data={data.sources.slice(0, 8)} ariaLabel="Evidence items by source file" />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Findings by type"
          subtitle={findings.length === 0 ? 'Run “Analyse my year” on the Findings screen' : `${findings.length} findings`}
          table={findings.length > 0 ? { headers: ['Type', 'Findings'], rows: data.findingsByType } : undefined}
        >
          {findings.length === 0 ? (
            <p className="text-sm text-slate-500">No findings yet.</p>
          ) : (
            <BarList data={data.findingsByType} ariaLabel="Findings by type" />
          )}
        </ChartCard>

        <ChartCard title="Confidence" subtitle="How well the evidence supports each finding">
          <StackedBar
            ariaLabel={`Findings by confidence: ${data.confidence.high} high, ${data.confidence.medium} medium, ${data.confidence.thin} thin`}
            segments={[
              { label: 'High', value: data.confidence.high, color: ORDINAL_BLUE[0] },
              { label: 'Medium', value: data.confidence.medium, color: ORDINAL_BLUE[1] },
              { label: 'Thin', value: data.confidence.thin, color: ORDINAL_BLUE[2] },
            ]}
          />
          <p className="mt-3 text-xs text-slate-500">
            Thin means fewer than 3 supporting items. The code enforces it, not the model.
          </p>
        </ChartCard>

        <ChartCard title="Promise outcomes" subtitle={`${data.promises.length} “I will / we will” commitments`}>
          <StackedBar
            ariaLabel={`Promises: ${data.promiseCounts.kept} kept, ${data.promiseCounts.broken} broken, ${data.promiseCounts.silent} silent`}
            segments={[
              { label: 'Kept', value: data.promiseCounts.kept, color: STATUS.good, icon: <span aria-hidden="true">✓</span> },
              { label: 'Broken', value: data.promiseCounts.broken, color: STATUS.critical, icon: <span aria-hidden="true">✕</span> },
              { label: 'Silent', value: data.promiseCounts.silent, color: STATUS.neutral, icon: <span aria-hidden="true">…</span> },
            ]}
          />
          {claimsResults.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-medium text-slate-700">Claims checked</p>
              <StackedBar
                ariaLabel={`Claims: ${data.claimCounts.supported} supported, ${data.claimCounts.weak} weak, ${data.claimCounts.no_evidence} with no evidence`}
                segments={[
                  { label: 'Supported', value: data.claimCounts.supported, color: STATUS.good, icon: <span aria-hidden="true">✓</span> },
                  { label: 'Weak', value: data.claimCounts.weak, color: STATUS.warning, icon: <span aria-hidden="true">!</span> },
                  { label: 'No evidence', value: data.claimCounts.no_evidence, color: STATUS.critical, icon: <span aria-hidden="true">✕</span> },
                ]}
              />
            </div>
          )}
        </ChartCard>
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="section-title">Month by month</h3>
          <p className="text-xs text-slate-500">Computed metrics</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-2 font-medium">Month</th>
                <th className="px-5 py-2 text-right font-medium">Entries</th>
                <th className="px-5 py-2 text-right font-medium">Strain words</th>
                {showSpend && <th className="px-5 py-2 text-right font-medium">Spend</th>}
                {showMeetings && <th className="px-5 py-2 text-right font-medium">Meeting hours</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums text-slate-800">
              {data.months.map((m) => (
                <tr key={m.month} className="hover:bg-slate-50/70">
                  <td className="px-5 py-2 font-medium text-slate-900">{monthLabel(m.month, true)}</td>
                  <td className="px-5 py-2 text-right">{m.entries}</td>
                  <td className="px-5 py-2 text-right">{m.negativeWords}</td>
                  {showSpend && <td className="px-5 py-2 text-right">{money(m.spend)}</td>}
                  {showMeetings && <td className="px-5 py-2 text-right">{m.meetingHours}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
