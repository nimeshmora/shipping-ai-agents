// The 7 stages of the AI Infrastructure Learning Path, short names and colours only.
// The front page shows them as a strip. The full stages live in src/pages/learning-path.astro:
// keep the names and colours here the same as there.
export const STAGES = [
  { short: 'Linux', hue: '#0e9f8e' },
  { short: 'Containers', hue: '#1c8fd6' },
  { short: 'Kubernetes', hue: '#3b6ef5' },
  { short: 'Model on a GPU', hue: '#7c4dff' },
  { short: 'Serving', hue: '#b04ad9' },
  { short: 'GPUs on Kubernetes', hue: '#e8701c' },
  { short: 'Production', hue: '#d6336c' },
];

// Stage where someone who already does DevOps can start.
export const DEVOPS_START = 4;
