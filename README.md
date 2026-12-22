# FREE AI STUDIO

A responsive browser-based 3D asset workspace with a Three.js viewer, a local project list, GLB/glTF import, and GLB export.

## Included
- Text-to-3D and Image-to-3D request interface.
- Interactive Three.js viewer with orbit, zoom, and pan.
- Import local .glb and .gltf files.
- Export the current preview scene as binary .glb.
- Project metadata stored in this browser's local storage.
- Express API adapter for an external 3D-generation provider.

## Run locally
Requires Node.js 20 or newer.

```bash
npm install
npm run server
npm run dev
```

Open the Vite URL printed in the terminal. Vite forwards /api requests to the Express API on port 8787.

## Connect a real 3D AI provider
This repository does not include a hosted 3D-generation model or free GPU compute. Real generation requires a compatible external provider and server-side credentials.

Copy .env.example to .env on the server and set:
- GENERATION_API_URL
- GENERATION_API_KEY

The endpoint adapter sends JSON containing mode, prompt, and an optional base64 image object. It expects a response containing modelUrl, model_url, or url that points to a GLB/glTF asset. If your provider has a different request/response format, server/index.js must be adapted to its official API.

Never put API keys in frontend code or commit secrets to Git.

## Deployment
Deploy the Vite frontend as a static site and the Express API as a Node service. Configure the host/reverse proxy so /api/* is forwarded to the Express service. Add the provider credentials as server environment secrets.

## Not yet included
- No configured AI model/provider or GPU generation service.
- No user accounts, cloud database, cross-device project sync, billing, or multi-user permissions.
- No automated end-to-end browser/device testing has been run.
