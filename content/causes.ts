// Nonprofit and service groups in the Causes section, in order.

export type Cause = {
  name: string;
  detail: string;
  href: string;
  /** Link text, usually the site's domain. */
  linkLabel: string;
};

export const causes: Cause[] = [
  {
    name: "Bel Air Rebuilds",
    detail:
      "A Bel Air Church ministry supporting people affected by the Eaton and Palisades fires, including weekly food distribution in Altadena.",
    href: "https://www.belair.org/rebuild",
    linkLabel: "belair.org/rebuild",
  },
  {
    name: "Railroading Heritage of Midwest America",
    detail:
      "A nonprofit that preserves, restores and operates historic locomotives and rail cars to share the Midwest's railroad history.",
    href: "https://rrhma.com/",
    linkLabel: "rrhma.com",
  },
  {
    name: "Friends of the 261",
    detail:
      "A Minneapolis nonprofit that restores and operates historic trains, including the Milwaukee Road 261 steam locomotive.",
    href: "https://261.com/",
    linkLabel: "261.com",
  },
];
