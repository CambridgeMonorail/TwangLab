> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recognition benchmarks](benchmarks/README.md)

# Accuracy-Focused Pipeline Testing Strategy

## 🎯 Problem: Current Focus vs Needed Focus

### Current Testing Approach
- ✅ **Performance Metrics**: Duration, memory usage per stage
- ✅ **Stage Visualization**: Pretty cards showing processing stats  
- ❌ **Accuracy Analysis**: Limited to final chord detection only
- ❌ **Stage Quality**: No measurement of intermediate stage quality
- ❌ **Bottleneck ID**: Can't identify where accuracy is lost

### What We Need for Accuracy Improvement
- **Stage-by-Stage Quality Metrics**: Measure accuracy at each stage
- **Ground Truth Comparison**: Compare each stage output with expected results
- **Quality Degradation Tracking**: See where accuracy drops through the pipeline
- **Actionable Recommendations**: Specific suggestions for each stage

## 🔧 Enhanced Accuracy Testing Plan

### Phase 1: Quick Accuracy Enhancements (This Week)

**1. Add Ground Truth Test Cases**
Create known test cases with expected results at each stage:
```typescript
const testCases = {
  'c-major-100bpm': {
    expectedChords: [
      { name: 'C', startTime: 0, endTime: 2 },
      { name: 'Dm', startTime: 2, endTime: 4 },
      { name: 'Em', startTime: 4, endTime: 6 },
      // ... complete progression
    ],
    expectedPitches: [
      { time: 0, pitches: ['C', 'E', 'G'] },
      { time: 2, pitches: ['D', 'F', 'A'] },
      // ... expected pitch content
    ],
    metadata: {
      key: 'C major',
      bpm: 100,
      genre: 'simple progression'
    }
  }
};
```

**2. Add Stage Quality Indicators to UI**
Enhance the existing stage visualization with quality scores:
- 🟢 **Green**: Stage working well (>80% accuracy)  
- 🟡 **Yellow**: Stage has issues (50-80% accuracy)
- 🔴 **Red**: Stage failing (<50% accuracy)

**3. Add Accuracy Metrics to Each Stage Card**
Current cards show: Duration, Memory
Enhanced cards show: Duration, Memory, **Quality Score**, **Issues Found**

### Phase 2: Detailed Stage Analysis (Next Week)

**1. Chromagram Quality Analysis**
- **Pitch Detection Accuracy**: How well are chord tones detected?
- **Noise Ratio**: How much non-chord content is present?
- **Octave Consistency**: Are the same pitches detected across octaves?

**2. Template Matching Analysis**  
- **Template Effectiveness**: Do templates match real chord audio?
- **Confidence Calibration**: Do high confidence scores = correct chords?
- **False Positive Rate**: How many wrong matches per minute?

**3. Temporal Analysis Quality**
- **Stability Detection**: Are stable chords detected as stable?
- **Change Detection**: Are chord changes detected at the right time?
- **Smoothing Balance**: Too much smoothing vs too little?

### Phase 3: Actionable Recommendations (Following Week)

**1. Real-Time Issue Detection**
As the pipeline runs, automatically detect:
- "Chromagram too sparse - try lowering noise gate"
- "Template matching confidence too low - try simpler template set"  
- "Too many false chord changes - increase stability window"

**2. Configuration Suggestions**
Based on accuracy analysis, suggest specific config changes:
- "For this audio, try: frameSize: 2048, noiseGate: 0.05"
- "Your accuracy would improve with: templateSet: 'basic'"

## 🚀 Immediate Implementation Plan

### Step 1: Add Accuracy Metrics to Existing UI (Today)

1. **Enhance StageResult Interface**
```typescript
export interface StageResult {
  stageName: string;
  timestamp: number;
  input: unknown;
  output: unknown;
  metadata: Record<string, unknown>;
  performance: {
    duration: number;
    memoryUsage?: number;
  };
  // ADD THESE:
  quality: {
    score: number;           // 0-1 quality score
    issues: string[];        // List of detected issues
    recommendations: string[]; // Specific suggestions
  };
}
```

