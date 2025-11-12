import express from "express";
import path from "path";
import http from "http";
import cookieParser from "cookie-parser";
import logger from "morgan";
import Debug from "debug";
import { fileURLToPath } from "url";

const debug = Debug("untitled:server");
const port = normalizePort(process.env.PORT || "3000");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ---------- Database Setup ----------
import { db, initDatabase } from "./config/database.js";
initDatabase();
app.locals.db = db;

// ---------- Middleware ----------
app.set("port", port);
app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// ---------- API Routes ----------
import userAPIRouter from "./api/users.js";
import artistsAPIRouter from "./api/artists.js";
import albumsAPIRouter from "./api/albums.js";
import tracksAPIRouter from "./api/tracks.js";
import playlistsAPIRouter from "./api/playlists.js";
import genreAPIRouter from "./api/genres.js";
import searchAPIRouter from "./api/search.js";

app.use("/api/users", userAPIRouter);
app.use("/api/artists", artistsAPIRouter);
app.use("/api/albums", albumsAPIRouter);
app.use("/api/tracks", tracksAPIRouter);
app.use("/api/playlists", playlistsAPIRouter);
app.use("/api/genres", genreAPIRouter);
app.use("/api/search", searchAPIRouter);

app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ---------- Util API Routes ----------
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Music API is running" });
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

// ---------- Server Setup ----------
const server = http.createServer(app);
server.listen(port);
server.on("error", onError);
server.on("listening", onListening);

function normalizePort(val) {
  const port = parseInt(val, 10);
  if (isNaN(port)) return val;
  if (port >= 0) return port;
  return false;
}

function onError(error) {
  if (error.syscall !== "listen") throw error;

  const bind = typeof port === "string" ? "Pipe " + port : "Port " + port;

  switch (error.code) {
    case "EACCES":
      console.error(bind + " requires elevated privileges");
      process.exit(1);
    case "EADDRINUSE":
      console.error(bind + " is already in use");
      process.exit(1);
    default:
      throw error;
  }
}

function onListening() {
  const addr = server.address();
  const bind = typeof addr === "string" ? "pipe " + addr : "port " + addr.port;
  debug("Listening on " + bind);
}

process.on("SIGINT", () => {
  db.close((err) => {
    if (err) console.error(err);
    console.log("Database connection closed");
    process.exit(0);
  });
});
