const fs = require("fs");
const http = require("http");
const https = require("https");
const path = require("path");
const { URL } = require("url");

const port = Number(process.env.H5_PORT || 8080);
const host = process.env.H5_HOST || "0.0.0.0";
const backendTarget = new URL(process.env.BACKEND_TARGET || "http://127.0.0.1:5001");
const staticDir = path.resolve(process.cwd(), process.env.H5_STATIC_DIR || "build");
const apiPrefix = "/api";

const mimeTypes = {
    ".css": "text/css; charset=utf-8",
    ".gif": "image/gif",
    ".html": "text/html; charset=utf-8",
    ".ico": "image/x-icon",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".map": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".webp": "image/webp"
};

const sendText = (res, statusCode, body) => {
    res.writeHead(statusCode, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(body);
};

const contentTypeFor = (filePath) => (
    mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream"
);

const resolveStaticPath = (requestPath) => {
    const decodedPath = decodeURIComponent(requestPath.split("?")[0]);
    const normalizedPath = path.normalize(decodedPath).replace(/^(\.\.(\/|\\|$))+/, "");
    const candidatePath = path.join(staticDir, normalizedPath);

    if (!candidatePath.startsWith(staticDir)) {
        return null;
    }

    return candidatePath;
};

const serveStatic = (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
    let filePath = resolveStaticPath(url.pathname);

    if (!filePath) {
        sendText(res, 403, "Forbidden");
        return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
    }

    if (!fs.existsSync(filePath)) {
        filePath = path.join(staticDir, "index.html");
    }

    fs.readFile(filePath, (err, content) => {
        if (err) {
            sendText(res, 404, "Not found");
            return;
        }

        res.writeHead(200, { "Content-Type": contentTypeFor(filePath) });
        res.end(content);
    });
};

const proxyApi = (req, res) => {
    const requestUrl = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
    const strippedPath = requestUrl.pathname === apiPrefix
        ? "/"
        : requestUrl.pathname.replace(`${apiPrefix}/`, "/");
    const targetUrl = new URL(`${strippedPath}${requestUrl.search}`, backendTarget);
    const transport = targetUrl.protocol === "https:" ? https : http;
    const proxyHeaders = {
        ...req.headers,
        host: targetUrl.host
    };

    // The browser talks to this proxy with a same-origin /api request. Forwarding
    // that browser Origin to the backend makes the backend run a second CORS gate
    // against the proxy URL (for example http://127.0.0.1:8081) and reject an
    // otherwise valid same-origin request. CORS terminates at this reverse proxy,
    // so keep the upstream hop server-to-server and do not forward browser origin
    // metadata.
    delete proxyHeaders.origin;
    delete proxyHeaders.referer;

    const proxyReq = transport.request({
        protocol: targetUrl.protocol,
        hostname: targetUrl.hostname,
        port: targetUrl.port,
        method: req.method,
        path: `${targetUrl.pathname}${targetUrl.search}`,
        headers: proxyHeaders
    }, (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res);
    });

    proxyReq.on("error", (err) => {
        sendText(res, 502, `Backend proxy error: ${err.message}`);
    });

    req.pipe(proxyReq);
};

const server = http.createServer((req, res) => {
    if (req.url === apiPrefix || req.url.startsWith(`${apiPrefix}/`)) {
        proxyApi(req, res);
        return;
    }

    serveStatic(req, res);
});

server.listen(port, host, () => {
    console.log(`H5 proxy serving ${staticDir}`);
    console.log(`H5 proxy listening at http://${host}:${port}`);
    console.log(`H5 proxy forwarding /api to ${backendTarget.origin}`);
});
