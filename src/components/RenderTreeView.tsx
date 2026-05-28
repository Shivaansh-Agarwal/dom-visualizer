import type { RenderNode } from '../engine/types';

interface RenderTreeViewProps {
  tree: RenderNode | null;
  hoveredNodeId: string | null;
  onHoverNode: (id: string | null) => void;
}

function RenderNodeView({
  node,
  hoveredNodeId,
  onHoverNode,
  isRoot,
}: {
  node: RenderNode;
  hoveredNodeId: string | null;
  onHoverNode: (id: string | null) => void;
  isRoot?: boolean;
}) {
  const isHighlighted = hoveredNodeId === node.domNodeId;

  if (node.textContent) {
    return (
      <div className={`tree-node ${isRoot ? 'tree-root' : ''}`}>
        <div
          className={`node-label ${isHighlighted ? 'highlighted' : ''}`}
          onMouseEnter={() => onHoverNode(node.domNodeId)}
          onMouseLeave={() => onHoverNode(null)}
        >
          <span className="text-content">"{node.textContent}"</span>
        </div>
      </div>
    );
  }

  const styleEntries = Object.entries(node.computedStyles);

  return (
    <div
      className={`tree-node render-node ${isRoot ? 'tree-root' : ''} ${node.excluded ? 'excluded' : ''}`}
    >
      <div>
        <div
          className={`node-label ${isHighlighted ? 'highlighted' : ''}`}
          onMouseEnter={() => onHoverNode(node.domNodeId)}
          onMouseLeave={() => onHoverNode(null)}
        >
          <span className="tag">&lt;{node.tagName}&gt;</span>
          {styleEntries.length > 0 && (
            <span className="text-content">
              {styleEntries.slice(0, 2).map(([k, v]) => `${k}: ${v}`).join('; ')}
              {styleEntries.length > 2 && ` +${styleEntries.length - 2}`}
            </span>
          )}
          {node.excludeReason && (
            <span className="exclude-reason">{node.excludeReason}</span>
          )}
        </div>

        {node.matchedRules.length > 0 && (
          <div className="matched-rules-list">
            {node.matchedRules.map((rule) => (
              <span key={rule.id} className="matched-rule-tag">
                {rule.selector}
              </span>
            ))}
          </div>
        )}
      </div>

      {node.children.map((child) => (
        <RenderNodeView
          key={child.id}
          node={child}
          hoveredNodeId={hoveredNodeId}
          onHoverNode={onHoverNode}
        />
      ))}
    </div>
  );
}

export function RenderTreeView({ tree, hoveredNodeId, onHoverNode }: RenderTreeViewProps) {
  if (!tree) {
    return (
      <div className="viz-empty">
        <div className="icon">🖥️</div>
        <div>Parse code to see the Render Tree</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
          DOM + CSSOM → Render Tree
        </div>
      </div>
    );
  }

  return (
    <div>
      <RenderNodeView
        node={tree}
        hoveredNodeId={hoveredNodeId}
        onHoverNode={onHoverNode}
        isRoot
      />
    </div>
  );
}
