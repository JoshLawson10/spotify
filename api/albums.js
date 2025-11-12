import { Router } from "express";
import { db } from "../config/database.js";
const router = Router();

router.get("/", async (req, res) => {
  try {
    const { limit = 50, offset = 0, search } = req.query;

    let query = `
      SELECT a.*, ar.artist_name 
      FROM albums a
      JOIN artists ar ON a.artist_id = ar.artist_id
    `;
    let params = [];

    if (search) {
      query += " WHERE a.album_title LIKE ?";
      params.push(`%${search}%`);
    }

    query += " ORDER BY a.created_at DESC LIMIT ? OFFSET ?";
    params.push(parseInt(limit), parseInt(offset));

    const albums = await db.all(query, params);
    res.json(albums);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch albums" });
  }
});

router.get("/:album_id", async (req, res) => {
  try {
    const { album_id } = req.params;
    const album = await db.get(
      `SELECT a.*, ar.artist_name 
       FROM albums a
       JOIN artists ar ON a.artist_id = ar.artist_id
       WHERE a.album_id = ?`,
      [album_id]
    );

    if (!album) {
      return res.status(404).json({ error: "Album not found" });
    }

    res.json(album);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch album" });
  }
});

router.get("/albums/:album_id/tracks", async (req, res) => {
  try {
    const { album_id } = req.params;
    const tracks = await db.all(
      "SELECT * FROM tracks WHERE album_id = ? ORDER BY track_id",
      [album_id]
    );
    res.json(tracks);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch tracks" });
  }
});

export default router;
