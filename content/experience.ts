// Timeline entries, newest first, with education last. Taken from Mark's resume.

export type ExperienceItem = {
  when: string;
  title: string;
  detail: string;
};

export const experience: ExperienceItem[] = [
  {
    when: "Oct 2020 — Oct 2026",
    title: "Solutions Architect · Indeavor",
    detail:
      "Led technical discovery and demos for enterprise manufacturers, built a proof-of-concept AI agent, and cut delivery effort 33% while the client user base grew 100% year over year. Previously Lead Analyst and Enterprise Analyst.",
  },
  {
    when: "Mar 2020 — Oct 2020",
    title: "Application Consultant · Paradigm",
    detail:
      "Turned building-industry customers' processes into optimized workflows, and trained end users.",
  },
  {
    when: "Dec 2017 — Sep 2019",
    title: "Construction Technology Product Specialist · Ziegler CAT",
    detail: "Drove customer adoption of Trimble and CAT construction technology.",
  },
  {
    when: "Jul 2016 — Dec 2017",
    title: "Quality Assurance Analyst · Wisconsin Economic Development Corporation",
    detail:
      "Led process improvement projects with development, underwriting and IT teams.",
  },
  {
    when: "Nov 2013 — Jul 2016",
    title: "Leadership Trainee · JX Truck Center",
    detail:
      "Led a fleet optimization project that brought vehicle upgrades and ELD tracking.",
  },
  {
    when: "Oct 2012 — Nov 2012",
    title: "Parliamentary Intern · German Bundestag",
    detail:
      "Researched legislation and supported a Member of Parliament's office in Berlin, Germany.",
  },
  {
    when: "Education",
    title: "Full-Stack Coding Bootcamp · Le Wagon",
    detail: "Berlin, Germany",
  },
  {
    when: "Education",
    title: "BA in Economics and German · St. Olaf College",
    detail: "Northfield, Minnesota",
  },
];
