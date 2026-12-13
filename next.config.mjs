/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // English is the default locale and is served at the root: / -> /en (URL stays "/")
  async rewrites() {
    return [{ source: "/", destination: "/en" }];
  },
};

export default nextConfig;
