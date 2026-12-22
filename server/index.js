import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    cb(allowed.includes(file.mimetype) ? null : new Error("Use a PNG, JPG, or WEBP image."), allowed.includes(file.mimetype));
  }
});

app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: "2mb" }));

const API = "https://openapi.tripo3d.com/v3";
const apiKey = () => process.env.TRIPO_API_KEY || "";
const configured = () => Boolean(apiKey());

async function tripo(pathname, options = {}) {
  const response = await fetch(API + pathname, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...options.headers
    },
    signal: AbortSignal.timeout(45000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || (data.code && data.code !== 0)) {
    const error = new Error(data.message || data.error || data.data?.message || `Tripo API error (${response.status})`);
    error.status = response.status >= 400 && response.status < 500 ? response.status : 502;
    throw error;
  }
  return data.data || data;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    generationConfigured: configured(),
    provider: configured() ? "Tripo" : "not-configured",
    features: { textTo3D: configured(), imageTo3D: configured(), importExport: true }
  });
});

app.post("/api/generate", upload.single("image"), async (req, res) => {
  if (!configured()) {
    return res.status(503).json({
      error: "Generation is not connected yet. The site owner must add TRIPO_API_KEY to the server environment."
    });
  }

  const mode = req.body.mode === "image" ? "image" : "text";
  const prompt = String(req.body.prompt || "").trim().slice(0, 1024);
  if (mode === "text" && !prompt) return res.status(400).json({ error: "Enter a model description." });
  if (mode === "image" && !req.file) return res.status(400).json({ error: "Choose a reference image first." });

  try {
    let input;
    if (mode === "image") {
      const form = new FormData();
      form.append("file", new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || "reference-image");
      const uploaded = await tripo("/files", { method: "POST", body: form });
      input = uploaded.file_token;
      if (!input) throw new Error("Tripo did not return an image file token.");
    }

    const model = process.env.TRIPO_MODEL || "v3.5-20261108";
    const payload = {
      model,
      texture: true,
      pbr: true,
      texture_quality: "standard",
      auto_size: true,
      face_limit: Number(process.env.TRIPO_FACE_LIMIT || 50000)
    };
    if (mode === "text") payload.prompt = prompt;
    else payload.input = input;

    const task = await tripo(`/generation/${mode === "text" ? "text-to-model" : "image-to-model"}`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    const taskId = task.task_id;
    if (!taskId) throw new Error("Tripo did not return a task ID.");

    const deadline = Date.now() + 8 * 60 * 1000;
    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 2500));
      const status = await tripo(`/tasks/${encodeURIComponent(taskId)}`);
      const state = String(status.status || "").toLowerCase();
      if (state === "success") {
        const modelUrl = status.output?.model_url || status.output?.model_urls?.glb;
        if (!modelUrl) throw new Error("Generation completed but Tripo returned no GLB model URL.");
        return res.json({
          ok: true,
          provider: "Tripo",
          taskId,
          modelUrl,
          previewUrl: status.output?.rendered_image_url || null,
          progress: 100
        });
      }
      if (["failed", "cancelled", "canceled"].includes(state)) {
        throw new Error(status.message || status.error || "The 3D generation task failed.");
      }
    }
    return res.status(504).json({ error: "Generation is taking longer than expected. Check the Tripo task dashboard before starting another request.", taskId });
  } catch (error) {
    console.error("Generation error:", error);
    return res.status(error.status || 502).json({ error: error.message || "The generation provider could not complete the request." });
  }
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, "../dist");
app.use(express.static(distPath));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(distPath, "index.html"), error => error && next(error));
});

app.use((error, _req, res, _next) => {
  res.status(error.status || 400).json({ error: error.message || "Request failed." });
});

const port = Number(process.env.PORT || 8787);
app.listen(port, () => console.log(`FREE AI STUDIO listening on :${port}`));