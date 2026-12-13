# Security

Report an issue privately to [New_Over](https://t.me/New_Over). A public contact record is in [security.txt](public/.well-known/security.txt).

## Deployment boundary

The site is static. It has no login, database, analytics or server-side forms. The only persisted preference is the local motion switch (`over.scene`). Copying a Telegram handle uses the browser clipboard after a button press. Markdown documentation, development tools and the original artwork archive stay outside `dist`.

- Production HTML contains a restrictive CSP. Scripts, styles, fonts, connections and images are limited to the site origin. The JSON-LD block contains data only.
- Vite development removes the meta CSP for React Refresh and style injection. Use the built preview to test the production document. Vite uses its default [host checks](https://vite.dev/config/server-options#server-allowedhosts).
- The optional [header file](public/_headers) is for hosts that process it. GitHub Pages does not apply that file as HTTP response headers. The [frame-ancestors directive](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) belongs in the response header. The React entry point declines to mount inside a frame. Full anti-framing protection, including for the no-script page, requires a host or proxy that sets the headers.
- All client-side links use predefined Telegram destinations. The project archive labels the former CISLOG destination as a VPN service. Check ownership before updating or promoting a Telegram link.
- The workflow installs the lockfile with package scripts disabled. The build has read access, and deployment permissions belong to the deploy job.

## Checks before release

Run `npm audit` and `npm test`. Review the generated files and confirm response headers at the final host after deploying. Keep bot tokens, private keys and other secrets out of the repository and the Vite client bundle.
