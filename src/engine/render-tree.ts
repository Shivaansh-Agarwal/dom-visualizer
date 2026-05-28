import type { DOMNode, CSSOMTree, CSSRule, RenderNode, VisualizationStep } from './types';

let renderCounter = 0;

// Elements that are not rendered
const NON_RENDER_ELEMENTS = new Set([
  'head', 'meta', 'link', 'script', 'style', 'title', 'base',
]);

/**
 * Simple CSS selector matcher.
 * Supports: tag, .class, #id, tag.class, tag#id, and combinations.
 * Does NOT support combinators (>, +, ~, space) for simplicity.
 */
function matchesSelector(node: DOMNode, selector: string): boolean {
  if (node.type !== 'element' || !node.tagName) return false;

  // Handle comma-separated selectors
  if (selector.includes(',')) {
    return selector.split(',').some(s => matchesSelector(node, s.trim()));
  }

  // For compound selectors with combinators, only match the last part (simplified)
  const parts = selector.trim().split(/\s+/);
  const lastPart = parts[parts.length - 1];

  return matchesSimpleSelector(node, lastPart);
}

function matchesSimpleSelector(node: DOMNode, selector: string): boolean {
  // Universal selector
  if (selector === '*') return true;

  const attrs = node.attributes || {};
  const classes = (attrs.class || '').split(/\s+/).filter(Boolean);

  // Parse the compound selector into tag, ids, classes
  let remaining = selector;
  let requiredTag = '';
  let requiredIds: string[] = [];
  let requiredClasses: string[] = [];

  // Extract tag (must be at the start)
  const tagMatch = remaining.match(/^([a-zA-Z][a-zA-Z0-9]*)/);
  if (tagMatch) {
    requiredTag = tagMatch[1].toLowerCase();
    remaining = remaining.slice(tagMatch[0].length);
  }

  // Extract #ids and .classes
  const tokenRegex = /([#.])([a-zA-Z_-][a-zA-Z0-9_-]*)/g;
  let match;
  while ((match = tokenRegex.exec(remaining)) !== null) {
    if (match[1] === '#') requiredIds.push(match[2]);
    if (match[1] === '.') requiredClasses.push(match[2]);
  }

  // Match tag
  if (requiredTag && node.tagName?.toLowerCase() !== requiredTag) return false;

  // Match ids
  for (const id of requiredIds) {
    if (attrs.id !== id) return false;
  }

  // Match classes
  for (const cls of requiredClasses) {
    if (!classes.includes(cls)) return false;
  }

  // Must have matched at least something
  return !!(requiredTag || requiredIds.length || requiredClasses.length);
}

function getMatchedRules(node: DOMNode, cssRules: CSSRule[]): CSSRule[] {
  return cssRules
    .filter(rule => matchesSelector(node, rule.selector))
    .sort((a, b) => {
      // Sort by specificity
      for (let i = 0; i < 3; i++) {
        if (a.specificity[i] !== b.specificity[i]) {
          return a.specificity[i] - b.specificity[i];
        }
      }
      return 0;
    });
}

function computeStyles(matchedRules: CSSRule[], inlineStyles: string = ''): Record<string, string> {
  const styles: Record<string, string> = {};

  // Apply matched rules in order (later rules override earlier)
  for (const rule of matchedRules) {
    for (const decl of rule.declarations) {
      styles[decl.property] = decl.value;
    }
  }

  // Apply inline styles (highest priority)
  if (inlineStyles) {
    const inlineDecls = inlineStyles.split(';').filter(Boolean);
    for (const decl of inlineDecls) {
      const [prop, val] = decl.split(':').map(s => s.trim());
      if (prop && val) {
        styles[prop] = val;
      }
    }
  }

  return styles;
}

export function buildRenderTree(
  domTree: DOMNode,
  cssomTree: CSSOMTree
): { tree: RenderNode; steps: VisualizationStep[] } {
  renderCounter = 0;
  const steps: VisualizationStep[] = [];

  function buildNode(domNode: DOMNode): RenderNode | null {
    const id = `render-${renderCounter++}`;

    // Text nodes
    if (domNode.type === 'text') {
      const renderNode: RenderNode = {
        id,
        domNodeId: domNode.id,
        textContent: domNode.textContent,
        matchedRules: [],
        computedStyles: {},
        children: [],
        excluded: false,
      };

      steps.push({
        id: `step-${steps.length}`,
        type: 'render-attach',
        phase: 'render',
        description: `Text "${domNode.textContent?.slice(0, 40)}..." added to render tree`,
        nodeId: domNode.id,
        treeSnapshot: structuredClone(domNode),
      });

      return renderNode;
    }

    // Comment nodes are not rendered
    if (domNode.type === 'comment') {
      steps.push({
        id: `step-${steps.length}`,
        type: 'render-exclude',
        phase: 'render',
        description: `Comment node excluded — comments are not rendered`,
        nodeId: domNode.id,
        treeSnapshot: structuredClone(domNode),
      });
      return null;
    }

    // Non-renderable elements
    if (domNode.tagName && NON_RENDER_ELEMENTS.has(domNode.tagName)) {
      steps.push({
        id: `step-${steps.length}`,
        type: 'render-exclude',
        phase: 'render',
        description: `<${domNode.tagName}> excluded — not a visual element`,
        nodeId: domNode.id,
        treeSnapshot: structuredClone(domNode),
      });
      return null;
    }

    // Match CSS rules
    const matchedRules = domNode.type === 'element' ? getMatchedRules(domNode, cssomTree.rules) : [];
    const inlineStyle = domNode.attributes?.style || '';
    const computedStylesObj = computeStyles(matchedRules, inlineStyle);

    // Check display: none
    if (computedStylesObj['display'] === 'none') {
      steps.push({
        id: `step-${steps.length}`,
        type: 'render-exclude',
        phase: 'render',
        description: `<${domNode.tagName}> excluded — display: none`,
        nodeId: domNode.id,
        treeSnapshot: structuredClone(domNode),
      });
      return null;
    }

    const renderNode: RenderNode = {
      id,
      domNodeId: domNode.id,
      tagName: domNode.tagName,
      matchedRules,
      computedStyles: computedStylesObj,
      children: [],
      excluded: false,
    };

    if (domNode.type === 'element') {
      steps.push({
        id: `step-${steps.length}`,
        type: 'render-attach',
        phase: 'render',
        description: `<${domNode.tagName}> added to render tree`,
        nodeId: domNode.id,
        treeSnapshot: structuredClone(domNode),
      });

      if (matchedRules.length > 0) {
        for (const rule of matchedRules) {
          steps.push({
            id: `step-${steps.length}`,
            type: 'render-match-rule',
            phase: 'render',
            description: `Rule "${rule.selector}" matched → ${rule.declarations.map(d => `${d.property}: ${d.value}`).join('; ')}`,
            nodeId: domNode.id,
            ruleId: rule.id,
            treeSnapshot: structuredClone(domNode),
          });
        }
      }
    }

    // Process children
    for (const child of domNode.children) {
      const childRender = buildNode(child);
      if (childRender) {
        renderNode.children.push(childRender);
      }
    }

    return renderNode;
  }

  // Start from document root
  const rootRender: RenderNode = {
    id: `render-root`,
    domNodeId: domTree.id,
    tagName: 'document',
    matchedRules: [],
    computedStyles: {},
    children: [],
    excluded: false,
  };

  for (const child of domTree.children) {
    const rendered = buildNode(child);
    if (rendered) {
      rootRender.children.push(rendered);
    }
  }

  return { tree: rootRender, steps };
}
