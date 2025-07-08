# Chord Detection Test Report

Generated: 2025-07-07T17:19:13.589Z

## Test Configuration

- **File**: c major 100bpm.mp4
- **Expected BPM**: 100
- **Total Expected Chords**: 14

## Results Summary

- **Overall Accuracy**: 14.3%
- **Timing Accuracy**: 92.5%
- **Correct Detections**: 2/14
- **Missed Detections**: 12
- **False Positives**: 25
- **Total Detected**: 33

## Timing Analysis

- **Average Timing Error**: 0.075s
- **Maximum Timing Error**: 0.100s

## Detailed Results

| Expected | Detected | Timing Error | Status |
|----------|----------|--------------|--------|
| C | C7 | 0.000s | ❌ |
| Dm | Dm | 0.100s | ✅ |
| Em | Em | 0.050s | ✅ |
| F | Fmaj7 | 0.050s | ❌ |
| G | Gmaj7 | 0.400s | ❌ |
| Am | Am7 | 0.000s | ❌ |
| Bdim | Bm | 0.100s | ❌ |
| C | Cmaj7 | 0.700s | ❌ |
| Dm | C7 | 0.050s | ❌ |
| Em | Dm | 0.150s | ❌ |
| F | Em | 0.000s | ❌ |
| G | Fmaj7 | 0.100s | ❌ |
| Am | Gmaj7 | 0.450s | ❌ |
| Bdim | Am | 0.050s | ❌ |

## Raw Detection Data

```json
[
  {
    "name": "C7",
    "time": 0
  },
  {
    "name": "C",
    "time": 1.75
  },
  {
    "name": "Dm",
    "time": 2.5
  },
  {
    "name": "Em",
    "time": 4.75
  },
  {
    "name": "Em",
    "time": 6
  },
  {
    "name": "Fmaj7",
    "time": 7.25
  },
  {
    "name": "Fmaj7",
    "time": 8
  },
  {
    "name": "Gmaj7",
    "time": 10
  },
  {
    "name": "Gmaj7",
    "time": 11.25
  },
  {
    "name": "Am7",
    "time": 12
  },
  {
    "name": "Am",
    "time": 13.25
  },
  {
    "name": "Bm",
    "time": 14.5
  },
  {
    "name": "Bm",
    "time": 15.75
  },
  {
    "name": "Cmaj7",
    "time": 17.5
  },
  {
    "name": "Am7",
    "time": 18
  },
  {
    "name": "C7",
    "time": 19.25
  },
  {
    "name": "Cmaj7",
    "time": 20.5
  },
  {
    "name": "C",
    "time": 21
  },
  {
    "name": "Dm",
    "time": 21.75
  },
  {
    "name": "Dm",
    "time": 23.5
  },
  {
    "name": "Em",
    "time": 24
  },
  {
    "name": "Em",
    "time": 25.25
  },
  {
    "name": "Fmaj7",
    "time": 26.5
  },
  {
    "name": "Fmaj7",
    "time": 27.5
  },
  {
    "name": "Gmaj7",
    "time": 29.25
  },
  {
    "name": "Gmaj7",
    "time": 30.5
  },
  {
    "name": "Am",
    "time": 31.25
  },
  {
    "name": "Am",
    "time": 32.5
  },
  {
    "name": "Am7",
    "time": 33
  },
  {
    "name": "Bm",
    "time": 33.75
  },
  {
    "name": "Bm",
    "time": 35.5
  },
  {
    "name": "C7",
    "time": 36
  },
  {
    "name": "C",
    "time": 37.5
  }
]
```

## Recommendations

⚠️ **Low accuracy detected**. Consider:

- Adjusting BPM detection parameters
- Reviewing chord template matching
- Improving musical quantization
- Checking chromagram analysis settings
