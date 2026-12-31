import { transcribeStem, type StemTrack } from './bassStem';

globalThis.onmessage = (event: MessageEvent<StemTrack>) => {
  try {
    globalThis.postMessage(transcribeStem(event.data));
  } catch (error) {
    globalThis.postMessage({ error: error instanceof Error ? error.message : 'Could not analyse the bass.' });
  }
};
