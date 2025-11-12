import { Router } from "express";
import { db } from "../config/database.js";
const router = Router();

router.get("/", async (req, res) => {
  try {
    const { limit = 50, offset = 0, search } = req.query;
    let query = "SELECT * FROM artists";
    let params = [];

    if (search) {
      query += " WHERE artist_name LIKE ?";
      params.push(`%${search}%`);
    }

    query += " ORDER BY artist_name LIMIT ? OFFSET ?";
    params.push(parseInt(limit), parseInt(offset));

    const artists = await db.all(query, params);
    res.json(artists);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:artistId", async (req, res) => {
  try {
    const { artistId } = req.params;
    const artist = await db.get("SELECT * FROM artists WHERE artist_id = ?", [
      artistId,
    ]);

    if (!artist) {
      return res.status(404).json({ error: "Artist not found" });
    }
    res.json(artist);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:artistId/albums", async (req, res) => {
  try {
    const { artistId } = req.params;
    const albums = await db.all(
      "SELECT * FROM albums WHERE artist_id = ? ORDER BY release_year DESC",
      [artistId]
    );

    res.json(albums);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:artistId/tracks/top", async (req, res) => {
  try {
    const { artistId } = req.params;
    const { limit = 10 } = req.query;
    const tracks = await db.all(
      `SELECT t.* FROM tracks t
        JOIN albums a ON t.album_id = a.album_id
        WHERE a.artist_id = ?
        ORDER BY t.play_count DESC
        LIMIT ?`,
      [artistId, parseInt(limit)]
    );

    res.json(tracks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
