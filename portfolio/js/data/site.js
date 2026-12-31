// Site-wide content. Edit here; layout code never hard-codes copy.
// `null` means "not provided yet" and renders as a visible placeholder.

export const site = {
  name: "Keyi He",
  affiliation: "Carnegie Mellon University", // provided by Keyi
  role: "Design graduate student",           // provided by Keyi
  focus: ["Product Design", "Interaction Design", "Creative Technology"], // provided by Keyi

  positioning: null, // [Professional title — to be confirmed]
  intro: null,       // [Personal introduction — to be provided]

  contact: {
    email: null,     // [Email address — to be provided]
    linkedin: null,  // [LinkedIn URL — to be provided]
    other: null,     // [Other professional link — to be provided]
  },
  resumePdf: null,   // e.g. "assets/keyi-he-resume.pdf"
};

// Primary navigation. `route` maps to the hash router.
export const nav = [
  { label: "Work", route: "work" },
  { label: "Research", route: "research" },
  { label: "Playground", route: "playground" },
  { label: "About", route: "about" },
  { label: "Résumé", route: "resume" },
  { label: "Contact", route: "contact" },
];
