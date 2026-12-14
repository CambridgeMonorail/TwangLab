import { Tabs, TabsContent } from '@chord-overlay-maker/ui';
import { FC, ReactNode } from 'react';
import { TabNavigation } from './TabNavigation';
import { TabValue } from '../types';
import { APP_NAME, TAGLINE } from '../constants';

export type MainLayoutProps = {
  children?: ReactNode;
  activeTab: TabValue;
  onTabChange: (tab: TabValue) => void;
  canPlay: boolean;
  canEdit: boolean;
  presenting?: boolean;
};

/**
 * MainLayout component serves as the primary container for the application UI.
 * This component provides the main structural layout for TwangerWang with new branding.
 */
export const MainLayout: FC<MainLayoutProps> = ({ children, activeTab, onTabChange, canPlay, canEdit, presenting = false }) => {
  const isSetup = activeTab === 'setup';

  return (
    <div
      data-testid="main-layout"
      className="min-h-screen bg-background relative star-cloth"
    >
      {/* Number swirl background effect */}
      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 pointer-events-none z-0 motion-safe:animate-number-swirl">
        <img 
          src="/number-swirl.svg" 
          alt="" 
          className="w-full h-full opacity-20"
          style={{ filter: 'brightness(0) invert(0.6)' }}
        />
      </div>

      {/* Dark texture overlay */}
      <div className="texture" />

      <div className={`container mx-auto px-4 max-w-6xl relative z-10 ${isSetup ? 'py-6 md:py-9' : 'py-3 md:py-4'}`}>
        {isSetup && !presenting && (
          <header
            data-testid="app-header"
            className="mb-6 md:mb-8 text-center relative"
          >
            <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-2">
              {APP_NAME}
            </h1>
            <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto leading-tight font-sans">
              <span dangerouslySetInnerHTML={{ __html: TAGLINE }} />
            </p>
          </header>
        )}

        <Tabs value={activeTab} onValueChange={value => onTabChange(value as TabValue)}>
          {!presenting && <TabNavigation canPlay={canPlay} canEdit={canEdit} />}

          <main
            data-testid="main-content"
            className={`space-y-12 ${isSetup ? 'mt-8' : 'mt-3'}`}
          >
            <TabsContent value={activeTab}>{children}</TabsContent>
          </main>
        </Tabs>
      </div>
    </div>
  );
};
