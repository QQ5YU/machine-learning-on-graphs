import type { Locale, NodeTone, Scene, SceneNode } from '../../content/schema';
import { pick } from '../../content/schema';
import type { UiStrings } from '../../i18n';

interface GraphStageProps {
  scene: Scene;
  locale: Locale;
  strings: UiStrings;
  /** 1-based figure number within the lesson, for the caption. */
  figureNumber: number;
  /** When set, nodes become clickable (node-selection explorations). */
  selectable?: boolean;
  selectedNodeIds?: string[];
  onToggleNode?: (nodeId: string) => void;
  /** Extra dashed ring (e.g. "notice this" highlight after a detour). */
  hintNodeIds?: string[];
  /** When set, edges become tappable (edge-editing interactions). */
  onEdgeClick?: (from: string, to: string) => void;
}

const NODE_R = 26;

/**
 * Paper-figure graph stage (A1 "NeurIPS 論文圖" style): flat pastel
 * circles with thin dark outlines, thin straight edges, math labels,
 * an optional (a)/(b)/(c) subpanel label, a small legend, and a
 * "Figure N:" caption. Pure presentation: it draws the declarative
 * `Scene` from content data and reports node clicks. Message flow is
 * small dots travelling along edges.
 */
export function GraphStage({
  scene,
  locale,
  strings,
  figureNumber,
  selectable = false,
  selectedNodeIds = [],
  onToggleNode,
  hintNodeIds = [],
  onEdgeClick,
}: GraphStageProps) {
  const byId = new Map(scene.nodes.map((n) => [n.id, n]));
  const highlighted = new Set(scene.highlightNodeIds ?? []);
  const hinted = new Set(hintNodeIds);
  const selected = new Set(selectedNodeIds);
  const highlightedEdges = new Set(
    (scene.highlightEdgeKeys ?? []).flatMap((k) => {
      const [a, b] = k.split('->');
      return [`${a}->${b}`, `${b}->${a}`];
    }),
  );
  const notation =
    scene.notation ?? `G = (V, E) · |V| = ${scene.nodes.length} · |E| = ${scene.edges.length}`;

  const nodeClass = (n: SceneNode) =>
    [
      'graph-node',
      `tone-${n.tone ?? 'default'}`,
      highlighted.has(n.id) ? 'is-highlighted' : '',
      hinted.has(n.id) ? 'is-hinted' : '',
      selected.has(n.id) ? 'is-selected' : '',
      selectable ? 'is-selectable' : '',
    ]
      .filter(Boolean)
      .join(' ');

  const toneLabel: Record<NodeTone, string> = {
    default: strings.figure.node,
    accent: strings.figure.focus,
    warn: strings.figure.watch,
    success: strings.figure.settled,
    muted: strings.figure.background,
  };
  const tonesPresent = [...new Set(scene.nodes.map((n) => n.tone ?? 'default'))];
  const hasDashed = scene.edges.some((e) => e.dashed);
  const hasMessages = (scene.messages?.length ?? 0) > 0;

  return (
    <figure className="graph-stage">
      <div className="figure-head">
        <span className="figure-head-title">
          {scene.panelLabel && <span className="figure-panel-label">{scene.panelLabel}</span>}
          {scene.panelTitle
            ? pick(scene.panelTitle, locale)
            : strings.figure.interactive}
        </span>
        <span className="figure-notation">{notation}</span>
      </div>

      <div className="figure-body">
        {scene.view === 'table' && scene.table ? (
          <table className="figure-table">
            <thead>
              <tr>
                {scene.table.columns.map((c, i) => (
                  <th key={i}>{pick(c, locale)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scene.table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
        <svg
          viewBox="0 0 640 400"
          role="img"
          aria-label={scene.caption ? pick(scene.caption, locale) : 'Graph diagram'}
        >
          <defs>
            <marker
              id="arrowhead"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" className="graph-arrowhead" />
            </marker>
          </defs>

          {scene.edges.map((edge, i) => {
            const a = byId.get(edge.from);
            const b = byId.get(edge.to);
            if (!a || !b) return null;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            const x1 = a.x + ux * NODE_R;
            const y1 = a.y + uy * NODE_R;
            const x2 = b.x - ux * (NODE_R + (edge.directed ? 5 : 0));
            const y2 = b.y - uy * (NODE_R + (edge.directed ? 5 : 0));
            const isHi = highlightedEdges.has(`${edge.from}->${edge.to}`);
            return (
              <g key={i}>
                {onEdgeClick && (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    className="graph-edge-hit"
                    onClick={() => onEdgeClick(edge.from, edge.to)}
                  >
                    <title>{`${edge.from}–${edge.to}`}</title>
                  </line>
                )}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  className={[
                    'graph-edge',
                    `tone-${edge.tone ?? 'default'}`,
                    edge.dashed ? 'is-dashed' : '',
                    isHi ? 'is-highlighted' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  markerEnd={edge.directed ? 'url(#arrowhead)' : undefined}
                />
                {edge.label && (
                  <text
                    x={(x1 + x2) / 2}
                    y={(y1 + y2) / 2 - 6}
                    className="graph-edge-label"
                    textAnchor="middle"
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}

          {(scene.messages ?? []).map((msg, i) => {
            const a = byId.get(msg.from);
            const b = byId.get(msg.to);
            if (!a || !b) return null;
            return (
              <circle key={i} r="4" className={`graph-message tone-${msg.tone ?? 'accent'}`}>
                <animateMotion
                  dur="1.6s"
                  begin={`${i * 0.35}s`}
                  repeatCount="indefinite"
                  path={`M ${a.x} ${a.y} L ${b.x} ${b.y}`}
                />
              </circle>
            );
          })}

          {scene.nodes.map((n) => (
            <g
              key={n.id}
              className={nodeClass(n)}
              transform={`translate(${n.x}, ${n.y})`}
              {...(selectable
                ? {
                    role: 'button' as const,
                    tabIndex: 0,
                    'aria-pressed': selected.has(n.id),
                    'aria-label': `Node ${n.label}`,
                    onClick: () => onToggleNode?.(n.id),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggleNode?.(n.id);
                      }
                    },
                  }
                : {})}
            >
              {(highlighted.has(n.id) || hinted.has(n.id) || selected.has(n.id)) && (
                <circle r={(n.radius ?? NODE_R) + 6} className="graph-node-ring" />
              )}
              <circle
                r={n.radius ?? NODE_R}
                className="graph-node-circle"
                style={n.fill ? { fill: n.fill } : undefined}
              />
              <text className="graph-node-label" textAnchor="middle" dy={5}>
                {n.label}
              </text>
              {n.sublabel && (
                <text className="graph-node-sublabel" textAnchor="middle" y={(n.radius ?? NODE_R) + 17}>
                  {n.sublabel}
                </text>
              )}
              {selected.has(n.id) && (
                <circle
                  className="graph-node-marker"
                  cx={(n.radius ?? NODE_R) - 2}
                  cy={-(n.radius ?? NODE_R) + 2}
                  r={5}
                />
              )}
            </g>
          ))}
        </svg>
        )}

        {scene.matrix && scene.view !== 'table' && (
          <aside className="figure-matrix" aria-label="Adjacency matrix">
            <p className="figure-legend-title">A</p>
            <table>
              <thead>
                <tr>
                  <th aria-hidden="true" />
                  {scene.nodes.map((n) => (
                    <th key={n.id}>{n.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scene.nodes.map((row) => (
                  <tr key={row.id}>
                    <th>{row.label}</th>
                    {scene.nodes.map((col) => {
                      const on = scene.edges.some(
                        (e) =>
                          (e.from === row.id && e.to === col.id) ||
                          (e.from === col.id && e.to === row.id),
                      );
                      const ring =
                        scene.matrixHighlight &&
                        ((scene.matrixHighlight[0] === row.id &&
                          scene.matrixHighlight[1] === col.id) ||
                          (scene.matrixHighlight[0] === col.id &&
                            scene.matrixHighlight[1] === row.id));
                      return (
                        <td
                          key={col.id}
                          className={[
                            on ? 'is-on' : '',
                            ring ? 'is-ring' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {on ? 1 : 0}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </aside>
        )}

        {scene.view !== 'table' && (
        <aside className="figure-legend" aria-label={strings.figure.legend}>
          <p className="figure-legend-title">{strings.figure.legend}</p>
          <ul>
            {tonesPresent.map((tone) => (
              <li key={tone}>
                <span className={`legend-swatch tone-${tone}`} aria-hidden="true" />
                {toneLabel[tone]}
              </li>
            ))}
            <li>
              <span className="legend-line" aria-hidden="true" />
              {strings.figure.edge}
            </li>
            {hasDashed && (
              <li>
                <span className="legend-line is-dashed" aria-hidden="true" />
                {strings.figure.candidateEdge}
              </li>
            )}
            {hasMessages && (
              <li>
                <span className="legend-dot" aria-hidden="true" />
                {strings.figure.message}
              </li>
            )}
          </ul>
        </aside>
        )}
      </div>

      {scene.caption && (
        <figcaption className="graph-caption">
          <strong>Figure {figureNumber}:</strong> {pick(scene.caption, locale)}
        </figcaption>
      )}
    </figure>
  );
}
