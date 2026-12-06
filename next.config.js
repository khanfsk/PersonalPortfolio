/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // the game used to live at /drift; it is now the homepage
  async redirects() {
    return [{ source: '/drift', destination: '/', permanent: true }];
  },
}

module.exports = nextConfig
