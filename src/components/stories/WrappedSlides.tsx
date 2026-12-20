import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { EvidenceItem, Finding } from '../../types';
import { buildReportData, monthLabel } from '../report/reportData';
import { AnimatedNumber, prefersReducedMotion } from '../ui/AnimatedNumber';

interface WrappedSlidesProps {
  open: boolean;
  onClose: () => void;
  evidence: EvidenceItem[];
  findings: Finding[];
  profileLabel: string;
  year: string;
}

interface Slide {
  id: string;
  bg: string;
  content: ReactNode;
  label: string;
}

const SLIDE_MS = 6000;

/** Big kicker + headline layout shared by the slides. */
function SlideBody({ kicker, children, foot }: { kicker: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">{kicker}</p>
      <div className="animate-slide-in space-y-4">{children}</div>
      <div className="min-h-[1.5rem] text-sm text-white/70">{foot}</div>
    </div>
  );
}

/** Spotify-Wrapped-style slideshow of the year, built only from the evidence it is given. */
export function WrappedSlides({ open, onClose, evidence, findings, profileLabel, year }: WrappedSlidesProps) {
  const data = useMemo(() => buildReportData(evidence, findings, []), [evidence, findings]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [cycle, setCycle] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<Element | null>(null);

  const slides: Slide[] = useMemo(() => {
    const list: Slide[] = [
      {
        id: 'intro',
        label: 'Intro',
        bg: 'from-brand-700 via-violet-600 to-fuchsia-500',
        content: (
          <SlideBody kicker={`${profileLabel} · Year Wrapped`} foot="Tap the right side to continue">
            <p className="text-7xl font-black tracking-tighter sm:text-8xl">{year}</p>
            <p className="max-w-sm text-2xl font-semibold leading-snug">Your year, with receipts.</p>
          </SlideBody>
        ),
      },
      {
        id: 'evidence',
        label: 'Evidence',
        bg: 'from-sky-600 via-cyan-500 to-teal-400',
        content: (
          <SlideBody kicker="It all started with" foot={data.dateRange ? `${data.dateRange.from} → ${data.dateRange.to}` : undefined}>
            <p className="text-7xl font-black tracking-tighter tabular-nums sm:text-8xl">
              <AnimatedNumber value={data.evidenceCount} durationMs={1400} />
            </p>
            <p className="text-2xl font-semibold">pieces of evidence</p>
            <p className="text-lg text-white/85">
              across {data.months.length} months from {data.authors.length} {data.authors.length === 1 ? 'source' : 'contributors'}.
            </p>
          </SlideBody>
        ),
      },
    ];

    if (data.busiestMonth) {
      const max = Math.max(1, ...data.months.map((m) => m.entries));
      const busiest = data.busiestMonth;
      list.push({
        id: 'busiest',
        label: 'Busiest month',
        bg: 'from-emerald-600 via-emerald-500 to-lime-400',
        content: (
          <SlideBody kicker="Your busiest month was">
            <p className="text-6xl font-black tracking-tighter sm:text-7xl">{monthLabel(busiest.month, true)}</p>
            <p className="text-xl font-semibold">{busiest.entries} entries that month.</p>
            <div aria-hidden="true" className="flex h-24 items-end gap-1.5 pt-2">
              {data.months.map((m, i) => (
                <span
                  key={m.month}
                  className={`grow-y w-full rounded-t-[4px] ${m.month === busiest.month ? 'bg-white' : 'bg-white/35'}`}
                  style={{ height: `${Math.max(6, (m.entries / max) * 100)}%`, animationDelay: `${i * 50}ms` }}
                />
              ))}
            </div>
          </SlideBody>
        ),
      });
    }

    if (data.toughestMonth) {
      const tough = data.toughestMonth;
      list.push({
        id: 'tough',
        label: 'Hardest stretch',
        bg: 'from-rose-600 via-orange-500 to-amber-400',
        content: (
          <SlideBody kicker="The hardest stretch" foot='Counted from words like "stressed", "tired" and "burnout".'>
            <p className="text-6xl font-black tracking-tighter sm:text-7xl">{monthLabel(tough.month, true)}</p>
            <p className="text-xl font-semibold">
              <AnimatedNumber value={tough.negativeWords} /> mentions of strain.
            </p>
            <p className="text-lg text-white/85">
              {data.totals.negativeWords} across the whole year.
            </p>
          </SlideBody>
        ),
      });
    }

    if (data.authors.length > 1) {
      const top = data.authors[0];
      list.push({
        id: 'people',
        label: 'People',
        bg: 'from-amber-500 via-orange-400 to-yellow-300',
        content: (
          <SlideBody kicker="Most active voice">
            <p className="text-6xl font-black tracking-tighter text-ink sm:text-7xl">{top.label}</p>
            <p className="text-xl font-semibold text-ink/90">
              {Math.round((top.value / Math.max(1, data.evidenceCount)) * 100)}% of all the evidence.
            </p>
            <ul className="flex flex-wrap gap-2 text-sm text-ink">
              {data.authors.slice(1, 6).map((a) => (
                <li key={a.label} className="rounded-full bg-white/50 px-3 py-1">
                  {a.label} · {a.value}
                </li>
              ))}
            </ul>
          </SlideBody>
        ),
      });
    }

    if (data.promises.length > 0) {
      list.push({
        id: 'promises',
        label: 'Promises',
        bg: 'from-violet-700 via-purple-600 to-indigo-500',
        content: (
          <SlideBody kicker='Every "I will" and "we will"'>
            <p className="text-6xl font-black tracking-tighter tabular-nums sm:text-7xl">
              <AnimatedNumber value={data.promises.length} />
            </p>
            <p className="text-xl font-semibold">commitments made.</p>
            <dl className="grid grid-cols-3 gap-3 pt-2">
              {[
                ['Kept', data.promiseCounts.kept],
                ['Broken', data.promiseCounts.broken],
                ['Silent', data.promiseCounts.silent],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white/15 p-3 text-center">
                  <dt className="text-xs uppercase tracking-wider text-white/70">{label}</dt>
                  <dd className="text-3xl font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </SlideBody>
        ),
      });
    }

    list.push({
      id: 'findings',
      label: 'Lessons',
      bg: 'from-slate-900 via-ink to-brand-900',
      content: (
        <SlideBody kicker="What the evidence says" foot={findings.length > 0 ? 'Each one cites its evidence.' : undefined}>
          {findings.length === 0 ? (
            <p className="text-3xl font-semibold leading-snug">Run “Analyse my year” to add evidence-backed lessons here.</p>
          ) : (
            <ol className="space-y-3">
              {findings.slice(0, 3).map((f, i) => (
                <li key={f.id} className="animate-slide-in rounded-2xl bg-white/10 p-4" style={{ animationDelay: `${i * 150}ms` }}>
                  <p className="text-[11px] uppercase tracking-wider text-brand-200">
                    {f.type.replace('_', ' ')} · {f.confidence}
                  </p>
                  <p className="mt-1 text-lg font-semibold leading-snug">{f.title}</p>
                </li>
              ))}
            </ol>
          )}
        </SlideBody>
      ),
    });

    list.push({
      id: 'outro',
      label: 'Outro',
      bg: 'from-brand-600 via-sky-500 to-cyan-400',
      content: (
        <SlideBody kicker="That was your year" foot="Built only from items you did not mark private.">
          <p className="text-5xl font-black leading-tight tracking-tighter sm:text-6xl">Honest. Cited. Yours.</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setIndex(0);
                setPlaying(true);
                setCycle((c) => c + 1);
              }}
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-white/90"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onClose();
              }}
              className="rounded-full border border-white/50 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              Close
            </button>
          </div>
        </SlideBody>
      ),
    });
    return list;
  }, [data, findings, profileLabel, year, onClose]);

  const go = useCallback(
    (delta: number) => {
      setIndex((i) => Math.min(slides.length - 1, Math.max(0, i + delta)));
      setCycle((c) => c + 1);
    },
    [slides.length],
  );

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement;
      setIndex(0);
      setPlaying(!prefersReducedMotion());
      setCycle((c) => c + 1);
      requestAnimationFrame(() => closeRef.current?.focus());
    } else if (returnFocus.current instanceof HTMLElement) {
      returnFocus.current.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open || !playing || index >= slides.length - 1) return;
    const timer = setTimeout(() => go(1), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [open, playing, index, cycle, slides.length, go]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowRight') go(1);
      else if (event.key === 'ArrowLeft') go(-1);
      else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, go, onClose]);

  if (!open) return null;

  const slide = slides[index];

  return createPortal(
    <div className="no-print fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${year} Year Wrapped`}
        className="relative aspect-[9/16] max-h-[92vh] w-full max-w-[26rem] animate-scale-in overflow-hidden rounded-[2rem] shadow-2xl"
      >
        <div className={`absolute inset-0 bg-gradient-to-br transition-colors duration-500 ${slide.bg}`} />
        <div aria-hidden="true" className="absolute -right-16 top-24 h-56 w-56 animate-float rounded-full bg-white/15 blur-2xl" />
        <div aria-hidden="true" className="absolute -left-10 bottom-20 h-40 w-40 animate-float rounded-full bg-black/10 blur-2xl [animation-delay:1.5s]" />

        <div className="absolute inset-x-4 top-4 z-20 flex gap-1">
          {slides.map((s, i) => (
            <span key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <span
                key={`${s.id}-${cycle}`}
                className={`block h-full origin-left rounded-full bg-white ${i === index && playing ? 'grow-x' : ''}`}
                style={{
                  transform: i < index ? 'scaleX(1)' : i > index ? 'scaleX(0)' : undefined,
                  animationDuration: `${SLIDE_MS}ms`,
                  animationTimingFunction: 'linear',
                  ...(i === index && !playing ? { transform: 'scaleX(0.05)' } : {}),
                }}
              />
            </span>
          ))}
        </div>

        <div className="absolute right-3 top-8 z-30 flex gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
            className="grid h-8 w-8 place-items-center rounded-full bg-black/20 text-sm text-white hover:bg-black/30"
          >
            {playing ? '❚❚' : '▶'}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close Year Wrapped"
            className="grid h-8 w-8 place-items-center rounded-full bg-black/20 text-lg leading-none text-white hover:bg-black/30"
          >
            ×
          </button>
        </div>

        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => go(-1)}
          disabled={index === 0}
          className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-w-resize disabled:cursor-default"
        />
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => go(1)}
          disabled={index === slides.length - 1}
          className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-e-resize disabled:cursor-default"
        />

        <div key={`${slide.id}-${cycle}`} aria-live="polite" className="pointer-events-none relative z-20 h-full px-7 pb-8 pt-16 text-white [&_button]:pointer-events-auto">
          <span className="sr-only">
            Slide {index + 1} of {slides.length}: {slide.label}.
          </span>
          {slide.content}
        </div>
      </div>
    </div>,
    document.body,
  );
}
