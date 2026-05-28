// DOM Node types
export interface DOMNode {
  id: string;
  type: 'element' | 'text' | 'comment' | 'document';
  tagName?: string;
  attributes?: Record<string, string>;
  textContent?: string;
  children: DOMNode[];
  parent?: DOMNode;
  // For visualization
  depth: number;
  sourceStart: number;
  sourceEnd: number;
}

// CSSOM types
export interface CSSProperty {
  property: string;
  value: string;
}

export interface CSSRule {
  id: string;
  selector: string;
  declarations: CSSProperty[];
  specificity: [number, number, number]; // id, class, element
  sourceStart: number;
  sourceEnd: number;
}

export interface CSSOMTree {
  type: 'stylesheet';
  rules: CSSRule[];
}

// Render Tree types
export interface RenderNode {
  id: string;
  domNodeId: string;
  tagName?: string;
  textContent?: string;
  matchedRules: CSSRule[];
  computedStyles: Record<string, string>;
  children: RenderNode[];
  excluded: boolean;
  excludeReason?: string;
}

// Step types for animation
export type StepType =
  | 'dom-open-tag'
  | 'dom-attribute'
  | 'dom-text'
  | 'dom-close-tag'
  | 'dom-comment'
  | 'css-selector'
  | 'css-property'
  | 'css-rule-end'
  | 'render-attach'
  | 'render-exclude'
  | 'render-match-rule';

export interface VisualizationStep {
  id: string;
  type: StepType;
  phase: 'dom' | 'cssom' | 'render';
  description: string;
  nodeId?: string;
  ruleId?: string;
  highlightRange?: { start: number; end: number };
  treeSnapshot: DOMNode | CSSOMTree | RenderNode;
}

// Parser state
export interface ParserState {
  steps: VisualizationStep[];
  domTree: DOMNode;
  cssomTree: CSSOMTree;
  renderTree: RenderNode;
  currentStep: number;
  isPlaying: boolean;
  speed: number;
}
