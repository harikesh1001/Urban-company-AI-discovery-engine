/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: "/sources",
        destination: "/evidence",
        permanent: false,
      },
      {
        source: "/explorer",
        destination: "/evidence",
        permanent: false,
      },
      {
        source: "/insights",
        destination: "/discoveries",
        permanent: false,
      },
      {
        source: "/discovery",
        destination: "/discoveries",
        permanent: false,
      },
      {
        source: "/opportunities",
        destination: "/discoveries",
        permanent: false,
      },
      {
        source: "/matrix",
        destination: "/discoveries",
        permanent: false,
      },
      {
        source: "/simulator",
        destination: "/discoveries",
        permanent: false,
      },
    ];
  },
  outputFileTracingIncludes: {
    "/**": ["./prisma/dev.db", "./prisma/dev.db.b64"],
    "/api/**/*": ["./prisma/dev.db", "./prisma/dev.db.b64"],
  },
};

export default nextConfig;
