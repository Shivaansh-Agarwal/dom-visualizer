import type { CSSOMTree, CSSRule, CSSProperty, VisualizationStep } from './types';

let ruleCounter = 0;

function calculateSpecificity(selector: string): [number, number, number] {
  let ids = 0, classes = 0, elements = 0;

  // Remove :not() wrapper but keep contents
  const cleaned = selector.replace(/:not\(([^)]*)\)/g, '$1');

  // Count #ids
  ids = (cleaned.match(/#[a-zA-Z_-][a-zA-Z0-9_-]*/g) || []).length;

  // Count .classes, [attributes], :pseudo-classes (except :not)
  classes = (cleaned.match(/\.[a-zA-Z_-][a-zA-Z0-9_-]*/g) || []).length;
  classes += (cleaned.match(/\[[^\]]*\]/g) || []).length;
  classes += (cleaned.match(/:[a-zA-Z-]+(?!\()/g) || []).length;

  // Count element selectors and pseudo-elements
  const withoutIds = cleaned.replace(/#[a-zA-Z_-][a-zA-Z0-9_-]*/g, '');
  const withoutClasses = withoutIds.replace(/\.[a-zA-Z_-][a-zA-Z0-9_-]*/g, '');
  const withoutAttrs = withoutClasses.replace(/\[[^\]]*\]/g, '');
  const withoutPseudo = withoutAttrs.replace(/:[a-zA-Z-]+/g, '');
  const tags = withoutPseudo.match(/[a-zA-Z][a-zA-Z0-9]*/g) || [];
  elements = tags.filter(t => t !== 'not').length;

  // Pseudo-elements (::before, ::after)
  elements += (cleaned.match(/::[a-zA-Z-]+/g) || []).length;

  return [ids, classes, elements];
}

export function parseCSS(css: string): { tree: CSSOMTree; steps: VisualizationStep[] } {
  ruleCounter = 0;
  const steps: VisualizationStep[] = [];
  const tree: CSSOMTree = { type: 'stylesheet', rules: [] };

  let i = 0;

  function skipWhitespaceAndComments() {
    while (i < css.length) {
      if (/\s/.test(css[i])) {
        i++;
      } else if (css[i] === '/' && css[i + 1] === '*') {
        const end = css.indexOf('*/', i + 2);
        i = end === -1 ? css.length : end + 2;
      } else {
        break;
      }
    }
  }

  while (i < css.length) {
    skipWhitespaceAndComments();
    if (i >= css.length) break;

    // Skip @rules for now (basic support)
    if (css[i] === '@') {
      const braceStart = css.indexOf('{', i);
      if (braceStart === -1) break;
      // Find matching closing brace
      let depth = 1;
      let j = braceStart + 1;
      while (j < css.length && depth > 0) {
        if (css[j] === '{') depth++;
        if (css[j] === '}') depth--;
        j++;
      }
      i = j;
      continue;
    }

    // Parse selector
    const selectorStart = i;
    let selector = '';
    while (i < css.length && css[i] !== '{') {
      selector += css[i];
      i++;
    }
    selector = selector.trim();
    if (!selector || i >= css.length) break;

    i++; // skip {

    const ruleId = `css-rule-${ruleCounter++}`;
    const specificity = calculateSpecificity(selector);

    steps.push({
      id: `step-${steps.length}`,
      type: 'css-selector',
      phase: 'cssom',
      description: `Selector "${selector}" — specificity (${specificity.join(',')})`,
      ruleId,
      highlightRange: { start: selectorStart, end: selectorStart + selector.length },
      treeSnapshot: structuredClone(tree),
    });

    // Parse declarations
    const declarations: CSSProperty[] = [];
    skipWhitespaceAndComments();

    while (i < css.length && css[i] !== '}') {
      skipWhitespaceAndComments();
      if (css[i] === '}') break;

      // Property name
      const propStart = i;
      let property = '';
      while (i < css.length && css[i] !== ':' && css[i] !== '}') {
        property += css[i];
        i++;
      }
      property = property.trim();
      if (!property || css[i] === '}') break;

      i++; // skip :

      // Property value
      let value = '';
      while (i < css.length && css[i] !== ';' && css[i] !== '}') {
        value += css[i];
        i++;
      }
      value = value.trim();
      if (css[i] === ';') i++;

      if (property && value) {
        declarations.push({ property, value });
        steps.push({
          id: `step-${steps.length}`,
          type: 'css-property',
          phase: 'cssom',
          description: `Declaration: ${property}: ${value}`,
          ruleId,
          highlightRange: { start: propStart, end: i },
          treeSnapshot: structuredClone(tree),
        });
      }

      skipWhitespaceAndComments();
    }

    if (css[i] === '}') i++;

    const rule: CSSRule = {
      id: ruleId,
      selector,
      declarations,
      specificity,
      sourceStart: selectorStart,
      sourceEnd: i,
    };
    tree.rules.push(rule);

    steps.push({
      id: `step-${steps.length}`,
      type: 'css-rule-end',
      phase: 'cssom',
      description: `Rule complete: ${selector} { ${declarations.map(d => `${d.property}: ${d.value}`).join('; ')} }`,
      ruleId,
      highlightRange: { start: selectorStart, end: i },
      treeSnapshot: structuredClone(tree),
    });
  }

  return { tree, steps };
}
