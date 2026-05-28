import type { DOMNode, VisualizationStep } from './types';

let nodeCounter = 0;

function createNode(
  type: DOMNode['type'],
  depth: number,
  sourceStart: number,
  sourceEnd: number,
  overrides: Partial<DOMNode> = {}
): DOMNode {
  return {
    id: `dom-${nodeCounter++}`,
    type,
    children: [],
    depth,
    sourceStart,
    sourceEnd,
    ...overrides,
  };
}

// Self-closing tags that don't need </tag>
const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

export function parseHTML(html: string): { tree: DOMNode; steps: VisualizationStep[] } {
  nodeCounter = 0;
  const steps: VisualizationStep[] = [];
  const root = createNode('document', 0, 0, html.length, { tagName: 'document' });
  const stack: DOMNode[] = [root];
  let i = 0;

  function currentParent(): DOMNode {
    return stack[stack.length - 1];
  }

  function skipWhitespace() {
    while (i < html.length && /\s/.test(html[i])) i++;
  }

  while (i < html.length) {
    if (html[i] === '<') {
      // Comment
      if (html.slice(i, i + 4) === '<!--') {
        const start = i;
        const end = html.indexOf('-->', i + 4);
        const commentEnd = end === -1 ? html.length : end + 3;
        const content = html.slice(i + 4, end === -1 ? html.length : end);
        const node = createNode('comment', stack.length, start, commentEnd, {
          textContent: content.trim(),
        });
        currentParent().children.push(node);
        steps.push({
          id: `step-${steps.length}`,
          type: 'dom-comment',
          phase: 'dom',
          description: `Comment node: "${content.trim().slice(0, 40)}${content.trim().length > 40 ? '...' : ''}"`,
          nodeId: node.id,
          highlightRange: { start, end: commentEnd },
          treeSnapshot: structuredClone(root),
        });
        i = commentEnd;
        continue;
      }

      // Closing tag
      if (html[i + 1] === '/') {
        const start = i;
        const end = html.indexOf('>', i);
        const tagEnd = end === -1 ? html.length : end + 1;
        const tagName = html.slice(i + 2, end === -1 ? html.length : end).trim().toLowerCase();

        // Pop stack
        if (stack.length > 1 && currentParent().tagName === tagName) {
          const node = stack.pop()!;
          node.sourceEnd = tagEnd;
          steps.push({
            id: `step-${steps.length}`,
            type: 'dom-close-tag',
            phase: 'dom',
            description: `Closing </${tagName}> — moving back up to parent <${currentParent().tagName || 'document'}>`,
            nodeId: node.id,
            highlightRange: { start, end: tagEnd },
            treeSnapshot: structuredClone(root),
          });
        }
        i = tagEnd;
        continue;
      }

      // Opening tag
      const start = i;
      i++; // skip <
      let tagName = '';
      while (i < html.length && /[a-zA-Z0-9\-]/.test(html[i])) {
        tagName += html[i];
        i++;
      }
      tagName = tagName.toLowerCase();

      if (!tagName) {
        i++;
        continue;
      }

      const node = createNode('element', stack.length, start, start, { tagName, attributes: {} });
      currentParent().children.push(node);

      steps.push({
        id: `step-${steps.length}`,
        type: 'dom-open-tag',
        phase: 'dom',
        description: `Opening <${tagName}> — added as child of <${currentParent().tagName || 'document'}>`,
        nodeId: node.id,
        highlightRange: { start, end: start + tagName.length + 1 },
        treeSnapshot: structuredClone(root),
      });

      // Parse attributes
      skipWhitespace();
      while (i < html.length && html[i] !== '>' && html[i] !== '/') {
        let attrName = '';
        const attrStart = i;
        while (i < html.length && /[a-zA-Z0-9\-_:]/.test(html[i])) {
          attrName += html[i];
          i++;
        }
        if (!attrName) { i++; continue; }

        let attrValue = '';
        skipWhitespace();
        if (html[i] === '=') {
          i++; // skip =
          skipWhitespace();
          if (html[i] === '"' || html[i] === "'") {
            const quote = html[i];
            i++;
            while (i < html.length && html[i] !== quote) {
              attrValue += html[i];
              i++;
            }
            i++; // skip closing quote
          } else {
            while (i < html.length && /\S/.test(html[i]) && html[i] !== '>') {
              attrValue += html[i];
              i++;
            }
          }
        }

        node.attributes![attrName] = attrValue;
        steps.push({
          id: `step-${steps.length}`,
          type: 'dom-attribute',
          phase: 'dom',
          description: `Attribute ${attrName}="${attrValue}" on <${tagName}>`,
          nodeId: node.id,
          highlightRange: { start: attrStart, end: i },
          treeSnapshot: structuredClone(root),
        });
        skipWhitespace();
      }

      // Self-closing or void element
      const isSelfClosing = html[i] === '/' || VOID_ELEMENTS.has(tagName);
      if (html[i] === '/') i++;
      if (html[i] === '>') i++;

      node.sourceEnd = i;

      if (!isSelfClosing) {
        stack.push(node);
      }
    } else {
      // Text content
      const start = i;
      let text = '';
      while (i < html.length && html[i] !== '<') {
        text += html[i];
        i++;
      }
      const trimmed = text.trim();
      if (trimmed) {
        const node = createNode('text', stack.length, start, i, { textContent: trimmed });
        currentParent().children.push(node);
        steps.push({
          id: `step-${steps.length}`,
          type: 'dom-text',
          phase: 'dom',
          description: `Text node: "${trimmed.slice(0, 50)}${trimmed.length > 50 ? '...' : ''}"`,
          nodeId: node.id,
          highlightRange: { start, end: i },
          treeSnapshot: structuredClone(root),
        });
      }
    }
  }

  return { tree: root, steps };
}
