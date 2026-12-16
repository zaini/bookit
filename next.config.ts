import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Pages that read the calendar are rendered on each request; nothing else needs configuring here.
  poweredByHeader: false,
  devIndicators: false,
}

export default nextConfig
