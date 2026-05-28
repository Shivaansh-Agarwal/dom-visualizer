import type { VisualizationStep } from '../engine/types';

interface StepControlsProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  currentStepData: VisualizationStep | null;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onReset: () => void;
  onGoToStep: (step: number) => void;
  onSpeedChange: (speed: number) => void;
}

export function StepControls({
  currentStep,
  totalSteps,
  isPlaying,
  speed,
  currentStepData,
  onPlay,
  onPause,
  onNext,
  onPrev,
  onReset,
  onGoToStep,
  onSpeedChange,
}: StepControlsProps) {
  return (
    <>
      {currentStepData && (
        <div className="step-info">
          <span className={`phase-badge ${currentStepData.phase}`}>
            {currentStepData.phase}
          </span>
          <span>{currentStepData.description}</span>
        </div>
      )}

      <div className="step-controls-bar">
        <button className="step-btn" onClick={onReset} title="Reset">
          ⏮
        </button>
        <button
          className="step-btn"
          onClick={onPrev}
          disabled={currentStep <= 0}
          title="Previous"
        >
          ◀
        </button>

        {isPlaying ? (
          <button className="step-btn primary" onClick={onPause} title="Pause">
            ⏸ Pause
          </button>
        ) : (
          <button
            className="step-btn primary"
            onClick={onPlay}
            disabled={currentStep >= totalSteps - 1}
            title="Play"
          >
            ▶ Play
          </button>
        )}

        <button
          className="step-btn"
          onClick={onNext}
          disabled={currentStep >= totalSteps - 1}
          title="Next"
        >
          ▶
        </button>

        <div className="step-progress">
          <input
            type="range"
            className="step-slider"
            min={-1}
            max={totalSteps - 1}
            value={currentStep}
            onChange={(e) => onGoToStep(parseInt(e.target.value))}
          />
          <span className="step-counter">
            {currentStep + 1} / {totalSteps}
          </span>
        </div>

        <div className="speed-control">
          <span>Speed:</span>
          <select
            value={speed}
            onChange={(e) => onSpeedChange(parseInt(e.target.value))}
          >
            <option value={1000}>0.5x</option>
            <option value={500}>1x</option>
            <option value={250}>2x</option>
            <option value={100}>5x</option>
          </select>
        </div>
      </div>
    </>
  );
}
