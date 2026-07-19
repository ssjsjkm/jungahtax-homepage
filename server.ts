import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DEFAULT_WEBSITE_DATA } from "./src/data/defaultData";
import { WebsiteData } from "./src/types";

// Setup storage path
const DB_PATH = path.join(process.cwd(), "data_store.json");

// Helper to load database
function loadDb(): { website: WebsiteData } {
  try {
    if (fs.existsSync(DB_PATH)) {
      const content = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(content);
      if (parsed.website) {
        return { website: parsed.website };
      } else {
        return { website: parsed };
      }
    }
  } catch (err) {
    console.error("Failed to load database, falling back to defaults.", err);
  }

  // Default structure
  const defaultDb = {
    website: DEFAULT_WEBSITE_DATA
  };

  saveDb(defaultDb.website);
  return defaultDb;
}

// Helper to save database
function saveDb(website: WebsiteData) {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify({ website }, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to save database", err);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Admin PIN (Default to '0920' as an elegant tax date theme, or custom)
  const ADMIN_PIN = process.env.ADMIN_PIN || "0920";

  // --- API Endpoints ---

  // Get full website editable data (Public)
  app.get("/api/data", (req, res) => {
    const db = loadDb();
    res.json(db.website);
  });

  // Save website editable data (Admin)
  app.post("/api/data", (req, res) => {
    const { data, pin } = req.body;
    
    if (!pin || pin !== ADMIN_PIN) {
      return res.status(403).json({ error: "올바르지 않은 관리자 비밀번호(PIN)입니다." });
    }

    if (!data) {
      return res.status(400).json({ error: "저장할 데이터가 누락되었습니다." });
    }

    const db = loadDb();
    db.website = data;
    saveDb(db.website);

    res.json({ success: true, message: "성공적으로 저장되었습니다." });
  });

  // --- Serve Frontend via Vite (Dev) or Express static (Prod) ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server", err);
});
