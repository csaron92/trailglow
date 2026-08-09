/**
 * Branding for this deployment.
 *
 * Everything user-visible that names the project lives here, so a fork only
 * has to edit this one file. `feedbackUrl` may be empty — the Feedback links
 * disappear when it is.
 */
export const site = {
  name: "TrailGlow",
  tagline: "GPX Run Replay",
  /** Shown in the video watermark and on the image card. No protocol. */
  domain: "trailglow.vercel.app",
  feedbackUrl: "https://tally.so/r/BzQyBe",
  repoUrl: "https://gitlab.com/csaron92/trailglow",
};

/** Secondary pages, listed in the header and footer in this order. */
export const pages = [
  { href: "/about", label: "About" },
  { href: "/tips", label: "Tips" },
  { href: "/changelog", label: "Changelog" },
];
