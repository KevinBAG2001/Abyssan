import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileCode, Plus, Minus, Columns2, AlignJustify, Copy, CheckCheck } from 'lucide-react';
import { createHighlighter, createJavaScriptRegexEngine, type Highlighter, type ThemeRegistration } from 'shiki';
import { DivisorComparacion } from './ui/divisor-comparacion';
import { cn } from '../lib/utils';

interface DiffViewerProps {
  diff: string;
  filePath: string;
  isStaged: boolean;
}

type TipoLinea = 'header' | 'addition' | 'deletion' | 'normal' | 'meta';

type LineaDiff = {
  id: number;
  raw: string;
  type: TipoLinea;
  oldNo?: number;
  newNo?: number;
  code: string;
};

const LANG_POR_EXT: Record<string, string> = {
  ts: 'typescript',
  tsx: 'tsx',
  js: 'javascript',
  jsx: 'jsx',
  json: 'json',
  md: 'markdown',
  css: 'css',
  html: 'html',
  py: 'python',
  yml: 'yaml',
  yaml: 'yaml',
  sh: 'bash',
  rs: 'rust',
  go: 'go',
};

const NOMBRE_TEMA_SHIKI = 'abyssan-dark';

/**
 * Tema Shiki alineado con la paleta oscura de Abyssan (sin verde).
 * Mantiene contraste alto tanto sobre fondo neutro como sobre tintes azul/rojo de diff.
 */
const TEMA_SHIKI_ABYSSAN: ThemeRegistration = {
  name: NOMBRE_TEMA_SHIKI,
  type: 'dark',
  colors: {
    'editor.background': '#06060a',
    'editor.foreground': '#f0f0f5',
  },
  tokenColors: [
    {
      scope: ['comment', 'punctuation.definition.comment', 'string.comment'],
      settings: { foreground: '#8890ab', fontStyle: 'italic' },
    },
    {
      scope: ['keyword', 'storage.type', 'storage.modifier', 'keyword.control'],
      settings: { foreground: '#d8b4fe' },
    },
    {
      scope: ['entity.name.function', 'support.function', 'meta.function-call'],
      settings: { foreground: '#6b9bff' },
    },
    {
      scope: ['string', 'punctuation.definition.string', 'meta.template.expression'],
      settings: { foreground: '#a8c5ff' },
    },
    {
      scope: ['constant.numeric', 'constant.language', 'constant.character', 'variable.other.constant'],
      settings: { foreground: '#f5b041' },
    },
    {
      scope: ['entity.name.type', 'entity.name.class', 'support.type', 'support.class'],
      settings: { foreground: '#c4b5fd' },
    },
    {
      scope: ['entity.name.tag', 'support.type.property-name', 'variable.other.property'],
      settings: { foreground: '#f25555' },
    },
    {
      scope: ['entity.other.attribute-name', 'variable.parameter'],
      settings: { foreground: '#e8f0ff' },
    },
    {
      scope: ['keyword.operator', 'punctuation'],
      settings: { foreground: '#a8aec2' },
    },
    {
      scope: ['markup.inserted', 'meta.diff.header.to-file'],
      settings: { foreground: '#6b9bff' },
    },
    {
      scope: ['markup.deleted', 'invalid', 'meta.diff.header.from-file'],
      settings: { foreground: '#ff8a8a' },
    },
    {
      scope: ['markup.changed'],
      settings: { foreground: '#f5b041' },
    },
  ],
};

let highlighterPromise: Promise<Highlighter> | null = null;

function obtenerHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: [TEMA_SHIKI_ABYSSAN],
      langs: ['typescript', 'tsx', 'javascript', 'jsx', 'json', 'markdown', 'css', 'html', 'python', 'yaml', 'bash', 'rust', 'go'],
      engine: createJavaScriptRegexEngine(),
    });
  }
  return highlighterPromise;
}

function langDe(filePath: string): string | undefined {
  const ext = filePath.split('.').pop()?.toLowerCase() || '';
  return LANG_POR_EXT[ext];
}

