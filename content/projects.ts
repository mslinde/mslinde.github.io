// Projects shown in the carousel, in order. To add one, append an entry and
// add a 640×400 image at public/assets/img/project-N.svg. All placeholder.

export type Project = {
  title: string;
  image: string;
  imageAlt: string;
  summary: string;
  tags: string[];
  links: { label: string; href: string }[];
};

const placeholder = (n: number, name: string): Project => ({
  title: `Project ${name}`,
  image: `/assets/img/project-${n}.svg`,
  imageAlt: `Screenshot of Project ${name}`,
  summary: "What it is, what you did, and the result — in two sentences.",
  tags: ["Tag", "Tag"],
  links: [
    { label: "Live", href: "#" },
    { label: "Details", href: "#" },
  ],
});

export const projects: Project[] = [
  placeholder(1, "One"),
  placeholder(2, "Two"),
  placeholder(3, "Three"),
  placeholder(4, "Four"),
];
