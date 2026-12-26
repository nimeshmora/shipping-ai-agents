// The KodeKloud courses for each stage of the Learning Path (keys in src/lib/courses.ts), in the order shown.
// One list, used by the Learning Path page (src/pages/learning-path.astro) and the front page hero road
// (src/components/HomeStack.astro). Stages 8 and 9 are the FDE track. A course shows only once it has a link.
import type { CourseKey } from './courses';
export const STAGE_COURSES: Record<number, CourseKey[]> = {
  1: ['linux-basics', 'shell-scripts', 'python-basics'],
  2: ['docker-beginners'],
  3: ['k8s-beginners', 'cka', 'helm'],
  4: ['ai-foundations'],
  5: ['ollama', 'ai-infrastructure'],
  6: ['llm-d', 'kserve', 'k8s-networking'],
  7: ['grafana-prometheus', 'argocd', 'terraform-basics', 'k8s-finops-agent'],
  8: ['openai', 'fastapi', 'rag', 'vector-db', 'ai-agents-fundamentals', 'mcp'],
  9: ['helm', 'kagent', 'k8s-finops-agent', 'argocd'],
};
