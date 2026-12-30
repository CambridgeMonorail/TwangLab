import { accessSync, constants } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

// Prefer explicitly configured tools, then system installs, then a private
// TwangLab installation. Leave the search path for unrelated tools alone.
function locate(name) {
  const configured = process.env[name.toUpperCase()];
  if (configured) return configured;
  const dirs = (process.env.PATH || '').split(delimiter).filter(Boolean);
  dirs.push(join(homedir(), '.local', 'share', 'twanglab', 'video-tools', 'bin'));
  for (const dir of dirs) {
    const file = join(dir, process.platform === 'win32' ? name + '.exe' : name);
    try {
      accessSync(file, constants.X_OK);
      return file;
    } catch {
      // Continue the search.
    }
  }
  return name;
}

export const ffmpeg = locate('ffmpeg');
export const ffprobe = locate('ffprobe');
