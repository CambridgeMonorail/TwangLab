> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recognition benchmarks](benchmarks/README.md)

# Incremental Improvement Strategy for Chord Detection Pipeline

## 🎯 Phase 2: Baseline Testing (Start Here)

### Immediate Next Steps

1. **Run Baseline Test**
   - Navigate to the **Test** tab in the app
   - Upload your local copy of `c major 100bpm.mp4`
   - Click "Run Baseline Test"
   - Observe the stage-by-stage results

2. **Analyze Results**
   - Look for stages with high duration (>50ms per second of audio)
   - Identify stages with low success rates
   - Note memory usage spikes
   - Check which stages produce poor quality output

3. **Document Baseline**
   - Copy the markdown output from the "Markdown Output" tab
   - Paste into `docs/chord-detection-pipeline-log.md`
   - This becomes your reference point

## 🔧 Phase 3: Iterative Improvement Cycles

### Improvement Cycle Template

Each improvement follows this pattern:

#### 1. **Identify Target Stage**
Based on baseline results, pick the weakest stage:
- Slowest performance
- Highest memory usage  
- Lowest accuracy/confidence
- Most failure-prone

#### 2. **Form Hypothesis**
Example hypotheses:
- "FFT window size is too large, causing slow frequency analysis"
- "Chromagram noise gate is too strict, filtering out important harmonics"
- "Template matching is using too many templates, slowing down comparison"

#### 3. **Create Test Configuration**
Modify pipeline configuration in `ChordDetectionPipeline.ts`:
```typescript
// Example: Test different FFT window sizes
const config = {
  frameSize: 2048, // Was 4096 - test smaller window
  hopSize: 512,    // Was 1024 - test smaller hop
  // ...other settings
};
```

#### 4. **Run A/B Test**
- Run test with original settings
- Run test with modified settings
- Compare results side-by-side

#### 5. **Measure Impact**
- Performance: Did duration improve?
- Memory: Did memory usage decrease?
- Quality: Did chord detection accuracy improve?
- Trade-offs: What got worse?

#### 6. **Document Results**
- Add experiment to `docs/chord-detection-pipeline-log.md`
- Include markdown output from both tests
- Note hypothesis, changes, and conclusions

## 🎲 Specific Improvement Strategies

### Strategy 1: Performance Optimization
**Target**: Reduce processing time per audio second

**Common Issues & Solutions**:
- **FFT Stage**: Try smaller window sizes (4096→2048→1024)
- **Chromagram**: Optimize pitch class mapping algorithm
- **Template Matching**: Reduce template set size or use faster matching
- **Memory**: Add caching for repeated calculations

### Strategy 2: Accuracy Improvement  
**Target**: Increase chord detection accuracy

**Common Issues & Solutions**:
- **Audio Preprocessing**: Try different window functions (Hann vs Hamming vs Blackman)
- **Frequency Analysis**: Adjust frequency range focus
- **Chromagram**: Tune noise gate and harmonic enhancement
- **Template Matching**: Improve chord templates or matching algorithms
- **Temporal Analysis**: Optimize smoothing and stability detection

### Strategy 3: Robustness Enhancement
**Target**: Handle edge cases and improve reliability

**Common Issues & Solutions**:
- **Input Handling**: Better audio format support and error handling
- **Silence Detection**: Skip processing silent sections
- **Dynamic Range**: Handle quiet/loud audio better
- **Genre Adaptation**: Tune for different musical styles

## 🛠️ Configuration Testing Examples

### Example 1: FFT Window Size Test
```typescript
// In ChordDetectionPipeline.ts, test these configs:

// Baseline (current)
config1 = { frameSize: 4096, hopSize: 1024 }

// Faster processing
config2 = { frameSize: 2048, hopSize: 512 }  

// Even faster
config3 = { frameSize: 1024, hopSize: 256 }
```

### Example 2: Chromagram Method Test
```typescript
// Test different chromagram generation methods:

// Current CQT approach
config1 = { chromaMethod: 'cqt' }

// Simpler FFT approach  
config2 = { chromaMethod: 'fft' }

// Harmonic-enhanced approach
config3 = { chromaMethod: 'harmonic' }
```

### Example 3: Template Matching Test
```typescript
// Test different template sets:

// Current comprehensive set
config1 = { templateSet: 'comprehensive', matchingMethod: 'euclidean' }

// Simpler basic set
config2 = { templateSet: 'basic', matchingMethod: 'euclidean' }

// Different matching algorithm
config3 = { templateSet: 'comprehensive', matchingMethod: 'cosine' }
```

## 📊 Success Metrics

### Primary Goals (C Major Test File)
- **Accuracy**: >70% (current: ~14%)
- **Detection Count**: 12-16 chords (current: 1-33)
- **False Positives**: <5 (current: 0-25)
- **Processing Speed**: <100ms total for 38s file

### Stage-Specific Goals
- **Audio Preprocessing**: <5ms per second
- **Frequency Analysis**: <10ms per second  
- **Chromagram**: <5ms per second
- **Template Matching**: <15ms per second
- **Temporal Analysis**: <5ms per second
- **Post-processing**: <2ms per second

## 🔄 Iteration Schedule

### Week 1: Baseline & Quick Wins
- Day 1: Run baseline test, document results
- Day 2-3: Test 3 different FFT window sizes  
- Day 4-5: Test 3 different chromagram methods
- Weekend: Analyze results, pick best configs

### Week 2: Deep Optimization
- Day 1-2: Optimize worst-performing stage
- Day 3-4: Test template matching improvements
- Day 5: Test temporal analysis improvements
- Weekend: Integration testing

### Week 3: Validation & Documentation
- Day 1-2: Run comprehensive test suite
- Day 3-4: A/B test against previous algorithms
- Day 5: Document final improvements
- Weekend: Prepare for next iteration cycle

## 🎯 How to Start TODAY

1. **Start the development server**: `pnpm run serve`
2. **Navigate to Test tab** in the application
3. **Upload `c major 100bpm.mp4`** (now that MP4 support is fixed)
4. **Run baseline test** and observe stage performance
5. **Copy markdown output** and document in the pipeline log
6. **Identify the slowest/worst stage** for first improvement target

---

*This systematic approach will help you incrementally improve each part of the pipeline while maintaining visibility into what's working and what needs more attention.*
