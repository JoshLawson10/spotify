import { Router } from "express";
import { db } from "../config/database.js";
const router = Router();

router.get("/search", async (req, res) => {
  try {
    const { q, type, limit = 10 } = req.query;

    if (!q) {
      return res.status(400).json({ error: "Search query is required" });
    }

    const searchTerm = `%${q}%`;
    const results = {};

    if (!type || type === "artists") {
      results.artists = await db.all(
        "SELECT * FROM artists WHERE artist_name LIKE ? LIMIT ?",
        [searchTerm, parseInt(limit)]
      );
    }

    if (!type || type === "albums") {
      results.albums = await db.all(
        `SELECT a.*, ar.artist_name 
         FROM albums a
         JOIN artists ar ON a.artist_id = ar.artist_id
         WHERE a.album_title LIKE ? 
         LIMIT ?`,
        [searchTerm, parseInt(limit)]
      );
    }

    if (!type || type === "tracks") {
      results.tracks = await db.all(
        `SELECT t.*, a.album_title, a.cover_image_url, ar.artist_name, ar.artist_id
         FROM tracks t
         JOIN albums a ON t.album_id = a.album_id
         JOIN artists ar ON a.artist_id = ar.artist_id
         WHERE t.track_title LIKE ?
         LIMIT ?`,
        [searchTerm, parseInt(limit)]
      );
    }

    if (!type || type === "playlists") {
      results.playlists = await db.all(
        `SELECT p.*, u.username, u.display_name 
         FROM playlists p
         JOIN users u ON p.user_id = u.user_id
         WHERE p.is_public = 1 AND p.playlist_name LIKE ?
         LIMIT ?`,
        [searchTerm, parseInt(limit)]
      );
    }

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: "Search failed" });
  }
});

export default router;
