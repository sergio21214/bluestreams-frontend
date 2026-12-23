'use client';

import { useCallback, useEffect, useState } from 'react';

import {
  adminJson,
  type TraceDetail,
  type TraceSpanView,
  type TraceSummary
} from '@/lib/admin';

import {
  Alert,
  Badge,
  Button,
  Card,
  Spinner
} from './ui';

function formatTraceDuration(value?: number | null): string {
  if (value == null || !Number.isFinite(value)) {
    return '—';
  }

  if (value < 1000) {
    return `${value.toFixed(1)} ms`;
  }

  return `${(value / 1000).toFixed(2)} s`;
}

function traceStatusTone(
  status?: string | null
): 'green' | 'red' {
  return (status ?? '').toUpperCase() === 'ERROR' ? 'red' : 'green';
}

function spanDepth(
  span: TraceSpanView,
  spansById: Map<string, TraceSpanView>
): number {
  let depth = 0;
  const seen = new Set<string>();
  let parentId = span.parentSpanId;

  while (parentId && spansById.has(parentId) && !seen.has(parentId)) {
    seen.add(parentId);
    depth += 1;
    parentId = spansById.get(parentId)?.parentSpanId;
  }

  return depth;
}

function TraceWaterfall({ trace }: { trace: TraceDetail }) {
  const spans = trace.spans ?? [];
  const totalDuration = Math.max(trace.durationMs ?? 0, 1);
  const spansById = new Map(spans.map((span) => [span.spanId, span]));

  return (
    <div>

      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/5 pb-4">

        <div className="min-w-0">

          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-400/80">
            Trace
          </p>

          <h4 className="mt-1 truncate text-base font-bold text-white">
            {trace.rootName || 'Request trace'}
          </h4>

          <p className="mt-1 truncate font-mono text-[11px] text-zinc-500">
            {trace.traceId}
          </p>

          <p className="mt-1 text-[11px] text-zinc-500">
            {trace.service || 'bluestreams-backend'}
            {trace.startTime
              ? ` · ${new Date(trace.startTime).toLocaleString()}`
              : ''}
          </p>

        </div>

        <div className="flex flex-wrap items-center gap-2">

          <Badge tone={traceStatusTone(trace.status)}>
            {trace.status || 'OK'}
          </Badge>

          <Badge tone="slate">
            {formatTraceDuration(trace.durationMs)}
          </Badge>

          <Badge tone="slate">
            {spans.length} span{spans.length === 1 ? '' : 's'}
          </Badge>

        </div>

      </div>

      <div className="mt-4 space-y-2">

        {spans.map((span) => {
          const startOffset = Math.max(0, span.startOffsetMs ?? 0);
          const duration = Math.max(0, span.durationMs ?? 0);
          const left = Math.min(100, (startOffset / totalDuration) * 100);
          const width = Math.max(
            0.8,
            Math.min(100 - left, (duration / totalDuration) * 100)
          );
          const depth = spanDepth(span, spansById);

          return (
            <div
              key={span.spanId}
              className="rounded-xl border border-white/5 bg-white/[0.02] p-3"
            >

              <div className="flex flex-wrap items-center justify-between gap-2">

                <div className="min-w-0">

                  <p
                    className="truncate text-xs font-semibold text-zinc-100"
                    style={{
                      paddingLeft: `${Math.min(depth, 6) * 12}px`
                    }}
                  >
                    {depth > 0 ? '↳ ' : ''}
                    {span.name || 'span'}
                  </p>

                  <p className="mt-0.5 text-[10px] text-zinc-500">
                    {span.service || 'backend'}
                    {span.kind ? ` · ${span.kind}` : ''}
                    {span.parentSpanId
                      ? ` · parent ${span.parentSpanId.slice(0, 8)}`
                      : ''}
                  </p>

                </div>

                <div className="flex shrink-0 items-center gap-2">

                  <Badge tone={traceStatusTone(span.status)}>
                    {span.status || 'OK'}
                  </Badge>

                  <span className="w-16 text-right font-mono text-[10px] text-zinc-400">
                    {formatTraceDuration(span.durationMs)}
                  </span>

                </div>

              </div>

              <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-white/5">

                <div
                  className={`
                    absolute
                    top-0
                    h-full
                    rounded-full
                    ${
                      traceStatusTone(span.status) === 'red'
                        ? 'bg-red-500/80'
                        : 'bg-blue-500/80'
                    }
                  `}
                  style={{
                    left: `${left}%`,
                    width: `${width}%`
                  }}
                />

              </div>

              {span.statusMessage && (
                <p className="mt-2 text-[11px] text-red-300">
                  {span.statusMessage}
                </p>
              )}

              <details className="mt-2">

                <summary className="cursor-pointer text-[11px] text-zinc-500 transition hover:text-zinc-300">
                  Attributes & events
                </summary>

                <pre className="mt-2 max-h-48 overflow-auto rounded-lg border border-white/5 bg-black/30 p-3 text-[10px] leading-relaxed text-zinc-400">
                  {JSON.stringify(
                    {
                      attributes: span.attributes ?? {},
                      events: span.events ?? []
                    },
                    null,
                    2
                  )}
                </pre>

              </details>

            </div>
          );
        })}

        {spans.length === 0 && (
          <p className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-8 text-center text-xs text-zinc-500">
            This trace has no recorded spans.
          </p>
        )}

      </div>

    </div>
  );
}

