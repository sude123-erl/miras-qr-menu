/* MİRAS QR Menü — Sıfır Bağımlılıklı Yerel Web Sunucusu */
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = 8080;
const ROOT = __dirname;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml; charset=utf-8",
  ".ico": "image/x-icon"
};

function getLanIp() {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        candidates.push({ name, address: net.address });
      }
    }
  }
  const preferred = candidates.find(
    (c) => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(c.address) && !/virtual|vmware|vbox|wsl|hyper-v/i.test(c.name)
  );
  return (preferred || candidates[0] || { address: "localhost" }).address;
}

const lanIp = getLanIp();
const menuUrl = `http://${lanIp}:${PORT}/index.html`;

const server = http.createServer((req, res) => {
  const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);

  if (reqPath === "/api/menu-url") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ menuUrl, lanIp, port: PORT }));
    return;
  }

  const safeRel = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
  const fullPath = path.resolve(ROOT, safeRel);
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Sayfa bulunamadi");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(content);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("====================================================");
  console.log("  MIRAS QR MENU SUNUCUSU HAZIR");
  console.log("  Menu Sayfasi    : http://localhost:" + PORT + "/");
  console.log("  QR Stüdyo       : http://localhost:" + PORT + "/qr-kod.html");
  console.log("  Telefon Adresi  : " + menuUrl);
  console.log("====================================================");
});
