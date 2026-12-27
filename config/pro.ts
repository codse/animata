/**
 * Components shown as in progress on /pro. List only prototypes that already work and will be
 * finished: the page says a licence covers them. Each one needs `pro/progress/<id>-{light,dark}.
 * {webp,mp4}` in lib/site-media.json (pnpm media:upload). Remove it from here once it ships.
 */
export const proInProgress = [
  {
    id: "agent-approvals",
    name: "Agent approvals",
    description: "Your agent asks before it acts, then shows what it did.",
  },
  {
    id: "enamel-forms",
    name: "Enamel form kit",
    description: "Inputs, switches and buttons cut from one material.",
  },
  {
    id: "soft-prints",
    name: "Soft prints",
    description: "A photo carousel where every print has weight.",
  },
] as const;