export default function TraceViewer() {
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedTraceId, setSelectedTraceId] =
    useState<string | null>(null);
  const [selectedTrace, setSelectedTrace] =
    useState<TraceDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const loadTraces = useCallback(async () => {
    try {
      const result = await adminJson<TraceSummary[]>(
        '/admin/system/traces?limit=20'
      );

      setTraces(Array.isArray(result) ? result : []);
      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load traces'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const openTrace = useCallback(async (traceId: string) => {
    setSelectedTraceId(traceId);
    setSelectedTrace(null);
    setDetailError('');
    setDetailLoading(true);

    try {
      const detail = await adminJson<TraceDetail>(
        `/admin/system/traces/${encodeURIComponent(traceId)}`
      );

      setSelectedTrace(detail);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : 'Could not load trace'
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTraces();

    const interval = setInterval(() => {
      void loadTraces();
    }, 15000);

    return () => clearInterval(interval);
  }, [loadTraces]);

  return (
    <Card>

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-400/80">
            Observability
          </p>
          <h3 className="mt-1 text-lg font-bold text-white">
            OpenTelemetry traces
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Recent backend requests and span timelines.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={() => void loadTraces()}
        >
          Refresh traces
        </Button>

      </div>

      {error && (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      {loading && traces.length === 0 ? (
        <div className="mt-5">
          <Spinner label="Loading traces..." />
        </div>
      ) : traces.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-10 text-center text-xs text-zinc-500">
          No traces recorded yet. Generate some traffic and refresh.
        </p>
      ) : (
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">

          <div className="space-y-2">

            {traces.map((trace) => (
              <button
                type="button"
                key={trace.traceId}
                onClick={() => void openTrace(trace.traceId)}
                className={`
                  w-full
                  rounded-2xl
                  border
                  p-3
                  text-left
                  transition
                  ${
                    selectedTraceId === trace.traceId
                      ? 'border-blue-500/40 bg-blue-500/10'
                      : 'border-white/5 bg-white/[0.02] hover:border-blue-500/20 hover:bg-white/[0.05]'
                  }
                `}
              >

                <div className="flex items-center justify-between gap-3">

                  <span className="truncate text-sm font-semibold text-white">
                    {trace.rootName || 'Request trace'}
                  </span>

                  <Badge tone={traceStatusTone(trace.status)}>
                    {trace.status || 'OK'}
                  </Badge>

                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">

                  <span>{formatTraceDuration(trace.durationMs)}</span>
                  <span>·</span>
                  <span>{trace.spanCount ?? 0} spans</span>

                  {(trace.errorCount ?? 0) > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-red-300">
                        {trace.errorCount} errors
                      </span>
                    </>
                  )}

                  <span className="ml-auto font-mono">
                    {trace.traceId.slice(0, 8)}
                  </span>

                </div>

                <p className="mt-1 truncate text-[11px] text-zinc-500">
                  {trace.service || 'bluestreams-backend'}
                  {trace.startTime
                    ? ` · ${new Date(trace.startTime).toLocaleTimeString()}`
                    : ''}
                </p>

              </button>
            ))}

          </div>

          <div className="min-w-0 rounded-2xl border border-white/5 bg-[#03070f] p-4">

            {!selectedTraceId ? (
              <p className="py-12 text-center text-xs text-zinc-500">
                Select a trace to inspect its span waterfall.
              </p>
            ) : detailLoading ? (
              <Spinner label="Loading trace..." />
            ) : detailError ? (
              <Alert tone="error">{detailError}</Alert>
            ) : selectedTrace ? (
              <TraceWaterfall trace={selectedTrace} />
            ) : (
              <p className="py-12 text-center text-xs text-zinc-500">
                Could not load this trace.
              </p>
            )}

          </div>

        </div>
      )}

    </Card>
  );
}
