import { useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { html as htmlLang } from '@codemirror/lang-html';
import { css as cssLang } from '@codemirror/lang-css';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';

interface CodeEditorProps {
  html: string;
  css: string;
  onHtmlChange: (val: string) => void;
  onCssChange: (val: string) => void;
  onParse: () => void;
  maxChars: number;
}

type Tab = 'html' | 'css';

export function CodeEditor({ html, css, onHtmlChange, onCssChange, onParse, maxChars }: CodeEditorProps) {
  const [activeTab, setActiveTab] = useState<Tab>('html');

  const currentValue = activeTab === 'html' ? html : css;
  const currentLen = currentValue.length;
  const isOverLimit = currentLen > maxChars;

  return (
    <div className="editor-panel">
      <div className="editor-tabs">
        <button
          className={`editor-tab ${activeTab === 'html' ? 'active' : ''}`}
          onClick={() => setActiveTab('html')}
        >
          &lt;/&gt; HTML
        </button>
        <button
          className={`editor-tab ${activeTab === 'css' ? 'active' : ''}`}
          onClick={() => setActiveTab('css')}
        >
          {'{ } CSS'}
        </button>
      </div>

      <div className="editor-wrapper">
        {activeTab === 'html' ? (
          <CodeMirror
            value={html}
            onChange={(val) => {
              if (val.length <= maxChars + 100) onHtmlChange(val);
            }}
            extensions={[htmlLang()]}
            theme={vscodeDark}
            basicSetup={{
              lineNumbers: true,
              foldGutter: false,
              highlightActiveLine: true,
            }}
          />
        ) : (
          <CodeMirror
            value={css}
            onChange={(val) => {
              if (val.length <= maxChars + 100) onCssChange(val);
            }}
            extensions={[cssLang()]}
            theme={vscodeDark}
            basicSetup={{
              lineNumbers: true,
              foldGutter: false,
              highlightActiveLine: true,
            }}
          />
        )}
      </div>

      <div className={`char-count ${isOverLimit ? 'warning' : ''}`}>
        <span>{activeTab.toUpperCase()}</span>
        <span>{currentLen} / {maxChars}</span>
      </div>

      <button
        className="parse-btn"
        onClick={onParse}
        disabled={html.length > maxChars || css.length > maxChars}
      >
        ▶ Parse &amp; Visualize
      </button>
    </div>
  );
}
