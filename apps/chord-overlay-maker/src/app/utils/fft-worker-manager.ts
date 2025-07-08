interface WorkerResponse {
  chord: string;
  hpcp?: Float32Array;
  spectrum?: Float32Array;
}

/**
 * FFT Worker Manager - Handles communication with the WASM-based FFT worker
 */
export class FFTWorkerManager {
  private worker: Worker;
  private pendingRequests = new Map<number, {
    resolve: (value: WorkerResponse) => void;
    reject: (error: Error) => void;
  }>();
  private requestId = 0;

  constructor() {
    this.worker = new Worker(
      new URL('../workers/fft-worker.ts', import.meta.url),
      { type: 'module' }
    );
    
    this.worker.onmessage = ({ data }) => {
      const { requestId, ...response } = data;
      const pending = this.pendingRequests.get(requestId);
      
      if (pending) {
        this.pendingRequests.delete(requestId);
        if (response.error) {
          pending.reject(new Error(response.error));
        } else {
          pending.resolve(response);
        }
      }
    };
    
    this.worker.onerror = (error) => {
      console.error('FFT Worker error:', error);
      // Reject all pending requests
      for (const [id, pending] of this.pendingRequests.entries()) {
        pending.reject(new Error('Worker error'));
        this.pendingRequests.delete(id);
      }
    };
  }

  /**
   * Request chord detection from worker
   */
  async request(message: {
    pcm: ArrayBuffer;
    fftSize: number;
    sampleRate: number;
  }): Promise<WorkerResponse> {
    return new Promise((resolve, reject) => {
      const id = this.requestId++;
      this.pendingRequests.set(id, { resolve, reject });
      
      this.worker.postMessage({
        requestId: id,
        ...message
      }, [message.pcm]); // Transfer ownership of ArrayBuffer
    });
  }

  /**
   * Terminate the worker
   */
  terminate(): void {
    this.worker.terminate();
    
    // Reject all pending requests
    for (const [id, pending] of this.pendingRequests.entries()) {
      pending.reject(new Error('Worker terminated'));
      this.pendingRequests.delete(id);
    }
  }
}
