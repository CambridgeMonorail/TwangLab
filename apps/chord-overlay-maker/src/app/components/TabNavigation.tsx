import { FC } from 'react';
import { APP_NAME } from '../constants';
import { TabsList, TabsTrigger } from '@chord-overlay-maker/ui';


type TabNavigationProps = {
  canPlay: boolean;
  canEdit: boolean;
};

export const TabNavigation: FC<TabNavigationProps> = ({
  canPlay,
  canEdit,
}) => {
  return (
    <TabsList aria-label={`${APP_NAME} workspace`} className="grid h-11 w-full grid-cols-5 p-1 [&_[aria-selected=true]]:bg-primary [&_[aria-selected=true]]:text-primary-foreground">
        <TabsTrigger value="setup">Setup</TabsTrigger>
        <TabsTrigger value="playback" disabled={!canPlay}>
          Playback
        </TabsTrigger>

        <TabsTrigger value="chords">Chords</TabsTrigger>
        <TabsTrigger value="editor" disabled={!canEdit}>
          Editor
        </TabsTrigger>
        <TabsTrigger value="help">Help</TabsTrigger>
      </TabsList>
  );
};
