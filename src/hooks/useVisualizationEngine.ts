import { useState, useCallback, useRef, useEffect } from 'react';
import type { DOMNode, CSSOMTree, RenderNode, VisualizationStep } from '../engine/types';
import { parseHTML } from '../engine/html-parser';
import { parseCSS } from '../engine/css-parser';
import { buildRenderTree } from '../engine/render-tree';

export type Phase = 'dom' | 'cssom' | 'render';
export type Mode = 'instant' | 'step';

interface VisualizationState {
  domTree: DOMNode | null;
  cssomTree: CSSOMTree | null;
  renderTree: RenderNode | null;
  allSteps: VisualizationStep[];
  currentStep: number;
  isPlaying: boolean;
  speed: number; // ms between steps
  mode: Mode;
  activePhase: Phase;
  hoveredNodeId: string | null;
  hoveredRuleId: string | null;
  error: string | null;
}

export function useVisualizationEngine() {
  const [state, setState] = useState<VisualizationState>({
    domTree: null,
    cssomTree: null,
    renderTree: null,
    allSteps: [],
    currentStep: -1,
    isPlaying: false,
    speed: 500,
    mode: 'instant',
    activePhase: 'dom',
    hoveredNodeId: null,
    hoveredRuleId: null,
    error: null,
  });

  const playIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Parse and build everything
  const parse = useCallback((html: string, css: string) => {
    try {
      const { tree: domTree, steps: domSteps } = parseHTML(html);
      const { tree: cssomTree, steps: cssSteps } = parseCSS(css);
      const { tree: renderTree, steps: renderSteps } = buildRenderTree(domTree, cssomTree);

      const allSteps = [...domSteps, ...cssSteps, ...renderSteps];

      setState(prev => ({
        ...prev,
        domTree,
        cssomTree,
        renderTree,
        allSteps,
        currentStep: prev.mode === 'instant' ? allSteps.length - 1 : -1,
        isPlaying: false,
        activePhase: 'dom',
        error: null,
      }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err instanceof Error ? err.message : 'Parse error',
      }));
    }
  }, []);

  // Step controls
  const nextStep = useCallback(() => {
    setState(prev => {
      if (prev.currentStep >= prev.allSteps.length - 1) {
        return { ...prev, isPlaying: false };
      }
      const next = prev.currentStep + 1;
      const step = prev.allSteps[next];
      return {
        ...prev,
        currentStep: next,
        activePhase: step?.phase || prev.activePhase,
      };
    });
  }, []);

  const prevStep = useCallback(() => {
    setState(prev => {
      if (prev.currentStep <= 0) return prev;
      const next = prev.currentStep - 1;
      const step = prev.allSteps[next];
      return {
        ...prev,
        currentStep: next,
        activePhase: step?.phase || prev.activePhase,
      };
    });
  }, []);

  const goToStep = useCallback((step: number) => {
    setState(prev => {
      const clamped = Math.max(-1, Math.min(step, prev.allSteps.length - 1));
      const s = prev.allSteps[clamped];
      return {
        ...prev,
        currentStep: clamped,
        activePhase: s?.phase || prev.activePhase,
        isPlaying: false,
      };
    });
  }, []);

  const play = useCallback(() => {
    setState(prev => ({ ...prev, isPlaying: true }));
  }, []);

  const pause = useCallback(() => {
    setState(prev => ({ ...prev, isPlaying: false }));
  }, []);

  const reset = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: -1,
      isPlaying: false,
      activePhase: 'dom',
    }));
  }, []);

  const setSpeed = useCallback((speed: number) => {
    setState(prev => ({ ...prev, speed }));
  }, []);

  const setMode = useCallback((mode: Mode) => {
    setState(prev => ({
      ...prev,
      mode,
      currentStep: mode === 'instant' ? prev.allSteps.length - 1 : -1,
      isPlaying: false,
    }));
  }, []);

  const setActivePhase = useCallback((phase: Phase) => {
    setState(prev => ({ ...prev, activePhase: phase }));
  }, []);

  const setHoveredNode = useCallback((nodeId: string | null) => {
    setState(prev => ({ ...prev, hoveredNodeId: nodeId }));
  }, []);

  const setHoveredRule = useCallback((ruleId: string | null) => {
    setState(prev => ({ ...prev, hoveredRuleId: ruleId }));
  }, []);

  // Auto-play effect
  useEffect(() => {
    if (state.isPlaying) {
      playIntervalRef.current = setInterval(() => {
        nextStep();
      }, state.speed);
    } else {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
        playIntervalRef.current = null;
      }
    }
    return () => {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
    };
  }, [state.isPlaying, state.speed, nextStep]);

  // Get steps visible up to current step for progressive rendering
  const visibleSteps = state.allSteps.slice(0, state.currentStep + 1);
  const currentStepData = state.currentStep >= 0 ? state.allSteps[state.currentStep] : null;

  // Filter steps by phase
  const domSteps = visibleSteps.filter(s => s.phase === 'dom');
  const cssomSteps = visibleSteps.filter(s => s.phase === 'cssom');
  const renderSteps = visibleSteps.filter(s => s.phase === 'render');

  // Build partial trees for step mode
  const getPartialDOMTree = (): DOMNode | null => {
    if (state.mode === 'instant') return state.domTree;
    if (domSteps.length === 0) return null;
    // Use the last DOM step's snapshot
    const lastDomStep = domSteps[domSteps.length - 1];
    return lastDomStep.treeSnapshot as DOMNode;
  };

  const getPartialCSSOM = (): CSSOMTree | null => {
    if (state.mode === 'instant') return state.cssomTree;
    if (cssomSteps.length === 0) return null;
    const lastCssStep = cssomSteps[cssomSteps.length - 1];
    return lastCssStep.treeSnapshot as CSSOMTree;
  };

  return {
    ...state,
    visibleSteps,
    currentStepData,
    domSteps,
    cssomSteps,
    renderSteps,
    partialDOMTree: getPartialDOMTree(),
    partialCSSOM: getPartialCSSOM(),
    parse,
    nextStep,
    prevStep,
    goToStep,
    play,
    pause,
    reset,
    setSpeed,
    setMode,
    setActivePhase,
    setHoveredNode,
    setHoveredRule,
  };
}
