export type Effort = 'easy' | 'medium' | 'hard';
export type IdeaStatus = 'draft' | 'active' | 'done';

/** Fields available in the list; `summary` is truncated. */
export interface IdeaSummary {
  id: number;
  title: string;
  summary: string;
  status: IdeaStatus;
  effort: Effort | null;
  project_id: number | null;
  adapted_project_id: number | null;
  suggested_project: string | null;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface Idea extends IdeaSummary {
  implementation: string;
  pitfalls: string;
  raw_text: string | null;
  project_name: string | null;
  adapted_project_name: string | null;
}

export interface Project {
  id: number;
  name: string;
  status: 'active' | 'archived';
  github_url: string | null;
  description: string | null;
  tech_stack: string | null;
  goals: string | null;
  active_count: number;
  total_count: number;
  has_context: boolean;
}

export interface Stats {
  activeIdeas: number;
  doneIdeas: number;
  totalIdeas: number;
  activeProjects: number;
  totalProjects: number;
}

export interface VaultState {
  rev: string;
  unchanged: false;
  stats: Stats;
  projects: Project[];
  ideas: IdeaSummary[];
}

export type StateResponse = VaultState | { rev: string; unchanged: true };
export type IdeaInput = { text: string } | { audio: Blob };
export interface IdeaResult {
  idea: Idea;
  warning: string | null;
}
export interface ProjectResult {
  project: Project;
  warning: string | null;
}
export interface ProjectContext {
  description: string;
  tech_stack: string;
  goals: string;
}
