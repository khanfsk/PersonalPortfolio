/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // the game used to live at /drift; it is now at /drive, behind the homepage
  async redirects() {
    return [{ source: '/drift', destination: '/drive', permanent: true }];
  },
}

module.exports = nextConfig
