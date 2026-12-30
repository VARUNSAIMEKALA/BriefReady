export default {
  outputFileTracingIncludes: {"/api/export":["./node_modules/@expo-google-fonts/*/*/*.ttf"]},
  devIndicators: false,
  serverExternalPackages: ["@react-pdf/renderer", "docx"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: Object.entries({
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
          "Content-Security-Policy":
            "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          "Permissions-Policy": "camera=(), geolocation=()",
        }).map(([key, value]) => ({ key, value })),
      },
    ];
  },
};
