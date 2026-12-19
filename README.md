# AmmaDishti · అమ్మ దిష్టి

A Telugu-first photo ritual for entertainment. A React and TypeScript client renders the animated scene, voice tracks and keepsakes locally. There is no application server, database or account requirement.

## Development

Use Node 24 LTS and npm. Install with `npm ci` and start with `npm run dev`. Open the local development server on the same device or use HTTPS for microphone, camera and Web Share support. Smartphones also support the native camera file picker.

- `npm run lint`, `npm test` and `npm run build` check lint, Node unit tests, TypeScript and static production output.
- After building, `npm run e2e` starts Vite preview on port 4173 and exercises the production bundle. Tests use Chromium at `/usr/bin/chromium`, a `CHROMIUM_PATH` override, or Playwright's own Chromium. The browser uses simulated camera and microphone inputs. The full playback and export check takes about two minutes.
- `npm run preview` serves a local production build for inspection.

## Media and privacy

Vercel production builds load Vercel Web Analytics for page views. Enable Web Analytics in the Vercel project before deploying. No custom events or user media are sent to analytics. Local, preview and Raspberry Pi builds omit the analytics script.

- Photos are limited to 20 MB, 50 megapixels and 16,000 pixels on either axis. They are sampled to at most 2560 pixels before editing. Replacing or removing a photo releases the reference to the previous photo.
- Custom voice clips require consent. Clips are normalized, trimmed, and keyed by dialogue ID so changing the personality won't play a mismatched recording. Media is retained in tab memory only. Closing or reloading clears it. A downloaded or shared file can contain the visitor's photo and selected voice recordings.
- Playback and video export use the same bundled female Telugu narration, rendered offline with [AI4Bharat Indic-TTS](https://github.com/AI4Bharat/Indic-TTS/releases/tag/v1-checkpoints-release) (Telugu FastPitch and HiFi-GAN, speaker 0). The voice is synthetic. Custom clips take priority. If a clip is unavailable, the browser may send fixed Telugu text to a Telugu speech provider. No voice cloning. Without playable audio the subtitles remain available.
- Video export renders the complete ritual again in real time. Browser speech cannot be routed to MediaRecorder, so exports use the bundled Telugu track and any applicable custom lines. Keep the tab in front. Video format depends on browser support. The PNG certificate can be saved independently.
- The art is original to this project. See `public/NOTICES.txt` for third-party font and runtime licenses.

## Hosting

The production directory is `dist/`. No environment variables are required. For Vercel use the repository root, Vite, and the checked-in `vercel.json`. Attach `ammadishti.cv` to the production project and use the DNS records assigned by Vercel. Check HTTPS and browser permission prompts on the live origin.

For a Raspberry Pi 4, build on the development machine and serve the contents of `dist/` with a static HTTPS server. For example, with DNS pointing to the Pi and ports 80 and 443 available, a Caddy configuration can be:

```caddy
ammadishti.cv {
  root * /srv/ammadishti
  encode zstd gzip
  try_files {path} /index.html
  file_server
}
```

Use only one production destination for the apex domain at a time.
