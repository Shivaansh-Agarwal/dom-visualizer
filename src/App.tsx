import { useState, useCallback } from 'react';
import { CodeEditor } from './components/CodeEditor';
import { DOMTreeView } from './components/DOMTreeView';
import { CSSOMTreeView } from './components/CSSOMTreeView';
import { RenderTreeView } from './components/RenderTreeView';
import { StepControls } from './components/StepControls';
import { useVisualizationEngine } from './hooks/useVisualizationEngine';
import type { Phase } from './hooks/useVisualizationEngine';
import { examples } from './data/examples';

const MAX_CHARS = 2000;

function App() {
  const [html, setHtml] = useState(examples[0].html);
  const [css, setCss] = useState(examples[0].css);

  const engine = useVisualizationEngine();

  const handleParse = useCallback(() => {
    engine.parse(html, css);
  }, [html, css, engine.parse]);

  const handleExampleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const idx = parseInt(e.target.value);
      if (idx >= 0 && idx < examples.length) {
        setHtml(examples[idx].html);
        setCss(examples[idx].css);
      }
    },
    []
  );

  const phaseConfig: { key: Phase; label: string; count: number }[] = [
    { key: 'dom', label: 'DOM Tree', count: engine.domSteps.length },
    { key: 'cssom', label: 'CSSOM', count: engine.cssomSteps.length },
    { key: 'render', label: 'Render Tree', count: engine.renderSteps.length },
  ];

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="app-logo">
          <span className="bracket">&lt;</span>
          DOM
          <span className="dot">·</span>
          CSSOM
          <span className="arrow">→</span>
          Render
          <span className="bracket">/&gt;</span>
        </div>

        <div className="header-controls">
          <select className="example-select" onChange={handleExampleChange}>
            {examples.map((ex, i) => (
              <option key={i} value={i}>
                {ex.name}
              </option>
            ))}
          </select>

          <div className="mode-toggle">
            <button
              className={`mode-btn ${engine.mode === 'instant' ? 'active' : ''}`}
              onClick={() => engine.setMode('instant')}
            >
              Instant
            </button>
            <button
              className={`mode-btn ${engine.mode === 'step' ? 'active' : ''}`}
              onClick={() => engine.setMode('step')}
            >
              Step-by-step
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="main-area">
        <CodeEditor
          html={html}
          css={css}
          onHtmlChange={setHtml}
          onCssChange={setCss}
          onParse={handleParse}
          maxChars={MAX_CHARS}
        />

        <div className="viz-panel">
          {/* Phase tabs */}
          <div className="phase-tabs">
            {phaseConfig.map(({ key, label, count }) => (
              <button
                key={key}
                className={`phase-tab ${engine.activePhase === key ? `active ${key}` : ''}`}
                onClick={() => engine.setActivePhase(key)}
              >
                {label}
                {count > 0 && <span className="count">{count}</span>}
              </button>
            ))}
          </div>

          {/* Visualization content */}
          <div className="viz-content">
            {engine.activePhase === 'dom' && (
              <DOMTreeView
                tree={engine.mode === 'step' ? engine.partialDOMTree : engine.domTree}
                hoveredNodeId={engine.hoveredNodeId}
                onHoverNode={engine.setHoveredNode}
              />
            )}
            {engine.activePhase === 'cssom' && (
              <CSSOMTreeView
                tree={engine.mode === 'step' ? engine.partialCSSOM : engine.cssomTree}
                hoveredRuleId={engine.hoveredRuleId}
                onHoverRule={engine.setHoveredRule}
              />
            )}
            {engine.activePhase === 'render' && (
              <RenderTreeView
                tree={engine.renderTree}
                hoveredNodeId={engine.hoveredNodeId}
                onHoverNode={engine.setHoveredNode}
              />
            )}
          </div>
        </div>
      </div>

      {/* Error banner */}
      {engine.error && <div className="error-banner">⚠ {engine.error}</div>}

      {/* Step controls (only in step mode) */}
      {engine.mode === 'step' && engine.allSteps.length > 0 && (
        <StepControls
          currentStep={engine.currentStep}
          totalSteps={engine.allSteps.length}
          isPlaying={engine.isPlaying}
          speed={engine.speed}
          currentStepData={engine.currentStepData}
          onPlay={engine.play}
          onPause={engine.pause}
          onNext={engine.nextStep}
          onPrev={engine.prevStep}
          onReset={engine.reset}
          onGoToStep={engine.goToStep}
          onSpeedChange={engine.setSpeed}
        />
      )}
    </div>
  );
}

export default App;
