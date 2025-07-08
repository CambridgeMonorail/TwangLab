import { FC } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@chord-overlay-maker/ui';

type TabValue = 'setup' | 'playback' | 'help' | 'chords' | 'editor' | 'test';

type TabNavigationProps = {
  activeTab: TabValue;
  onTabChange: (tab: TabValue) => void;
  hasFiles: boolean;
};

export const TabNavigation: FC<TabNavigationProps> = ({
  activeTab,
  onTabChange,
  hasFiles,
}) => {
  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => onTabChange(value as TabValue)}
      className="w-full"
    >
      <TabsList className="grid w-full grid-cols-6">
        <TabsTrigger value="setup">Setup</TabsTrigger>
        <TabsTrigger value="playback" disabled={!hasFiles}>
          Playback
        </TabsTrigger>

        <TabsTrigger value="chords">Chords</TabsTrigger>
        <TabsTrigger value="editor" disabled={!hasFiles}>
          Editor
        </TabsTrigger>
        <TabsTrigger value="test">Test</TabsTrigger>
        <TabsTrigger value="help">Help</TabsTrigger>
      </TabsList>
    </Tabs>
  );
};
