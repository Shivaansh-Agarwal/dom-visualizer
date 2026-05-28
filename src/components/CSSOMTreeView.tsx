import type { CSSOMTree } from '../engine/types';

interface CSSOMTreeViewProps {
  tree: CSSOMTree | null;
  hoveredRuleId: string | null;
  onHoverRule: (id: string | null) => void;
}

export function CSSOMTreeView({ tree, hoveredRuleId, onHoverRule }: CSSOMTreeViewProps) {
  if (!tree || tree.rules.length === 0) {
    return (
      <div className="viz-empty">
        <div className="icon">🎨</div>
        <div>Parse CSS to see the CSSOM</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <span
          className="node-label"
          style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }}
        >
          <span className="tag">StyleSheet</span>
          <span className="text-content">({tree.rules.length} rules)</span>
        </span>
      </div>

      {tree.rules.map((rule) => {
        const isHighlighted = hoveredRuleId === rule.id;

        return (
          <div
            key={rule.id}
            className={`cssom-rule ${isHighlighted ? 'highlighted' : ''}`}
            onMouseEnter={() => onHoverRule(rule.id)}
            onMouseLeave={() => onHoverRule(null)}
          >
            <div className="cssom-selector">
              <span>{rule.selector}</span>
              <span className="specificity-badge">
                ({rule.specificity.join(', ')})
              </span>
            </div>
            <div className="cssom-declarations">
              {rule.declarations.map((decl, i) => (
                <div key={i} className="cssom-declaration">
                  <span className="prop">{decl.property}</span>
                  <span>: </span>
                  <span className="val">{decl.value}</span>
                  <span>;</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
