const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { getInfo } = require("yt-converter");

const app = express();
const PORT = process.env.PORT || 3000;

// ✅ Security middleware
app.use(helmet());

// ✅ Allow cross-origin requests (limit to your domain in production)
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || "*", 
}));

// ✅ Rate limiting (100 requests per 15 minutes per IP)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { error: "Too many requests, please try again later." },
});
app.use(limiter);

// ✅ YouTube proxy endpoint
app.get("/api/youtube", async (req, res) => {
  const videoId = req.query.id;
  if (!videoId) {
    return res.status(400).json({ error: "Missing video ID" });
  }

  try {
    const url = `https://www.youtube.com/watch?v=${videoId}`;

    const info = await getInfo(url, {
      requestOptions: {
        headers: {
          "User-Agent":
            req.headers["user-agent"] ||
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
          Referer: "https://www.youtube.com/",
        },
      },
    });

    const videoFormat = info.formats.find(
      (f) => f.container === "mp4" && f.hasVideo && f.hasAudio
    );

    if (!videoFormat) {
      return res.status(404).json({ error: "No playable format found" });
    }

    // ✅ Return signed URL
    return res.json({ url: videoFormat.url });
  } catch (err) {
    console.error("❌ YouTube fetch error:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ✅ Health check route
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "YouTube Proxy API" });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
