import React, { useCallback, useState } from 'react';
import { Activity, CheckSquare, Compass } from 'lucide-react';
import { RosetteAnalyzer } from './components/RosetteAnalyzer';
import { StressAnalyzer } from './components/StressAnalyzer';
import { ValidationView } from './components/ValidationView';
import type { RosetteInput, StressInput } from './math/types';

type ActiveTab = 'stress' | 'rosette' | 'validation';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('stress');
  const [pendingStressInput, setPendingStressInput] = useState<StressInput | null>(null);
  const [pendingRosetteInput, setPendingRosetteInput] = useState<RosetteInput | null>(null);

  const handleLoadStressCase = useCallback((inp: StressInput) => {
    setPendingStressInput(inp);
    setActiveTab('stress');
  }, []);

  const handleLoadRosetteCase = useCallback((inp: RosetteInput) => {
    setPendingRosetteInput(inp);
    setActiveTab('rosette');
  }, []);

  const handleTransferToStress = useCallback((inp: StressInput) => {
    setPendingStressInput(inp);
    setActiveTab('stress');
  }, []);

  const clearStressExternal = useCallback(() => setPendingStressInput(null), []);
  const clearRosetteExternal = useCallback(() => setPendingRosetteInput(null), []);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Compass size={22} />
            </div>
            <div>
              <h1>MohrLab</h1>
              <p>2D Stress &amp; Strain Rosette Analyzer</p>
            </div>
          </div>

          <nav className="tab-nav" aria-label="Analysis modes">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'stress' ? 'active' : ''}`}
              onClick={() => setActiveTab('stress')}
            >
              <Compass size={16} />
              <span>2D Stress Analysis</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'rosette' ? 'active' : ''}`}
              onClick={() => setActiveTab('rosette')}
            >
              <Activity size={16} />
              <span>Strain Rosette</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'validation' ? 'active' : ''}`}
              onClick={() => setActiveTab('validation')}
            >
              <CheckSquare size={16} />
              <span>Validation &amp; Theory</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="app-main">
        {activeTab === 'stress' && (
          <StressAnalyzer
            externalInput={pendingStressInput}
            onExternalConsumed={clearStressExternal}
          />
        )}
        {activeTab === 'rosette' && (
          <RosetteAnalyzer
            externalInput={pendingRosetteInput}
            onExternalConsumed={clearRosetteExternal}
            onTransferToStress={handleTransferToStress}
          />
        )}
        {activeTab === 'validation' && (
          <ValidationView
            onLoadStressCase={handleLoadStressCase}
            onLoadRosetteCase={handleLoadRosetteCase}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>
            Plane Stress · Isotropic Linear Elasticity · Hibbeler Sign Convention (+σ tension, +τ downward on Mohr&apos;s circle, +θ CCW)
          </span>
        </div>
      </footer>
    </div>
  );
};

export default App;
