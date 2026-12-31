export default {
  devIndicators: false,
  serverExternalPackages: ["@react-pdf/renderer", "docx"],
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "motion",
      "recharts",
      "@dnd-kit/core",
      "@tiptap/react",
      "@xyflow/react",
    ],
  },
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
