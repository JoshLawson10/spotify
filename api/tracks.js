import { Router } from "express";
import { db } from "../config/database.js";
const router = Router();

router.get("/", async (req, res) => {
  try {
    const { limit = 50, offset = 0, search } = req.query;

    let query = `
      SELECT t.*, a.album_title, a.cover_image_url, ar.artist_name, ar.artist_id
      FROM tracks t
      JOIN albums a ON t.album_id = a.album_id
      JOIN artists ar ON a.artist_id = ar.artist_id
    `;
    let params = [];

    if (search) {
      query += " WHERE t.track_title LIKE ?";
      params.push(`%${search}%`);
    }

    query += " ORDER BY t.created_at DESC LIMIT ? OFFSET ?";
    params.push(parseInt(limit), parseInt(offset));

    const tracks = await db.all(query, params);
    res.json(tracks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:trackId", async (req, res) => {
  try {
    const { trackId } = req.params;
    const track = await db.get(
      `SELECT t.*, a.album_title, a.cover_image_url, ar.artist_name, ar.artist_id
       FROM tracks t
       JOIN albums a ON t.album_id = a.album_id
       JOIN artists ar ON a.artist_id = ar.artist_id
       WHERE t.track_id = ?`,
      [trackId]
    );

    if (!track) {
      return res.status(404).json({ error: "Track not found" });
    }

    res.json(track);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:trackId/play", async (req, res) => {
  try {
    const { trackId } = req.params;

    // TODO: Update frontent to play the song
    // ???: Maybe track who played it and when
    const result = await db.run(
      "UPDATE tracks SET play_count = play_count + 1 WHERE track_id = ?",
      [trackId]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: "Track not found" });
    }

    res.json({ message: "Play count updated" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// *** Not sure how useful this is but here it is ***
router.get("/popular", async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const tracks = await db.all(
      `SELECT t.*, a.album_title, a.cover_image_url, ar.artist_name, ar.artist_id
       FROM tracks t
       JOIN albums a ON t.album_id = a.album_id
       JOIN artists ar ON a.artist_id = ar.artist_id
       ORDER BY t.play_count DESC
       LIMIT ?`,
      [parseInt(limit)]
    );

    res.json(tracks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