2. **Update Stage Visualization Cards**
Add quality indicators to the existing cards in ChordDetectionTestPage.tsx:
```tsx
<Card className={`p-4 ${getQualityColor(stage.quality.score)}`}>
  <CardHeader className="pb-2">
    <CardTitle className="text-sm flex items-center">
      {stageName}
      <QualityBadge score={stage.quality.score} />
    </CardTitle>
  </CardHeader>
  <CardContent className="pt-0">
    <div className="text-xs">
      <div>Duration: {stage.duration}ms</div>
      <div>Memory: {stage.memoryUsage}MB</div>
      <div>Quality: {(stage.quality.score * 100).toFixed(1)}%</div>
      {stage.quality.issues.length > 0 && (
        <div className="mt-2 text-red-600">
          Issues: {stage.quality.issues.join(', ')}
        </div>
      )}
    </div>
  </CardContent>
</Card>
```

### Step 2: Add Quality Analysis Methods (This Week)

Add methods to ChordDetectionPipeline to calculate quality scores:

```typescript
// In chord-detection-pipeline.ts

private calculateStageQuality(stageName: string, input: any, output: any): QualityMetrics {
  switch (stageName) {
    case 'Audio Preprocessing':
      return this.analyzeAudioQuality(input, output);
    case 'Frequency Analysis':  
      return this.analyzeFrequencyQuality(input, output);
    case 'Chromagram Generation':
      return this.analyzeChromagramQuality(input, output);
    // ... etc
  }
}

private analyzeChromagramQuality(input: FrequencyData[], output: ChromaData[]): QualityMetrics {
  // Check for common issues:
  // 1. Too sparse (mostly zeros) - noise gate too high
  // 2. Too dense (too many peaks) - noise gate too low  
  // 3. Poor pitch definition - window size issues
  
  const sparsity = this.calculateChromaSparsity(output);
  const pitchClarity = this.calculatePitchClarity(output);
  
  let score = 1.0;
  const issues: string[] = [];
  const recommendations: string[] = [];
  
  if (sparsity < 0.1) {
    score -= 0.3;
    issues.push("Chromagram too sparse");
    recommendations.push("Lower noise gate from 0.1 to 0.05");
  }
  
  if (sparsity > 0.8) {
    score -= 0.3;
    issues.push("Chromagram too noisy");
    recommendations.push("Raise noise gate from 0.1 to 0.15");
  }
  
  if (pitchClarity < 0.5) {
    score -= 0.4;
    issues.push("Poor pitch definition");
    recommendations.push("Try smaller window size (2048 instead of 4096)");
  }
  
  return { score: Math.max(0, score), issues, recommendations };
}
```

### Step 3: Add Expected Results for Test Files (This Week)

Create a test case database:
```typescript
// test-cases.ts
export const knownTestCases = {
  'c major 100bpm.mp4': {
    expectedChords: [
      { name: 'C', startTime: 0, endTime: 2.4 },
      { name: 'Dm', startTime: 2.4, endTime: 4.8 },
      { name: 'Em', startTime: 4.8, endTime: 7.2 },
      { name: 'F', startTime: 7.2, endTime: 9.6 },
      { name: 'G', startTime: 9.6, endTime: 12 },
      { name: 'Am', startTime: 12, endTime: 14.4 },
      { name: 'Bdim', startTime: 14.4, endTime: 16.8 },
      // Repeat...
    ],
    metadata: {
      key: 'C major',
      bpm: 100,
      timeSignature: '4/4',
      chordDuration: 2.4, // seconds per chord
      totalDuration: 38,   // seconds
      description: 'Simple C major scale progression'
    }
  }
};
```

## 🎯 Expected Outcomes

After implementing this accuracy-focused approach:

### Immediate Benefits (This Week)
- **Visual Quality Indicators**: See which stages are working vs failing
- **Specific Issues**: Know exactly what's wrong ("chromagram too sparse")  
- **Actionable Recommendations**: Get specific config changes to try

### Medium-Term Benefits (Next Month)
- **Systematic Improvement**: Target the worst-performing stages first
- **A/B Testing**: Compare before/after quality scores for each change
- **Rapid Iteration**: Make change → test → measure → repeat cycle

### Long-Term Benefits (2-3 Months)
- **Reliable Detection**: >80% chord detection accuracy
- **Robust Pipeline**: Works well across different audio types
- **Optimized Performance**: Fast + accurate

## 🚀 Start Today

1. **Add quality metrics** to the existing StageResult interface
2. **Implement chromagram quality analysis** (biggest impact)
3. **Update the stage visualization** to show quality scores
4. **Test with c major 100bpm.mp4** and see which stages are red/yellow
5. **Make your first targeted improvement** based on the quality analysis

This approach will give you much more actionable information than just performance metrics!

---

*Focus on measuring and improving accuracy at each stage, not just final performance.*
