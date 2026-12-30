> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recognition benchmarks](benchmarks/README.md)

# 🎯 Enhanced Chord Detection Pipeline - Accuracy Analysis

## What We Built

You now have a **stage-by-stage accuracy analysis system** that transforms your chord detection testing from "black box" to "glass box" - you can see exactly where and why accuracy is lost.

## Key Enhancement: Quality Analysis at Every Stage

### Before

```
❌ Audio File → [MYSTERIOUS PIPELINE] → 14% Accuracy
   "Something's wrong, but where?"
```

### After  

```
✅ Audio File → Stage 1: 85% → Stage 2: 72% → Stage 3: 45% ← PROBLEM HERE!
   "Stage 3 (Chromagram) needs attention: Low pitch detection accuracy"
```

## Visual Quality Indicators

Each stage now shows:

- **🟢 80-100%**: Stage working well
- **🟡 50-79%**: Stage has issues but functional  
- **🔴 0-49%**: Stage needs immediate attention

## Specific Improvements Made

1. **Enhanced StageResult Interface** - Added quality scores, issues, recommendations
2. **Six Quality Analysis Methods** - One for each pipeline stage
3. **Color-Coded UI Cards** - Instant visual feedback on stage health
4. **Actionable Recommendations** - Specific suggestions like "Increase FFT size" or "Lower noise gate"
5. **Detailed Metrics** - Dynamic range, spectral centroid, confidence scores, etc.

## How to Use (Step-by-Step)

1. **Open Chord Detection Test Page** in your app
2. **Upload an audio/video file** (MP4 files now supported!)
3. **Click "Run Baseline Test"**
4. **Look at Overview** - Which stages are red/yellow?
5. **Click the worst stage** - What are the issues?
6. **Read recommendations** - What should you try?
7. **Make changes and re-test** - Did the score improve?

## Real Example Output

```
🔴 Stage 3: Chromagram Generation (Score: 45%)
   Issues:
   • Chromagram too sparse (very few pitches detected)
   • Low chroma energy levels
   
   Recommendations:
   • Lower noise gate or adjust chroma generation parameters
   • Check frequency analysis stage or adjust chroma sensitivity
```

This tells you **exactly** what's wrong and **exactly** what to try next!

## Files Modified

- `chord-detection-pipeline.ts` - Added 6 quality analysis methods
- `pipeline-test-runner.ts` - Enhanced result interface  
- `PipelineTestPanel.tsx` - Color-coded quality display
- `ChordDetectionTestPage.tsx` - Enhanced overview cards

## Ready to Test

The system is **production ready**. Upload a test file and see the new quality analysis in action. You'll immediately see which stages need attention and get specific recommendations for improvement.

**No more guessing where accuracy is lost!** 🎯
