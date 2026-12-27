/**
 * The only public door to staging. Sends the two X login addresses to the local
 * login service and everything else to the app. The database API, with its keys,
 * is never reachable from outside.
 */
import http from "node:http";

const PUBLIC = new URL(process.env.PUBLIC_URL);
const PORT = 8080;
const AUTH_PATHS = new Set(["/auth/v1/authorize", "/auth/v1/callback"]);
const LOCAL = /https?:\/\/(127\.0\.0\.1:54321|localhost:3000)/g;
const OWN_ORIGINS = new Set([PUBLIC.origin, `http://localhost:${PORT}`, `https://localhost:${PORT}`]);

http
  .createServer((req, res) => {
    let url;
    try {
      url = new URL(req.url, "http://internal");
    } catch {
      res.writeHead(400).end();
      return;
    }
    const isAuth = url.pathname.startsWith("/auth/v1/");
    if (isAuth && !(req.method === "GET" && AUTH_PATHS.has(url.pathname))) {
      res.writeHead(404).end("Not found");
      return;
    }
    const headers = { ...req.headers };
    if (!isAuth) {
      headers.host = PUBLIC.host;
      headers["x-forwarded-host"] = PUBLIC.host;
      headers["x-forwarded-proto"] = PUBLIC.protocol.slice(0, -1);
      // A forwarder may rewrite our own origin to localhost. Other sites' origins are left alone.
      if (OWN_ORIGINS.has(headers.origin)) headers.origin = PUBLIC.origin;
    }
    const upstream = http.request(
      // The normalised path, so "/auth/v1/authorize/../../rest" cannot slip through.
      { host: "127.0.0.1", port: isAuth ? 54321 : 3000, method: req.method, path: url.pathname + url.search, headers },
      (reply) => {
        const out = { ...reply.headers };
        for (const name of ["location", "x-action-redirect"]) {
          if (typeof out[name] === "string") out[name] = out[name].replace(LOCAL, PUBLIC.origin);
        }
        res.writeHead(reply.statusCode, out);
        reply.pipe(res);
      },
    );
    upstream.on("error", () => (res.headersSent ? res.destroy() : res.writeHead(502).end("Staging is not ready")));
    req.pipe(upstream);
  })
  .listen(PORT, () => console.log(`Staging is open at ${PUBLIC.origin}`));
