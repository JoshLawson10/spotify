import { Router } from "express";
import { db } from "../config/database.js";
const router = Router();

router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await db.get(
      "SELECT user_id, username, email, display_name, profile_image_url, created_at FROM users WHERE user_id = ?",
      [userId]
    );

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:userId", async (req, res) => {
  try {
    const { display_name, profile_image_url } = req.body;

    const result = await db.run(
      "UPDATE users SET display_name = ?, profile_image_url = ? WHERE user_id = ?",
      [display_name, profile_image_url, userId]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ message: "Profile updated successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:userId/playlists", async (req, res) => {
  try {
    const { userId } = req.params;

    const playlists = await db.all(
      "SELECT * FROM playlists WHERE user_id = ? ORDER BY updated_at DESC",
      [userId]
    );

    res.json(playlists);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
