import { Router } from "express";
import { db, database } from "../config/database.js";
const router = Router();

router.get("/public", async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const playlists = await db.all(
      `SELECT p.*, u.username, u.display_name 
       FROM playlists p
       JOIN users u ON p.user_id = u.user_id
       WHERE p.is_public = 1
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [parseInt(limit), parseInt(offset)]
    );

    res.json(playlists);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:playlistId", async (req, res) => {
  try {
    const { playlistId } = req.params;
    const playlist = await db.get(
      `SELECT p.*, u.username, u.display_name 
       FROM playlists p
       JOIN users u ON p.user_id = u.user_id
       WHERE p.playlist_id = ?`,
      [playlistId]
    );

    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (
      !playlist.is_public &&
      (!req.user || req.user.user_id !== playlist.user_id)
    ) {
      return res.status(403).json({ error: "This playlist is private" });
    }

    res.json(playlist);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:playlistId/tracks", async (req, res) => {
  try {
    const { playlistId } = req.params;
    const tracks = await db.all(
      `SELECT t.*, a.album_title, a.cover_image_url, ar.artist_name, ar.artist_id,
              pt.position, pt.added_at, u.username as added_by_username
       FROM playlist_tracks pt
       JOIN tracks t ON pt.track_id = t.track_id
       JOIN albums a ON t.album_id = a.album_id
       JOIN artists ar ON a.artist_id = ar.artist_id
       LEFT JOIN users u ON pt.added_by = u.user_id
       WHERE pt.playlist_id = ?
       ORDER BY pt.position`,
      [playlistId]
    );

    res.json(tracks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { user_id, playlist_name, description, is_public, cover_image_url } =
      req.body;

    if (!user_id || !playlist_name) {
      return res
        .status(400)
        .json({ error: "user_id and playlist_name are required" });
    }

    const result = await db.run(
      `INSERT INTO playlists (user_id, playlist_name, description, is_public, cover_image_url)
       VALUES (?, ?, ?, ?, ?)`,
      [user_id, playlist_name, description, is_public ? 1 : 0, cover_image_url]
    );

    res.status(201).json({
      playlist_id: result.lastID,
      message: "Playlist created",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:playlistId", async (req, res) => {
  try {
    const { playlistId } = req.params;
    const { playlist_name, description, is_public, cover_image_url } = req.body;

    const playlist = await db.get(
      "SELECT user_id FROM playlists WHERE playlist_id = ?",
      [playlistId]
    );

    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (playlist.user_id !== user_id) {
      return res
        .status(403)
        .json({ error: "You can only edit your own playlists" });
    }

    await db.run(
      `UPDATE playlists 
       SET playlist_name = COALESCE(?, playlist_name),
           description = COALESCE(?, description),
           is_public = COALESCE(?, is_public),
           cover_image_url = COALESCE(?, cover_image_url),
           updated_at = CURRENT_TIMESTAMP
       WHERE playlist_id = ?`,
      [playlist_name, description, is_public, cover_image_url, playlistId]
    );

    res.json({ message: "Playlist updated" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:playlistId", async (req, res) => {
  try {
    const { playlistId } = req.params;
    const playlist = await db.get(
      "SELECT user_id FROM playlists WHERE playlist_id = ?",
      [playlistId]
    );

    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (playlist.user_id !== req.user.user_id) {
      return res
        .status(403)
        .json({ error: "You can only delete your own playlists" });
    }

    await db.run("DELETE FROM playlists WHERE playlist_id = ?", [playlistId]);

    res.json({ message: "Playlist deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:playlistId/tracks", async (req, res) => {
  try {
    const { playlistId } = req.params;
    const { userId } = req.user;
    const { trackId } = req.body;

    if (!trackId) {
      return res.status(400).json({ error: "trackId is required" });
    }

    const playlist = await db.get(
      "SELECT user_id, is_public FROM playlists WHERE playlist_id = ?",
      [playlistId]
    );

    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    const maxPos = await db.get(
      "SELECT MAX(position) as max_position FROM playlist_tracks WHERE playlist_id = ?",
      [playlistId]
    );

    const newPosition = (maxPos.max_position || 0) + 1;

    await db.run(
      `INSERT INTO playlist_tracks (playlist_id, track_id, added_by, position)
       VALUES (?, ?, ?, ?)`,
      [playlistId, trackId, userId, newPosition]
    );

    await db.run(
      "UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE playlist_id = ?",
      [playlistId]
    );

    res.status(201).json({ message: "Track added to playlist" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:playlistId/tracks/:trackId", async (req, res) => {
  try {
    const { playlistId, trackId } = req.params;

    const playlist = await db.get(
      "SELECT user_id FROM playlists WHERE playlist_id = ?",
      [playlistId]
    );

    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (playlist.user_id !== req.user.user_id) {
      return res
        .status(403)
        .json({ error: "You can only modify your own playlists" });
    }

    await db.run(
      "DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?",
      [playlistId, trackId]
    );

    await db.run(
      "UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE playlist_id = ?",
      [playlistId]
    );

    res.json({ message: "Track removed from playlist" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:playlistId/reorder", async (req, res) => {
  try {
    const { playlistId } = req.params;
    const { track_id, new_position } = req.body;

    const playlist = await db.get(
      "SELECT user_id FROM playlists WHERE playlist_id = ?",
      [playlistId]
    );

    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (playlist.user_id !== req.user.user_id) {
      return res
        .status(403)
        .json({ error: "You can only modify your own playlists" });
    }

    const current = await db.get(
      "SELECT position FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?",
      [playlistId, track_id]
    );

    if (!current) {
      return res.status(404).json({ error: "Track not in playlist" });
    }

    const old_position = current.position;

    if (new_position < old_position) {
      await db.run(
        `UPDATE playlist_tracks 
         SET position = position + 1 
         WHERE playlist_id = ? AND position >= ? AND position < ?`,
        [playlistId, new_position, old_position]
      );
    } else {
      await db.run(
        `UPDATE playlist_tracks 
         SET position = position - 1 
         WHERE playlist_id = ? AND position > ? AND position <= ?`,
        [playlistId, old_position, new_position]
      );
    }

    await db.run(
      "UPDATE playlist_tracks SET position = ? WHERE playlist_id = ? AND track_id = ?",
      [new_position, playlistId, track_id]
    );

    await db.run(
      "UPDATE playlists SET updated_at = CURRENT_TIMESTAMP WHERE playlist_id = ?",
      [playlistId]
    );

    res.json({ message: "Track reordered successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
