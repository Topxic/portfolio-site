// Reads public/demos/<app>/build-info.json, written by the showcases web build and copied by
// sync-demos. Bundles synced before build info existed have none; callers then show nothing.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface BuildInfo {
  app: string;
  showcasesCommit: string;
  engineCommit: string;
  /** Graphics APIs the demo can run on. Bundles that do not say need WebGPU. */
  backends?: ('webgpu' | 'webgl2')[];
  emscripten?: string;
  builtAt?: string;
}

export function readBuildInfo(app: string): BuildInfo | undefined {
  const path = join(process.cwd(), 'public', 'demos', app, 'build-info.json');
  if (!existsSync(path)) return undefined;
  const info = JSON.parse(readFileSync(path, 'utf8')) as Partial<BuildInfo>;
  return info.showcasesCommit && info.engineCommit ? (info as BuildInfo) : undefined;
}
