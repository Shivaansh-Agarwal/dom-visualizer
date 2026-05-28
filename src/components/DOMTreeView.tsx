import type { DOMNode } from '../engine/types';

interface DOMTreeViewProps {
  tree: DOMNode | null;
  hoveredNodeId: string | null;
  onHoverNode: (id: string | null) => void;
}

function DOMNodeView({
  node,
  hoveredNodeId,
  onHoverNode,
  isRoot,
}: {
  node: DOMNode;
  hoveredNodeId: string | null;
  onHoverNode: (id: string | null) => void;
  isRoot?: boolean;
}) {
  const isHighlighted = hoveredNodeId === node.id;

  if (node.type === 'text') {
    return (
      <div className={`tree-node ${isRoot ? 'tree-root' : ''}`}>
        <div
          className={`node-label ${isHighlighted ? 'highlighted' : ''}`}
          onMouseEnter={() => onHoverNode(node.id)}
          onMouseLeave={() => onHoverNode(null)}
        >
          <span className="text-content">"{node.textContent}"</span>
        </div>
      </div>
    );
  }

  if (node.type === 'comment') {
    return (
      <div className={`tree-node ${isRoot ? 'tree-root' : ''}`}>
        <div
          className={`node-label ${isHighlighted ? 'highlighted' : ''}`}
          onMouseEnter={() => onHoverNode(node.id)}
          onMouseLeave={() => onHoverNode(null)}
        >
          <span className="comment-content">&lt;!-- {node.textContent} --&gt;</span>
        </div>
      </div>
    );
  }

  const attrs = node.attributes || {};
  const attrEntries = Object.entries(attrs);

  return (
    <div className={`tree-node ${isRoot ? 'tree-root' : ''}`}>
      <div
        className={`node-label ${isHighlighted ? 'highlighted' : ''}`}
        onMouseEnter={() => onHoverNode(node.id)}
        onMouseLeave={() => onHoverNode(null)}
      >
        <span className="tag">&lt;{node.tagName}&gt;</span>
        {attrEntries.slice(0, 3).map(([key, val]) => (
          <span key={key}>
            <span className="attr-name">{key}</span>
            {val && (
              <>
                =<span className="attr-value">"{val}"</span>
              </>
            )}
          </span>
        ))}
        {attrEntries.length > 3 && (
          <span className="attr-name">+{attrEntries.length - 3} more</span>
        )}
      </div>

      {node.children.map((child) => (
        <DOMNodeView
          key={child.id}
          node={child}
          hoveredNodeId={hoveredNodeId}
          onHoverNode={onHoverNode}
        />
      ))}
    </div>
  );
}

export function DOMTreeView({ tree, hoveredNodeId, onHoverNode }: DOMTreeViewProps) {
  if (!tree) {
    return (
      <div className="viz-empty">
        <div className="icon">🌳</div>
        <div>Parse HTML to see the DOM tree</div>
      </div>
    );
  }

  return (
    <div>
      <DOMNodeView
        node={tree}
        hoveredNodeId={hoveredNodeId}
        onHoverNode={onHoverNode}
        isRoot
      />
    </div>
  );
}
