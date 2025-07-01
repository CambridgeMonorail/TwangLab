import { FC } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@chord-overlay-maker/ui';

type TabValue = 'setup' | 'playback' | 'help';

type TabNavigationProps = {
  activeTab: TabValue;
  onTabChange: (tab: TabValue) => void;
  hasFiles: boolean;
};

export const TabNavigation: FC<TabNavigationProps> = ({ activeTab, onTabChange, hasFiles }) => {
  return (
    <Tabs value={activeTab} onValueChange={(value) => onTabChange(value as TabValue)} className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="setup">Setup</TabsTrigger>
        <TabsTrigger value="playback" disabled={!hasFiles}>
          Playback
        </TabsTrigger>
        <TabsTrigger value="help">Help</TabsTrigger>
      </TabsList>
    </Tabs>
  );
};
