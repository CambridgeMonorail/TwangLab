import { transcribeStem, type StemTrack } from './bassStem';

self.onmessage = (event: MessageEvent<StemTrack>) => {
  try {
    self.postMessage(transcribeStem(event.data));
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Could not analyse the bass.' });
  }
};
