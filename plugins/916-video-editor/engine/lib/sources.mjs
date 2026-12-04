import fs from 'node:fs';
import path from 'node:path';
import { run, ffmpeg } from './run.mjs';
import { hashFile } from './files.mjs';
import { part } from './cache.mjs';
import { fail } from './errors.mjs';

export async function probe(file) {
  if (!fs.existsSync(file)) fail('FILE_MISSING', `This video does not exist: ${file}`);
  const { out, code } = await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { allowFail: true });
  const data = code === 0 ? JSON.parse(out) : {};
  const video = data.streams?.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (!video) fail('NOT_A_VIDEO', `This file is not a video: ${file}`);
  const turned = Math.abs(video.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? 0) % 180 === 90;
  const duration = Number(video.duration ?? data.format.duration);
  if (!(duration > 0.1)) fail('NOT_A_VIDEO', `This video has no length: ${file}`);
  return { width: turned ? video.height : video.width, height: turned ? video.width : video.height, duration,
    hasAudio: data.streams.some((s) => s.codec_type === 'audio'), hdr: ['arib-std-b67', 'smpte2084'].includes(video.color_transfer) };
}

export async function describe(file, id) {
  const p = await probe(file);
  return { id, path: path.resolve(file), hash: await hashFile(file), crop: 0.5, ...p };
}

// Copies a source as 30 fps, 1080x1920, normal color, with sound. crop: 0 left, 0.5 center, 1 right.
export function prepare(project, source) {
  return part(project, 'prepared', { hash: source.hash, crop: source.crop, v: 1 }, '.mov', async (target) => {
    if (await hashFile(source.path) !== source.hash) fail('SOURCE_CHANGED', `This video changed after the project started: ${source.path}`);
    const hdr = source.hdr ? 'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,' : '';
    const video = `[0:v:0]${hdr}fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)*${source.crop}:(ih-1920)/2,setsar=1,format=yuv420p[v]`;
    const input = source.hasAudio ? [] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
    await ffmpeg(['-v', 'error', '-i', source.path, ...input, '-filter_complex', `${video};[${source.hasAudio ? '0:a:0' : '1:a'}]aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo,apad[a]`,
      '-map', '[v]', '-map', '[a]', '-t', String(source.duration), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-c:a', 'pcm_s16le', target]);
  });
}
