import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import History from './pages/History';

// Define custom check pattern in CSS for the transparency background
const bgPatternStyle = `
  .bg-checkered {
    background-image: linear-gradient(45deg, #808080 25%, transparent 25%), 
                      linear-gradient(-45deg, #808080 25%, transparent 25%), 
                      linear-gradient(45deg, transparent 75%, #808080 75%), 
                      linear-gradient(-45deg, transparent 75%, #808080 75%);
    background-size: 20px 20px;
    background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
    background-color: #fff; /* Fallback */
  }
  .dark .bg-checkered {
    background-image: linear-gradient(45deg, #374151 25%, transparent 25%), 
                      linear-gradient(-45deg, #374151 25%, transparent 25%), 
                      linear-gradient(45deg, transparent 75%, #374151 75%), 
                      linear-gradient(-45deg, transparent 75%, #374151 75%);
    background-color: #1f2937;
  }
  @keyframes fade-in {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .animate-fade-in {
    animation: fade-in 0.5s ease-out forwards;
  }
`;

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<'remover' | 'history'>('remover');
  
  // Simple Hash Router simulation without external lib for constraints
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'history') {
        setCurrentView('history');
      } else {
        setCurrentView('remover');
      }
    };

    // Set initial
    handleHashChange();

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (view: 'remover' | 'history') => {
    window.location.hash = view === 'remover' ? '' : view;
    setCurrentView(view);
  };

  const handleProcessComplete = () => {
     // Option to navigate to history automatically or just stay.
     // Let's stay on success screen as per typical flow, user can click history if they want.
  };

  return (
    <>
      <style>{bgPatternStyle}</style>
      <div className="min-h-screen bg-gray-50 dark:bg-dark-bg transition-colors duration-300 font-sans text-gray-900 dark:text-gray-100">
        <Navbar currentView={currentView} onChangeView={navigate} />
        
        {currentView === 'remover' && <Home onProcessComplete={handleProcessComplete} />}
        {currentView === 'history' && <History />}
      </div>
    </>
  );
};

export default App;
