import React from 'react';
import { Upload } from 'lucide-react';

interface TopBarProps {
  hasProfile: boolean;
  activeSection: 'upload' | 'overview' | 'columns' | 'advisor';
  onNavigate: (section: 'upload' | 'overview' | 'columns' | 'advisor') => void;
  onTriggerUpload: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  hasProfile,
  activeSection,
  onNavigate,
  onTriggerUpload,
}) => {
  const navItems: Array<{ id: 'upload' | 'overview' | 'columns' | 'advisor'; label: string }> = [
    { id: 'upload', label: 'Upload' },
    { id: 'overview', label: 'Overview' },
    { id: 'columns', label: 'Columns' },
    { id: 'advisor', label: 'AI Advisor' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('upload');
          }}
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Data Analytics Advisor
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const disabled = !hasProfile && item.id !== 'upload';
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => onNavigate(item.id)}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  disabled
                    ? 'cursor-not-allowed border-transparent text-slate-300'
                    : isActive
                      ? 'border-blue-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:text-sm"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{hasProfile ? 'New Dataset' : 'Upload File'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
