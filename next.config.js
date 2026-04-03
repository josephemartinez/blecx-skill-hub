/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@octokit/rest', '@anthropic-ai/sdk']
  }
};

export default nextConfig;
