import express from "express";

const router = express.Router();

// GET /api/pincode/:code → server-side proxy for India Post pincode lookup (avoids browser CORS)
router.get("/:code", async (req, res) => {
  const code = String(req.params.code || "").trim();
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ message: "Pincode must be 6 digits" });
  }

  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${code}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      return res.status(502).json({ message: "Pincode service unavailable" });
    }
    const data = await response.json();
    res.json(data);
  } catch {
    res.status(504).json({ message: "Pincode lookup timed out" });
  }
});

export default router;
