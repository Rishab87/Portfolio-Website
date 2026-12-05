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
    "Rishab Kumar Jha, 21. A developer who actively contributes to open source: CERN openlab 2026, Kubernetes (LFX 2025), Google Summer of Code 2025.",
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

// Open-source projects contributed to. TOTAL is every pull request opened on GitHub
// (97 on 5 Dec 2026): gh api "search/issues?q=author:Rishab87+type:pr&per_page=1"
// STARS are each project's GitHub stars on that date (p5.js's for the Processing row).
export const CONTRIBUTIONS: Contributions = {
  TOTAL: "90+",
  ALL_HREF: "https://github.com/search?q=author%3ARishab87+type%3Apr&type=pullrequests",
  REPOS: [
    {
      NAME: "PyBaMM",
      REPO: "pybamm-team/PyBaMM",
      ABOUT: "Physics-based battery models in Python.",
      STARS: "1.7k+",
    },
    {
      NAME: "Processing4, p5.js",
      REPO: "processing/processing4",
      ABOUT: "Creative coding, on the desktop and on the web.",
      STARS: "24.4k+",
    },
    {
      NAME: "JupyterLab",
      REPO: "jupyterlab/jupyterlab",
      ABOUT: "The JupyterLab computational environment.",
      STARS: "15.4k+",
    },
    {
      NAME: "kube-state-metrics",
      REPO: "kubernetes/kube-state-metrics",
      ABOUT: "The agent that exposes cluster-level metrics for Kubernetes.",
      STARS: "6.2k+",
    },
  ],
};
