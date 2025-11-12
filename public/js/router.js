class Router {
  constructor() {
    this.routes = {};
  }

  route(path, handler) {
    this.routes[path] = handler;
  }

  async navigate(path) {
    window.history.pushState({}, "", path);
    await this.loadRoute(path);
  }

  async loadRoute(path) {
    this.updateActiveNav(path);

    if (this.routes[path]) {
      await this.routes[path]();
      return;
    }

    for (let route in this.routes) {
      const regex = this.pathToRegex(route);
      const match = path.match(regex);

      if (match) {
        const params = this.extractParams(route, match);
        await this.routes[route](params);
        return;
      }
    }

    this.render404();
  }

  pathToRegex(path) {
    return new RegExp("^" + path.replace(/:\w+/g, "([^/]+)") + "$");
  }

  extractParams(route, match) {
    const keys = route.match(/:\w+/g) || [];
    const params = {};

    keys.forEach((key, index) => {
      params[key.substring(1)] = match[index + 1];
    });

    return params;
  }

  updateActiveNav(path) {
    document.querySelectorAll(".nav a").forEach((link) => {
      link.classList.remove("active");
      const href = link.getAttribute("href");
      if (href === path || (path.startsWith(href) && href !== "/")) {
        link.classList.add("active");
      }
    });
  }

  render404() {
    document.getElementById("app-content").innerHTML = `
      <h1>404 - Page Not Found</h1>
      <p>The page you're looking for doesn't exist.</p>
    `;
  }

  async loadHTML(filename) {
    try {
      const response = await fetch(`/views/${filename}`);
      if (!response.ok) throw new Error("View not found");
      return await response.text();
    } catch (error) {
      console.error(`Error loading ${filename}:`, error);
      return "<p>Error loading content</p>";
    }
  }

  routeWithView(path, viewFile, scriptFile = null) {
    this.route(path, async () => {
      const html = await this.loadHTML(viewFile);
      document.getElementById("app-content").innerHTML = html;

      if (scriptFile) {
        const module = await import(`./views/${scriptFile}`);
        if (typeof module.default === "function") module.default();
      }
    });
  }
}

const router = new Router();

router.routeWithView("/", "home.html");
router.routeWithView("/explore", "explore.html");
router.routeWithView("/genres", "genres.html");
router.routeWithView("/songs", "songs.html", "songs.js");
router.routeWithView("/artists", "artists.html");
router.routeWithView("/albums", "albums.html");
router.routeWithView("/playlists", "playlists.html");
router.routeWithView("/liked", "liked.html");
router.routeWithView("/episodes", "episodes.html");

document.addEventListener("click", (e) => {
  if (e.target.matches("[data-link]") || e.target.closest("[data-link]")) {
    e.preventDefault();
    const link = e.target.matches("[data-link]")
      ? e.target
      : e.target.closest("[data-link]");
    router.navigate(link.getAttribute("href"));
  }
});

window.addEventListener("popstate", () => {
  router.loadRoute(window.location.pathname);
});

router.loadRoute(window.location.pathname);