function useEscritorioMd(): boolean {
  const [ok, setOk] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(min-width: 768px)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const alCambiar = () => setOk(mq.matches);
    mq.addEventListener('change', alCambiar);
    return () => mq.removeEventListener('change', alCambiar);
  }, []);
  return ok;
}

function parsearDiff(diff: string): LineaDiff[] {
  if (!diff) return [];
  const lines = diff.split('\n');
  let oldNo = 0;
  let newNo = 0;
  return lines.map((line, index) => {
    if (line.startsWith('diff ') || line.startsWith('index ') || line.startsWith('---') || line.startsWith('+++')) {
      return { id: index, raw: line, type: 'meta' as const, code: line };
    }
    if (line.startsWith('@@')) {
      const m = line.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (m) {
        oldNo = parseInt(m[1], 10);
        newNo = parseInt(m[2], 10);
      }
      return { id: index, raw: line, type: 'header' as const, code: line };
    }
    if (line.startsWith('+') && !line.startsWith('+++')) {
      const row: LineaDiff = { id: index, raw: line, type: 'addition', newNo, code: line.slice(1) };
      newNo += 1;
      return row;
    }
    if (line.startsWith('-') && !line.startsWith('---')) {
      const row: LineaDiff = { id: index, raw: line, type: 'deletion', oldNo, code: line.slice(1) };
      oldNo += 1;
      return row;
    }
    const row: LineaDiff = { id: index, raw: line, type: 'normal', oldNo, newNo, code: line.startsWith(' ') ? line.slice(1) : line };
    oldNo += 1;
    newNo += 1;
    return row;
  });
}

