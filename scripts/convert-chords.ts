import * as fs from 'fs';

// Interface matching the application's expected format
interface Chord {
  name: string; // The name of the chord (e.g., "C", "Am", "G7")
  time: number; // Time in seconds when the chord should be displayed
}

/**
 * Converts chord notation from format "B:min" to "Bm", "D:maj" to "D", etc.
 */
function convertChordNotation(chordNotation: string): string {
  const [root, quality] = chordNotation.split(':');
  
  switch (quality) {
    case 'maj':
      return root; // Major chords are just the root note
    case 'min':
      return root + 'm'; // Minor chords get 'm' suffix
    case 'dim':
      return root + 'dim'; // Diminished chords
    case 'aug':
      return root + 'aug'; // Augmented chords
    case '7':
      return root + '7'; // Seventh chords
    case 'maj7':
      return root + 'maj7'; // Major seventh chords
    case 'min7':
      return root + 'm7'; // Minor seventh chords
    default:
      return chordNotation; // Return as-is if unknown quality
  }
}

/**
 * Converts the CSV chord data to the required JSON format
 */
function convertChordCsvToJson(inputPath: string, outputPath: string): void {
  try {
    // Read the CSV file
    const csvContent = fs.readFileSync(inputPath, 'utf-8');
    const lines = csvContent.trim().split('\n');
    
    // Convert each line to Chord format
    const chords: Chord[] = lines.map(line => {
      const [chordNotation, timeStr] = line.split(',');
      
      return {
        name: convertChordNotation(chordNotation.trim()),
        time: parseFloat(timeStr.trim())
      };
    });
    
    // Write the JSON file
    const jsonContent = JSON.stringify(chords, null, 2);
    fs.writeFileSync(outputPath, jsonContent, { encoding: 'utf-8', flag: 'wx' });
    
    console.log(`✅ Successfully converted ${chords.length} chords`);
    console.log(`📁 Input: ${inputPath}`);
    console.log(`📁 Output: ${outputPath}`);
    console.log(`\n📊 Sample chords:`);
    chords.slice(0, 5).forEach((chord, index) => {
      console.log(`  ${index + 1}. ${chord.name} at ${chord.time.toFixed(2)}s`);
    });
    
  } catch (error) {
    console.error('❌ Error converting file:', error);
    process.exitCode = 1;
  }
}

const [inputFile, outputFile] = process.argv.slice(2);
if (!inputFile || !outputFile) {
  console.error('Usage: node scripts/convert-chords.ts <input.csv> <output.json>');
  process.exitCode = 1;
} else {
  convertChordCsvToJson(inputFile, outputFile);
}
