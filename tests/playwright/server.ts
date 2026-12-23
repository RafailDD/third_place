import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";

const basePath = "/third_place/";
const distRoot = path.resolve(process.cwd(), "dist");

function contentType(file: string): string {
  const types: Record<string, string> = {
    ".css": "text/css",
    ".html": "text/html",
    ".js": "text/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".txt": "text/plain",
    ".woff2": "font/woff2",
    ".xml": "application/xml",
  };
  return types[path.extname(file)] ?? "application/octet-stream";
}

export interface StaticSite {
  origin: string;
  siteUrl: string;
  close: () => Promise<void>;
}

export async function serveDist(): Promise<StaticSite> {
  const server: Server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (!url.pathname.startsWith(basePath)) {
        response.writeHead(404).end("Not found");
        return;
      }
      const relative = decodeURIComponent(url.pathname.slice(basePath.length));
      const resolved = path.resolve(distRoot, relative || "index.html");
      const file = relative.endsWith("/") ? path.join(resolved, "index.html") : resolved;
      if (!file.startsWith(`${distRoot}${path.sep}`)) {
        response.writeHead(403).end("Forbidden");
        return;
      }
      const body = await readFile(file);
      response.writeHead(200, { "Content-Type": contentType(file) }).end(body);
    } catch {
      try {
        const notFound = await readFile(path.join(distRoot, "404.html"));
        response.writeHead(404, { "Content-Type": "text/html" }).end(notFound);
      } catch {
        response.writeHead(404).end("Not found");
      }
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address() as AddressInfo;
  const origin = `http://127.0.0.1:${address.port}`;
  return {
    origin,
    siteUrl: `${origin}${basePath}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
