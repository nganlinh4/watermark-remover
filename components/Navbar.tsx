import React from 'react';

interface NavbarProps {
  currentView: 'remover' | 'history';
  onChangeView: (view: 'remover' | 'history') => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentView, onChangeView }) => {
  return (
    <header className="sticky top-0 z-20 w-full border-b border-gray-200 dark:border-dark-border bg-white/80 dark:bg-dark-bg/80 backdrop-blur-md transition-colors duration-300">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo Area */}
          <div 
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => onChangeView('remover')}
          >
            <div className="text-blue-500 dark:text-primary-500">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                 <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                 <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                 <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">IOPAINT</span>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex flex-1 items-center justify-center gap-8">
            <button
              onClick={() => onChangeView('remover')}
              className={`text-sm font-medium transition-colors ${
                currentView === 'remover' 
                  ? 'text-blue-600 dark:text-primary-400' 
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
              }`}
            >
              Watermark Remover
            </button>
            <button
              onClick={() => onChangeView('history')}
              className={`text-sm font-medium transition-colors ${
                currentView === 'history' 
                  ? 'text-blue-600 dark:text-primary-400' 
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
              }`}
            >
              History
            </button>
          </nav>


        </div>
      </div>
    </header>
  );
};

export default Navbar;
