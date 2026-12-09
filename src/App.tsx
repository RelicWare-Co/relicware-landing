import { useCallback, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { TechStandards } from './components/TechStandards';
import { Services } from './components/Services';
import { Benefits } from './components/Benefits';
import { Footer } from './components/Footer';
import { BootSequence } from './components/BootSequence';

function App() {
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <>
      {showSplash ? <BootSequence onComplete={handleSplashComplete} /> : null}
      <div className={`site-shell ${showSplash ? 'is-under-curtain' : 'is-revealed'}`}>
        <Navbar />
        <main>
          <Hero />
          <TechStandards />
          <Services />
          <Benefits />
        </main>
        <Footer />
      </div>
    </>
  );
}

export default App;
