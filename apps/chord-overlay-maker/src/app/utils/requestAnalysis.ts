import { decodeChart } from './validation';
import { readBeatTimes } from './beatLoop';

async function readAnalysisResponse(response: Response) {
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The analysis workstation is unavailable. You can still play the file or import a chart.');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Chord analysis failed.');
  return data;
}

export async function requestAnalysis(file: File, signal: AbortSignal, report: (status: string) => void) {
  const endpoint = '/api/chord-analysis';
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'X-Audio-Filename': encodeURIComponent(file.name) },
    body: file,
    signal,
  });
  const job = await readAnalysisResponse(response);
  signal.throwIfAborted();
  if (typeof job.id !== 'string') throw new Error('The workstation did not return an analysis job.');
  report('Waiting for the workstation…');

  const url = endpoint + '/' + encodeURIComponent(job.id);
  while (true) {
    signal.throwIfAborted();
    const result = await readAnalysisResponse(await fetch(url, { signal }));
    signal.throwIfAborted();
    switch (result.status) {
      case 'complete':
        return { chart: decodeChart(result.chart), beats: readBeatTimes(result.beats) };
      case 'failed':
        throw new Error(typeof result.error === 'string' ? result.error : 'Chord analysis failed.');
      case 'extracting':
        report('Extracting audio on the workstation…');
        break;
      case 'analysing':
        report('Analysing chords on the workstation…');
        break;
      default:
        throw new Error('The workstation returned an unknown job status.');
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}
