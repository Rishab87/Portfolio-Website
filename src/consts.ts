import type { Site, Metadata, Socials, Contributions } from "@types";

export const SITE: Site = {
  NAME: "Rishab Kumar Jha",
  EMAIL: "kumarjharishab@gmail.com",
  NUM_POSTS_ON_HOMEPAGE: 3,
  NUM_PROJECTS_ON_HOMEPAGE: 3,
};

export const HOME: Metadata = {
  TITLE: "Rishab Kumar Jha",
  DESCRIPTION:
    "Open-source developer in New Delhi. CERN openlab 2026, Kubernetes (LFX 2025), Google Summer of Code 2025. Now building Tarn, a private AI that lives on your Mac.",
};

export const BLOG: Metadata = {
  TITLE: "Writing",
  DESCRIPTION: "Notes from Google Summer of Code and the Kubernetes mentorship.",
};

export const WORK: Metadata = {
  TITLE: "Experience",
  DESCRIPTION: "Where I have worked, and what I did there.",
};

export const PROJECTS: Metadata = {
  TITLE: "Projects",
  DESCRIPTION: "Things I have built, and the open-source projects I contribute to.",
};

export const SOCIALS: Socials = [
  {
    NAME: "GitHub",
    HREF: "https://github.com/Rishab87",
  },
  {
    NAME: "X",
    HREF: "https://twitter.com/rishabkrjha",
  },
  {
    NAME: "LinkedIn",
    HREF: "https://www.linkedin.com/in/rishabkumarjha",
  },
];

// Merged pull requests in other people's repositories. To recount:
// gh api "search/issues?q=author:Rishab87+type:pr+is:merged+-user:Rishab87&per_page=100"
export const CONTRIBUTIONS: Contributions = {
  COUNTED_ON: new Date("2026-12-05"),
  TOTAL: 60,
  ALL_HREF:
    "https://github.com/search?q=author%3ARishab87+type%3Apr+is%3Amerged+-user%3ARishab87&type=pullrequests",
  REPOS: [
    {
      REPO: "AOSSIE-Org/PictoPy",
      ABOUT: "A private desktop photo gallery that detects objects and groups faces.",
      MERGED: 19,
    },
    {
      REPO: "pybamm-team/PyBaMM",
      ABOUT: "Physics-based battery models in Python.",
      MERGED: 12,
    },
    {
      REPO: "processing/processing4",
      ABOUT: "Processing, the software sketchbook for creative coding.",
      MERGED: 8,
    },
    {
      REPO: "kubernetes/kube-state-metrics",
      ABOUT: "The agent that exposes cluster-level metrics for Kubernetes.",
      MERGED: 6,
    },
    {
      REPO: "jupyterlab/jupyterlab",
      ABOUT: "The JupyterLab computational environment.",
      MERGED: 4,
    },
    {
      REPO: "processing/p5.js",
      ABOUT: "Creative coding for the web, based on Processing.",
      MERGED: 2,
    },
  ],
};
