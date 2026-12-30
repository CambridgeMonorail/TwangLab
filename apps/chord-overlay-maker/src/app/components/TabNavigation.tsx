import { FC } from 'react';
import { TabsList, TabsTrigger } from '@chord-overlay-maker/ui';
import { APP_NAME } from '../constants';

type TabNavigationProps = {
  canPlay: boolean;
  canEdit: boolean;
};

const tabStyle = 'min-h-9 flex-auto px-1 sm:flex-1 data-[state=active]:bg-brand-gold data-[state=active]:text-slate-950 dark:data-[state=active]:bg-brand-gold dark:data-[state=active]:text-slate-950';

export const TabNavigation: FC<TabNavigationProps> = ({ canPlay, canEdit }) => (
  <TabsList aria-label={`${APP_NAME} workspace`} className="flex h-auto min-h-11 w-full flex-wrap p-1">
    <TabsTrigger className={tabStyle} value="setup">Setup</TabsTrigger>
    <TabsTrigger className={tabStyle} value="playback" disabled={!canPlay}>Playback</TabsTrigger>
    <TabsTrigger className={tabStyle} value="chords">Chords</TabsTrigger>
    <TabsTrigger className={tabStyle} value="editor" disabled={!canEdit}>Editor</TabsTrigger>
    <TabsTrigger className={tabStyle} value="help">Help</TabsTrigger>
  </TabsList>
);
