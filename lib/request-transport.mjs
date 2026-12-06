export function isHttps(req) {
  return Boolean(req.socket.encrypted) ||
    (process.env.VERCEL === "1" && req.headers["x-forwarded-proto"] === "https");
}
