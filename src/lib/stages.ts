// The 7 stages of the AI Infrastructure Learning Path, short names and colours only.
// The front page shows them as a strip, and a table of hands-on courses. The full stages live in src/pages/learning-path.astro:
// keep the names and colours here the same as there.
// `courses` are the KodeKloud courses for that stage (keys in src/lib/courses.ts), the same as on the Learning Path.
import type { CourseKey } from './courses';
export const STAGES: { short: string; hue: string; courses: CourseKey[] }[] = [
  { short: 'Linux', hue: '#0e9f8e', courses: ['linux-basics', 'shell-scripts'] },
  { short: 'Containers', hue: '#1c8fd6', courses: ['docker-beginners'] },
  { short: 'Kubernetes', hue: '#3b6ef5', courses: ['k8s-beginners', 'cka'] },
  { short: 'Model on a GPU', hue: '#7c4dff', courses: ['ai-foundations'] },
  { short: 'Serving', hue: '#b04ad9', courses: ['ollama', 'ai-infrastructure'] },
  { short: 'GPUs on Kubernetes', hue: '#e8701c', courses: ['llm-d'] },
  { short: 'Production', hue: '#d6336c', courses: ['k8s-finops-agent'] },
];

// Stage where someone who already does DevOps can start.
export const DEVOPS_START = 4;
