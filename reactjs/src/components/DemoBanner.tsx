import { useState } from 'react';
import { DEMO_MODE } from '../services/demoConfig';
import { resetDemoData } from '../services/demoStore';

// Shown only in the static GitHub Pages demo. Data lives in this browser
// (localStorage + IndexedDB), so a reset button is handy for presentations.
export default function DemoBanner() {
  const [resetting, setResetting] = useState(false);

  if (!DEMO_MODE) return null;

  const handleReset = async () => {
    if (!window.confirm('確定要重設所有示範資料嗎？你新增／修改的內容會清除。')) return;
    setResetting(true);
    try {
      await resetDemoData();
      window.location.hash = '#/vehicles/1/summary';
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
      setResetting(false);
    }
  };

  return (
    <div className="demo-banner" role="status">
      <span>🧪 示範模式：資料僅供測試用途</span>
      <button
        type="button"
        className="demo-reset-button"
        onClick={() => void handleReset()}
        disabled={resetting}
      >
        {resetting ? '重設中...' : '重設示範資料'}
      </button>
    </div>
  );
}
