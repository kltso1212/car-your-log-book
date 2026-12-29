import { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';
import Main from './Main';
import Header from './Header';
import DemoBanner from './components/DemoBanner';
import Footer from './Footer';
import ImageViewer from './components/ImageViewer';
import AboutModal from './components/AboutModal';

export default function App() {
  const [showAbout, setShowAbout] = useState(false);
  const aboutReturnFocus = useRef<HTMLElement | null>(null);

  const openAbout = useCallback(() => {
    aboutReturnFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setShowAbout(true);
  }, []);
  const closeAbout = useCallback(() => setShowAbout(false), []);

  // Restore focus to whichever trigger opened the About modal.
  useEffect(() => {
    if (showAbout || !aboutReturnFocus.current) return;
    const target = aboutReturnFocus.current;
    aboutReturnFocus.current = null;
    target.focus();
  }, [showAbout]);

  return (
    <div className="App">
      <ImageViewer>
        <Header onOpenAbout={openAbout} />
        <DemoBanner />
        <Main />
        <Footer onOpenAbout={openAbout} />
      </ImageViewer>
      {showAbout && <AboutModal onClose={closeAbout} />}
    </div>
  );
}
