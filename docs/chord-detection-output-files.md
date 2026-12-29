> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recognition benchmarks](benchmarks/README.md)

# Chord Detection Comparison Output Files

## Overview

The chord detection comparison system now automatically generates detailed output files when running algorithm comparisons. These files provide comprehensive analysis data that you can review, share, and use for further development.

## File Format

The output files are saved as JSON documents with a timestamp and are automatically downloaded to your local machine when a comparison test is run.

### Filename Pattern

```text
chord-detection-comparison_{audio-filename}_{timestamp}.json
```

Example: `chord-detection-comparison_c_major_100bpm-mp4_2025-07-07T10-30-45-123Z.json`

## File Structure

### Metadata Section

```json
{
  "metadata": {
    "audioFile": "c major 100bpm.mp4",
    "timestamp": "2025-07-07T10:30:45.123Z",
    "testType": "chord-detection-algorithm-comparison"
  }
}
```

### Summary Section

High-level comparison metrics:

```json
{
  "summary": {
    "originalAccuracy": 75.5,
    "improvedAccuracy": 82.3,
    "accuracyImprovement": 6.8,
    "originalFalsePositives": 12,
    "improvedFalsePositives": 8,
    "falsePositiveReduction": 4,
    "recommendation": "Moderate recommendation to adopt improved algorithm"
  }
}
```

### Detailed Results Section

Complete test data for both algorithms:

```json
{
  "detailedResults": {
    "original": {
      "algorithm": "original",
      "accuracy": {
        "accuracyPercentage": 75.5,
        "correctDetections": 15,
        "missedDetections": 5,
        "falsePositives": 12,
        "totalDetected": 27
      },
      "timing": {
        "averageTimingError": 0.12,
        "maxTimingError": 0.45,
        "timingAccuracyPercentage": 68.2
      },
      "detectedChords": [
        { "name": "C", "time": 1.2 },
        { "name": "Am", "time": 3.1 }
      ],
      "expectedChords": [
        { "name": "C", "startTime": 1.0, "endTime": 3.0 },
        { "name": "Am", "startTime": 3.0, "endTime": 5.0 }
      ]
    },
    "improved": {
      // Similar structure for improved algorithm
    }
  }
}
```

### Comparison Section

Direct algorithm comparison metrics:

```json
{
  "comparison": {
    "accuracyImprovement": 6.8,
    "detectionCountChange": -3,
    "falsePositiveReduction": 4,
    "timingAccuracyChange": 5.2,
    "summary": {
      "overallImprovement": "Improved",
      "keyChanges": [
        "Minor accuracy improvement",
        "Minor false positive reduction",
        "Detection count stable"
      ],
      "recommendation": "Moderate recommendation to adopt improved algorithm"
    }
  }
}
```

### Analysis Section

Automated insights and recommendations:

```json
{
  "analysis": {
    "keyFindings": [
      "Minor accuracy improvement: 6.8% increase",
      "Minor false positive reduction: 4 fewer false positives",
      "Improved timing accuracy: 5.2% better",
      "Original algorithm detected 27 chords with 15 correct",
      "Improved algorithm detected 24 chords with 18 correct"
    ],
    "recommendations": [
      "Moderate recommendation to adopt improved algorithm",
      "Test with additional audio files to validate improvements",
      "Consider A/B testing with real users to validate perceptual improvements"
    ]
  }
}
```

## Using the Output Files

### Review and Analysis

1. **Open the downloaded JSON file** in any text editor or JSON viewer
2. **Check the summary section** for quick overview of improvements
3. **Review key findings** for specific insights
4. **Examine detailed results** for deep analysis

### Sharing Results

- Send the JSON file to team members for review
- Include in bug reports or improvement requests
- Archive for future reference and comparison

### Development Workflow

1. Run comparison test in the Test tab
2. Download automatically generated file
3. Review detailed analysis in the JSON
4. Use findings to guide algorithm improvements
5. Re-test and compare new results

## UI Integration

The Test Panel now shows:

- **Status updates** when files are being generated
- **File path confirmation** when download completes
- **Visual indicator** in the comparison results showing the output file was created

### Status Messages

- `"Algorithm comparison completed successfully! Results saved to: filename.json"`
- Visual green indicator showing the output file path and description

## Benefits

### Comprehensive Documentation

- Complete test data preserved for analysis
- Standardized format for consistent reporting
- Automated insights and recommendations

### Improved Development Process

- Detailed comparison data for informed decisions
- Historical record of algorithm improvements
- Shareable results for team collaboration

### Quality Assurance

- Repeatable testing with documented results
- Evidence-based algorithm evaluation
- Clear recommendations for adoption decisions

## Next Steps

After reviewing the output files:

1. **Analyze the key findings** to understand improvement areas
2. **Follow the recommendations** for next development steps
3. **Use the detailed data** to fine-tune algorithm parameters
4. **Share results** with the team for collaborative improvement
5. **Archive successful comparisons** for future reference

The output files provide a robust foundation for systematic, data-driven improvement of the chord detection algorithms.
