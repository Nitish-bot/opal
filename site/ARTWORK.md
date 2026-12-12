# Routes and Footer artwork

Open `/artwork/` on the PR preview or run `npm run dev` in `site/` and open that path. The review page has no navigation entry, is left out of the sitemap and asks search engines not to index it. It uses the normal site shell, so the current Footer, with its flat Ink "Opal", appears below the glass wordmark. Judge the wordmark's framing on its own: it replaces that Footer in #153.

## Browser checks

Start above Routes with the network panel open. The visible still should load immediately. The browser chooses a lazy wordmark by viewport width and pixel density and can fetch it before it enters view. Only the MP4 waits, until at least half of the mark is in view.

Scroll to Routes. Playback starts once half the mark shows and pauses when less than half does. Scroll away mid-play or hide the tab to pause, then return to resume. The browser may continue buffering while paused. Let the sequence finish and scroll away and back again. The final frame should hold. Reload for a fresh run. Block the MP4 request and reload to check the still. With reduced motion enabled before entry, expect no video request at all.

## Using the Routes mark

`RoutesMark.astro` drives the first `video[data-routes]` on the page, so use it once per page: a second copy would stay on its still. The still is the final frame, so when playback starts the joined mark gives way to the sequence's opening, which begins with the drops already moving.

## Rendering

Work outside the checkout. Open the supplied scenes with Python auto-execution disabled. Use the scene cameras, Cycles on CPU and denoising. Render PNG intermediates. Border coordinates below are fractions measured from the bottom left.

### Routes

In Blender 5.0.1 open `mballs 5.01.blend`. Render every second frame from 162 through 312 at 75%, four samples, with crop to border enabled for x and y from 0.2 to 0.8. Cut directly from 232 to 240 where the materials switch. Evaluating the intermediate metaballs stalled Blender. This excerpt starts with the assembled drops already moving and carries the separation through to the joined mark on page 3 of the study. The original opening is empty.

Use the same FFmpeg filters on the sequence and the separately selected still at frame 312. The lift makes the light grey background disappear on paper and the extra saturation brings the coloured edges closer to page 3.

```sh
grade="format=rgb24,lutrgb=r='255+1.5*(val-242)':g='255+1.5*(val-242)':b='255+1.5*(val-242)',huesaturation=saturation=0.55"
ffmpeg -i mb312.png -vf "$grade" -quality 92 routes.webp
for i in $(seq 162 2 232) $(seq 240 2 312); do cat mb$i.png; done |
  ffmpeg -framerate 24 -f image2pipe -i - -vf "$grade,format=yuv420p" \
    -c:v libx264 -crf 16 -preset slow -movflags +faststart routes.mp4
```

### Footer

Open `opal logo1.blend`. Relink the environment texture to the 4K EXR of [Studio Small 09](https://polyhaven.com/a/studio_small_09) and reload the linked `geometry_nodes_essentials.blend` from Blender’s `5.0/datafiles/assets/nodes/`. Render frame 4 at 300% with 32 samples and transparency. Crop to border x 0.46–0.88 and y 0.27–0.65 to isolate the lettering from the full logo.

Trim to 2200 × 1080 from (100, 58) in the cropped PNG. Encode WebP at quality 93. For the smaller version, scale the trim to 960 × 472 with Lanczos before encoding at quality 90. Keep the alpha channel. The study on page 9 is paler and pinker than the supplied blue-to-peach material. The review page keeps that material, lowers opacity to 42% and crops the sides at 108% width on white. The underlying asset retains the entire wordmark without the symbol or any page text.

## Delivery

| File under `public/artwork/` | Pixels | Bytes |
| --- | --- | ---: |
| routes.webp | 864 × 486 | 14,472 |
| opal-small.webp | 960 × 472 | 54,972 |
| opal.webp | 2200 × 1080 | 104,444 |
| routes.mp4 | 864 × 486 | 314,016 |

Sizes are file payloads before HTTP headers. In Chromium at 1×, the 390 × 844 review loaded the smaller wordmark and the 1440 × 900 review loaded the larger one. Both cropped the outer strokes without horizontal scrolling. Higher density phones can select the larger image. Blocking playback gave the same visible frame as reduced motion. The 73-frame silent video paused offscreen, resumed and remained ended at 3.04 seconds on re-entry.
