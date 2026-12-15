
import { FC, useState, useEffect } from 'react';
import { ChordInfo, ChordLibraryService } from '@chord-overlay-maker/utils';

// Global queue to throttle chord diagram rendering and prevent DOM thrashing
class ChordRenderQueue {
  private queue: Array<{
    chordName: string;
    resolve: (svg: string | null) => void;
    reject: (error: Error) => void;
  }> = [];
  private isProcessing = false;
  private service = new ChordLibraryService();
  private renderCount = 0;
  private emergencyStop = false;
  private completedChords = new Map<string, string | null>(); // Cache for completed renders
  private pendingRequests = new Map<string, Promise<string | null>>(); // Track pending requests

  async addToQueue(chordName: string): Promise<string | null> {
    if (this.emergencyStop) {
      console.warn(`🚨 Emergency stop active, skipping ${chordName}`);
      return null;
    }

    // Check cache first
    if (this.completedChords.has(chordName)) {
      const cachedResult = this.completedChords.get(chordName);
      console.log(`📦 Returning cached diagram for ${chordName}`);
      return cachedResult ?? null;
    }

    // Check if this chord is already being processed
    if (this.pendingRequests.has(chordName)) {
      console.log(`⏳ Chord ${chordName} already being processed, waiting for result`);
      const existingPromise = this.pendingRequests.get(chordName);
      if (existingPromise) {
        return existingPromise;
      }
    }

    // Create new promise for this chord
    const promise = new Promise<string | null>((resolve, reject) => {
      console.log(`➕ Adding ${chordName} to render queue (queue size: ${this.queue.length})`);
      this.queue.push({ chordName, resolve, reject });
      this.processQueue();
    });

    // Store the promise so other requests for the same chord can wait for it
    this.pendingRequests.set(chordName, promise);

    return promise;
  }

  private async processQueue() {
    if (this.isProcessing || this.queue.length === 0 || this.emergencyStop) {
      return;
    }

    this.isProcessing = true;
    console.log(`🎨 Processing chord render queue, ${this.queue.length} chords pending`);

    while (this.queue.length > 0 && !this.emergencyStop) {
      const item = this.queue.shift();
      if (!item) continue;

      try {
        console.log(`🎸 Rendering chord diagram ${this.renderCount + 1}: ${item.chordName}`);
        
        // Emergency circuit breaker after 30 renders (increased since position fix should prevent crashes)
        if (this.renderCount >= 30) {
          console.error(`🚨 EMERGENCY STOP: Too many chord renders (${this.renderCount}), aborting queue to prevent memory issues`);
          this.emergencyStop = true;
          this.rejectAllRemaining();
          item.reject(new Error('Emergency stop - too many renders'));
          break;
        }

        const svg = await this.service.renderChordDiagram(item.chordName);
        this.renderCount++;
        
        // Cache the result
        this.completedChords.set(item.chordName, svg);
        
        // Clean up pending request
        this.pendingRequests.delete(item.chordName);
        
        item.resolve(svg);
        console.log(`✅ Completed chord diagram ${this.renderCount}: ${item.chordName}`);
        
        // Reduced delay since position fix should prevent crashes
        const delay = Math.min(50 + (this.renderCount * 25), 200);
        await new Promise(resolve => setTimeout(resolve, delay));
        
      } catch (error) {
        console.error(`💥 Failed to render chord diagram: ${item.chordName}`, error);
        
        // Cache null result for failures to avoid retrying
        this.completedChords.set(item.chordName, null);
        
        // Clean up pending request
        this.pendingRequests.delete(item.chordName);
        
        // More lenient failure handling - allow 5 failures before emergency stop
        if (error && this.renderCount >= 5) {
          console.error(`🚨 EMERGENCY STOP: Multiple failures detected, aborting to prevent crash`);
          this.emergencyStop = true;
          this.rejectAllRemaining();
        }
        
        item.reject(error instanceof Error ? error : new Error('Unknown error'));
      }
    }

    this.isProcessing = false;
    console.log(`✅ Chord render queue completed. Rendered: ${this.renderCount}, Emergency: ${this.emergencyStop}`);
  }

  private rejectAllRemaining() {
    while (this.queue.length > 0) {
      const item = this.queue.shift();
      if (item) {
        item.reject(new Error('Aborted due to emergency stop'));
      }
    }
  }

  // Method to reset the queue in case of emergency
  reset() {
    this.queue.length = 0;
    this.isProcessing = false;
    this.renderCount = 0;
    this.emergencyStop = false;
    this.completedChords.clear();
    this.pendingRequests.clear();
    console.log('🔄 Chord render queue reset');
  }
}

// Global singleton instance
const chordRenderQueue = new ChordRenderQueue();

export type ChordCardProps = {
  chord: ChordInfo;
  onSeek?: (time: number) => void;
};

export const ChordCard: FC<ChordCardProps> = ({ chord, onSeek }) => {
  const [svgDiagram, setSvgDiagram] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const loadDiagram = async () => {
      setIsLoading(true);
      setHasError(false);
      
      try {
        console.log(`🎵 Queuing chord for rendering: ${chord.name}`);
        const svg = await chordRenderQueue.addToQueue(chord.name);
        
        if (svg) {
          setSvgDiagram(svg);
          console.log(`🎉 Received chord diagram for: ${chord.name}`);
        } else {
          console.warn(`⚠️ No diagram returned for: ${chord.name}`);
          setHasError(true);
        }
      } catch (err) {
        console.error(`Failed to load diagram for ${chord.name}:`, err);
        setHasError(true);
        
        // If we get an "Emergency stop" error, it means we hit the safety limit
        if (err instanceof Error && err.message.includes('Emergency stop')) {
          console.warn(`🚨 Hit emergency stop limit - remaining chords will show text-only`);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadDiagram();
  }, [chord.name]);

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      {/* Header */}
      <div className="text-xl font-bold mb-3 text-center text-foreground font-display">
        {chord.name}
      </div>

      {/* Diagram */}
      <div className="flex justify-center mb-3">
        {isLoading ? (
          <div className="w-[120px] h-[140px] bg-muted border border-border rounded flex items-center justify-center">
            <div className="text-xs text-muted-foreground font-sans">Loading...</div>
          </div>
        ) : hasError ? (
          <div className="w-[120px] h-[140px] bg-muted border border-border rounded flex items-center justify-center">
            <div className="text-xs text-muted-foreground text-center font-sans">
              Diagram unavailable
            </div>
          </div>
        ) : svgDiagram ? (
          <div 
            dangerouslySetInnerHTML={{ __html: svgDiagram }}
            className="w-[120px] h-[140px]"
          />
        ) : (
          <div className="w-[120px] h-[140px] bg-muted border border-border rounded flex items-center justify-center">
            <div className="text-xs text-muted-foreground text-center font-sans">
              No diagram<br />available
            </div>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="text-sm text-muted-foreground text-center font-sans">
        First at {formatTime(chord.firstSeenSec)} • ×{chord.occurrences}
        {onSeek && (
          <div className="mt-2">
            <button type="button" className="min-h-8 rounded px-2 text-primary hover:underline focus-visible:ring-2"
              aria-label={`Seek to ${chord.name} at ${formatTime(chord.firstSeenSec)}`}
              onClick={() => onSeek(chord.firstSeenSec)}>
              Seek to {formatTime(chord.firstSeenSec)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
