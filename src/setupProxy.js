const { createProxyMiddleware } = require("http-proxy-middleware");

/**
 * Proxy solo en desarrollo (npm start).
 * Las peticiones a /api se reenvían a https://localhost:7281 para evitar CORS y certificado SSL.
 * En producción no se usa; el front debe llamar a la URL real del API.
 */
module.exports = function (app) {
  app.use(
    "/api",
    createProxyMiddleware({
      target: "https://localhost:7281",
      changeOrigin: true,
      secure: false, // Necesario si el API usa certificado autofirmado
    })
  );
};