export const DiffViewer: React.FC<DiffViewerProps> = ({ diff, filePath, isStaged }) => {
  const [modo, setModo] = useState<'unified' | 'split'>('unified');
  const [htmlPorLinea, setHtmlPorLinea] = useState<Record<number, string>>({});
  const [anchoIzq, setAnchoIzq] = useState(50);
  const [copiado, setCopiado] = useState(false);
  const escritorio = useEscritorioMd();
  const marcoSplit = useRef<HTMLDivElement>(null);
  const parsedLines = useMemo(() => parsearDiff(diff), [diff]);
  const ladoALado = modo === 'split' && escritorio;

  const stats = useMemo(() => {
    let additions = 0;
    let deletions = 0;
    parsedLines.forEach((l) => {
      if (l.type === 'addition') additions++;
      if (l.type === 'deletion') deletions++;
    });
    return { additions, deletions };
  }, [parsedLines]);

  useEffect(() => {
    let cancelado = false;
    const lang = langDe(filePath);
    obtenerHighlighter()
      .then(async (hl) => {
        const pares = await Promise.all(
          parsedLines.map(async (linea) => {
            if (linea.type === 'header' || linea.type === 'meta') return null;
            if (!lang) return [linea.id, escapeHtml(linea.code)] as const;
            try {
              const html = await hl.codeToHtml(linea.code || ' ', { lang, theme: NOMBRE_TEMA_SHIKI });
              const inner = html.replace(/^<pre[^>]*>/, '').replace(/<\/pre>$/, '');
              const code = inner.replace(/^<code[^>]*>/, '').replace(/<\/code>$/, '');
              return [linea.id, code] as const;
            } catch {
              return [linea.id, escapeHtml(linea.code)] as const;
            }
          })
        );
        if (cancelado) return;
        const mapa: Record<number, string> = {};
        for (const par of pares) {
          if (par) mapa[par[0]] = par[1];
        }
        setHtmlPorLinea(mapa);
      })
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [parsedLines, filePath]);

  const filasSplit = useMemo(() => armarSplit(parsedLines), [parsedLines]);

  const copiarDiff = useCallback(async () => {
    if (!diff) return;
    try {
      await navigator.clipboard.writeText(diff);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }, [diff]);

  return (
    <div className="flex-1 flex flex-col h-full bg-void overflow-hidden font-mono min-w-0">
      <div className="min-h-10 bg-surface-container-low border-b border-outline-variant px-3 sm:px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 select-none shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary-container/20">
            <FileCode className="w-4 h-4 text-secondary" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-code-sm font-medium text-on-surface truncate">{filePath}</span>
              <span
                className={cn(
                  'text-code-sm px-1.5 py-0.5 rounded font-semibold uppercase shrink-0',
                  isStaged
                    ? 'bg-secondary-deep/50 text-secondary border border-secondary/40'
                    : 'bg-ember/15 text-ember border border-ember/40'
                )}
              >
                {isStaged ? 'Preparado' : 'Sin preparar'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-code-sm mt-0.5">
              {stats.additions > 0 && <span className="text-secondary">+{stats.additions}</span>}
              {stats.deletions > 0 && <span className="text-error">−{stats.deletions}</span>}
              {stats.additions === 0 && stats.deletions === 0 && (
                <span className="text-on-surface-variant/70">sin cambios de línea</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center bg-surface-container-high rounded border border-outline-variant p-0.5">
            <button
              type="button"
              onClick={() => setModo('unified')}
              className={cn(
                'flex items-center gap-1 px-2 py-0.5 rounded text-code-sm font-semibold transition-colors',
                !ladoALado ? 'bg-primary-fixed/20 text-primary' : 'text-on-surface-variant'
              )}
            >
              <AlignJustify className="w-3 h-3" />
              <span className="hidden sm:inline">Unificado</span>
            </button>
            <button
              type="button"
              onClick={() => setModo('split')}
              className={cn(
                'hidden md:flex items-center gap-1 px-2 py-0.5 rounded text-code-sm font-semibold transition-colors',
                ladoALado ? 'bg-primary-fixed/20 text-primary' : 'text-on-surface-variant'
              )}
            >
              <Columns2 className="w-3 h-3" />
              Lado a lado
            </button>
          </div>
          <button
            type="button"
            onClick={() => void copiarDiff()}
            disabled={!diff}
            className="inline-flex items-center gap-1 text-code-sm text-on-surface-variant hover:text-on-surface transition-colors disabled:opacity-40"
          >
            {copiado ? (
              <>
                <CheckCheck className="w-3 h-3 text-secondary" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                Copiar diff
              </>
            )}
          </button>
          <div className="hidden lg:flex items-center gap-2 text-code-sm">
            <span className="flex items-center text-secondary">
              <Plus className="w-3 h-3 mr-0.5" />
              {stats.additions}
            </span>
            <span className="flex items-center text-error">
              <Minus className="w-3 h-3 mr-0.5" />
              {stats.deletions}
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden text-code-sm min-h-0 min-w-0">
        {parsedLines.length === 0 ? (
          <div className="flex items-center justify-center h-full text-on-surface-variant/70 italic">
            Sin diferencias para mostrar en este archivo
          </div>
        ) : ladoALado ? (
          <div ref={marcoSplit} className="relative h-full min-w-0 overflow-hidden">
            <div className="h-full overflow-auto min-w-0">
              <div
                className="sticky top-0 z-10 grid border-b border-outline-variant bg-surface-container-low"
                style={{ gridTemplateColumns: `${anchoIzq}% minmax(0, 1fr)` }}
              >
                <div className="px-3 py-1.5 text-code-sm font-semibold text-on-surface-variant truncate border-r border-outline-variant">
                  Anterior
                </div>
                <div className="px-3 py-1.5 text-code-sm font-semibold text-on-surface-variant truncate">
                  Actual
                </div>
              </div>
              <div
                className="grid min-w-0"
                style={{ gridTemplateColumns: `${anchoIzq}% minmax(0, 1fr)` }}
              >
                {filasSplit.map((fila) => (
                  <React.Fragment key={`${fila.izq?.id ?? 'x'}-${fila.der?.id ?? 'y'}`}>
                    <CeldaSplit
                      lado={fila.izq}
                      html={fila.izq ? htmlPorLinea[fila.izq.id] : undefined}
                      className="border-r border-outline-variant"
                    />
                    <CeldaSplit lado={fila.der} html={fila.der ? htmlPorLinea[fila.der.id] : undefined} />
                  </React.Fragment>
                ))}
              </div>
            </div>
            <DivisorComparacion
              porcentaje={anchoIzq}
              onPorcentaje={setAnchoIzq}
              contenedorRef={marcoSplit}
            />
          </div>
        ) : (
          <div className="h-full overflow-auto p-2 space-y-[1px] min-w-0">
            {parsedLines.map((line) => (
              <FilaUnificada key={line.id} line={line} html={htmlPorLinea[line.id]} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

function FilaUnificada({ line, html }: { line: LineaDiff; html?: string }) {
  let bgClass = 'hover:bg-white/[0.02] text-on-surface-variant';
  if (line.type === 'header' || line.type === 'meta') bgClass = 'bg-secondary-deep/40 text-secondary py-1 font-bold';
  if (line.type === 'addition') bgClass = 'bg-secondary-container/15 text-secondary';
  if (line.type === 'deletion') bgClass = 'bg-error-container/35 text-error';

  return (
    <div className={`flex items-start px-2 py-0.5 min-w-0 overflow-hidden ${bgClass}`}>
      <span className="w-10 shrink-0 text-right pr-2 text-on-surface-variant/50 select-none">{line.oldNo ?? ''}</span>
      <span className="w-10 shrink-0 text-right pr-2 text-on-surface-variant/50 select-none">{line.newNo ?? ''}</span>
      <span className="w-4 shrink-0 font-bold select-none">
        {line.type === 'addition' ? '+' : line.type === 'deletion' ? '-' : ' '}
      </span>
      {html && line.type !== 'header' && line.type !== 'meta' ? (
        <code
          className="flex-1 min-w-0 overflow-x-auto whitespace-pre leading-relaxed [&_span]:bg-transparent"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="flex-1 min-w-0 overflow-x-auto whitespace-pre leading-relaxed">{line.code}</pre>
      )}
    </div>
  );
}

function CeldaSplit({
  lado,
  html,
  className,
}: {
  lado?: LineaDiff;
  html?: string;
  className?: string;
}) {
  if (!lado) {
    return <div className={cn('min-h-[1.4rem] bg-void min-w-0', className)} />;
  }
  const bg =
    lado.type === 'addition'
      ? 'bg-secondary-container/15 text-secondary'
      : lado.type === 'deletion'
        ? 'bg-error-container/35 text-error'
        : lado.type === 'header' || lado.type === 'meta'
          ? 'bg-secondary-deep/40 text-secondary'
          : 'text-on-surface-variant';
  const num = lado.type === 'addition' ? lado.newNo : lado.oldNo ?? lado.newNo;
  return (
    <div className={cn('flex items-start px-2 py-0.5 min-w-0 overflow-hidden', bg, className)}>
      <span className="w-10 shrink-0 text-right pr-2 text-on-surface-variant/50 select-none">{num ?? ''}</span>
      {html && lado.type !== 'header' && lado.type !== 'meta' ? (
        <code
          className="flex-1 min-w-0 overflow-x-auto whitespace-pre leading-relaxed [&_span]:bg-transparent"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="flex-1 min-w-0 overflow-x-auto whitespace-pre leading-relaxed">{lado.code}</pre>
      )}
    </div>
  );
}

function armarSplit(lineas: LineaDiff[]): { izq?: LineaDiff; der?: LineaDiff }[] {
  const filas: { izq?: LineaDiff; der?: LineaDiff }[] = [];
  for (const l of lineas) {
    if (l.type === 'deletion') filas.push({ izq: l });
    else if (l.type === 'addition') {
      const ultima = filas[filas.length - 1];
      if (ultima && ultima.izq?.type === 'deletion' && !ultima.der) ultima.der = l;
      else filas.push({ der: l });
    } else {
      filas.push({ izq: l, der: l });
    }
  }
  return filas;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
