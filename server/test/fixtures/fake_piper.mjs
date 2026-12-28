/**
 * Minimal Piper CLI stand-in used by server tests.
 *
 * Supports `-m <model> -f <output.wav>` and reads synthesis text from stdin,
 * matching how `piper_tts.js` invokes a real Piper process. Set
 * FAKE_PIPER_FAIL=1 to simulate a non-zero exit for failure-path tests.
 */
import fs from 'node:fs';

const args = process.argv.slice(2);
const outputFlagIndex = args.indexOf('-f');
const outputPath = outputFlagIndex >= 0 ? args[outputFlagIndex + 1] : '';

if (!outputPath) {
  console.error('fake piper: missing -f <output.wav>');
  process.exit(2);
}

if (process.env.FAKE_PIPER_FAIL === '1') {
  console.error('fake piper: forced failure');
  process.exit(1);
}

let text = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  text += chunk;
});
process.stdin.on('end', () => {
  if (!text.trim()) {
    console.error('fake piper: empty input text');
    process.exit(3);
  }

  const sampleRate = 16000;
  const samples = 8;
  const dataBytes = samples * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write('RIFF', 0, 'ascii');
  wav.writeUInt32LE(36 + dataBytes, 4);
  wav.write('WAVE', 8, 'ascii');
  wav.write('fmt ', 12, 'ascii');
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36, 'ascii');
  wav.writeUInt32LE(dataBytes, 40);
  for (let index = 0; index < samples; index += 1) {
    const sample = Math.round(
      Math.sin((index / samples) * Math.PI * 2) * 1200,
    );
    wav.writeInt16LE(sample, 44 + index * 2);
  }

  fs.writeFileSync(outputPath, wav);

  const logPath = process.env.FAKE_PIPER_LOG;
  if (logPath) {
    fs.appendFileSync(
      logPath,
      `${JSON.stringify({ args, text })}\n`,
      'utf8',
    );
  }
});
