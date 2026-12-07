/** @type {import('next').NextConfig} */
const nextConfig = {
    output: "export",
    trailingSlash: true,
    images: {
        unoptimized: true
    },
    turbopack: {},
    // next dev otherwise writes AGENTS.md on every start (two managed blocks:
    // agent rules and upgrade reminders). Both have to be off for it to stop.
    agentRules: false,
    experimental: {
        agentUpgrade: false
    }
};

module.exports = nextConfig;
