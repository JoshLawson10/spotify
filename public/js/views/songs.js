export default async function songs() {
  const response = await fetch("/api/tracks");
  const tracks = await response.json();

  const container = document.getElementById("songs-list");
  if (!container) return;

  container.innerHTML = tracks
    .map(
      (track) => `
    <div class="track">
      <img src="https://picsum.photos/80" alt="">
      <div class="info">
        <h4>${track.track_title}</h4>
        <p>${track.artist_name || "Unknown Artist"}</p>
      </div>
      <button class="like"><i class="fa-regular fa-heart"></i></button>
    </div>
  `
    )
    .join("");
}
