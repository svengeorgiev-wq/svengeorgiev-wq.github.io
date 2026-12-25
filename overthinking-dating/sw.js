"use strict";

const CACHE = "overthinking-dating-v2.0.0";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=3",
  "./content.js?v=3",
  "./app.js?v=3",
  "./manifest.webmanifest?v=3",
  "./assets/book-cover-v2.jpg",
  "./assets/instrument-serif.woff",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((path) => new Request(path, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("overthinking-dating-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function partOf(response, range) {
  const data = await response.arrayBuffer();
  const [, from, to] = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const start = from ? Number(from) : Math.max(0, data.byteLength - Number(to || 0));
  const end = from && to ? Math.min(Number(to), data.byteLength - 1) : data.byteLength - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${data.byteLength}` } });
  return new Response(data.slice(start, end + 1), { status: 206, headers: {
    "Content-Type": response.headers.get("Content-Type") || "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Content-Length": String(end - start + 1),
    "Content-Range": `bytes ${start}-${end}/${data.byteLength}`
  } });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then((cache) => cache.put("./index.html", copy))); }
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return request.headers.has("range") ? partOf(cached, request.headers.get("range")) : cached;
    const response = await fetch(request);
    if (response.ok && response.status !== 206) {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
