import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  // PwaRegister owns the hand-written /sw.js on both bundlers. Generated workers
  // otherwise overwrite its narrow brand-cache upgrade during webpack builds.
  disable: true,
  register: false,
});

const nextConfig: NextConfig = {
  /* config options here */
  turbopack: {},
  // v2: halaman gamifikasi dihapus, arahkan bookmark lama ke dashboard
  async redirects() {
    const gamification = ["/leaderboard", "/duels", "/tools/weekly-challenge", "/english-lab/writing-challenge"].map((source) => ({
      source,
      destination: "/dashboard",
      permanent: false,
    }));
    // v3: Tone Detector digabung ke Tone & Gaya (mode "Deteksi Nada")
    return [
      ...gamification,
      { source: "/tools/tone-detector", destination: "/tools/tone-analyzer", permanent: false },
    ];
  },
};

export default withPWA(nextConfig);
