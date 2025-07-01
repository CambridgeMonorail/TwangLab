import { FC, ReactNode } from 'react';
import { TabNavigation } from './TabNavigation';
import { TabValue } from '../types';

export type MainLayoutProps = {
  children?: ReactNode;
  activeTab: TabValue;
  onTabChange: (tab: TabValue) => void;
  hasFiles: boolean;
};

/**
 * MainLayout component serves as the primary container for the application UI.
 * This component provides the main structural layout for the chord overlay maker.
 */
export const MainLayout: FC<MainLayoutProps> = ({ children, activeTab, onTabChange, hasFiles }) => {
  return (
    <div
      data-testid="main-layout"
      className="min-h-screen bg-background"
    >
      {/* Song title display in top left corner */}
      {/* <SongTitleDisplay /> */}

      {/* Matsu theme texture overlay */}
      <div className="texture" />

      <div className="container mx-auto px-4 py-12 max-w-6xl relative z-10">
        <header
          data-testid="app-header"
          className="mb-12 text-center"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Chord Overlay Maker
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Create beautiful chord overlays for your videos with professional-grade timing and animations
          </p>
        </header>

        <TabNavigation activeTab={activeTab} onTabChange={onTabChange} hasFiles={hasFiles} />

        <main
          data-testid="main-content"
          className="space-y-12 mt-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
};
