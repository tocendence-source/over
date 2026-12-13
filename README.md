# Over

Personal portfolio of [New_Over](https://t.me/New_Over). React, TypeScript and Vite produce a single static site for [over.is-a.dev](https://over.is-a.dev/). The language of the public site is English.

## Local development

Use Node.js 22.12+ and npm. No environment file or external service is needed.

```sh
npm ci --ignore-scripts
npm run dev
```

## Checks and preview

```sh
npm audit
npm run verify
npm run build
npm run preview
```

For the browser suite, install the Chromium headless shell once. The tests use a local production preview and do not follow Telegram links.

```sh
npx playwright install chromium --only-shell
npm test
```

## Editing the site

- Project copy, order and URLs live in [systems.ts](src/data/systems.ts). Keep the four public hash paths stable. Add a square WebP file named after each project ID to `public/images`.
- Edit [contacts.ts](src/data/contacts.ts) and the no-script links in [index.html](index.html) together. Review new links in [verify.mjs](scripts/verify.mjs).
- Edit research steps and confidence ratings in [methodology.ts](src/data/methodology.ts). The example about matching usernames is illustrative.
- [DESIGN.md](DESIGN.md) describes the visual system and artwork. The original channel images are in [design/originals](design/originals) outside the deployable site.
- [SECURITY.md](SECURITY.md) describes the deployment constraints. The workflow publishes `dist/` on pushes to `main`. The remote default branch may differ.
- [Review notes](design/review.md) record the changes and verification scope.

## Interactive cover

The [Blender rig](design/scene/reach.blend) holds the two key poses on frames 1 and 50. Unhide the armature to edit the bones. The [scene source](src/scene/eclipse.ts) adds the camera, sphere, lighting, orbit, gestures and scroll choreography in the browser. See [asset sources and rebuild instructions](design/scene/README.md).

Hold the artwork or press Space or Enter to reach the light. Drag horizontally or use the left and right arrow keys with the artwork focused to turn the eclipse. Vertical touch scrolling stays native. The Motion switch, system reduced-motion preference and WebGL fallback all preserve the direct project links.

## Project illustrations

[ProjectArt](src/components/ProjectArt.tsx) uses the same controls in the project list and on detail pages. Tap, click, or press Enter or Space. Drag the chain horizontally or use the arrow keys to turn it. The project title and Details link open the project page independently of the illustration.

The [gallery](src/scene/works/gallery.ts) loads near the viewport and stops drawing when idle or offscreen. The print and eye use shaders over the square originals. The mask uses the original as a texture on separate pieces. The two links use procedural geometry and the eclipse's stone texture. When motion is off or WebGL is unavailable, the original WebPs serve as stills.
