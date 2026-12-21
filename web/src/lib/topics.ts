import type { CollectionEntry } from "astro:content";

type Project = CollectionEntry<"projects">;

/** The groups on the Projects page, in display order. A project picks one with `topic:` in its frontmatter. */
export const TOPICS = [
  { id: "robotics", label: "Robotics and autonomy", short: "Robotics" },
  { id: "electronics", label: "Electronics and embedded", short: "Electronics" },
  { id: "software", label: "Machine learning and software", short: "Machine learning" },
] as const;

export interface TopicGroup {
  id: string;
  label: string;
  projects: Project[];
}

/** Projects grouped by topic, newest first inside a group. Projects with no topic land in "Other". */
export function groupByTopic(projects: Project[]): TopicGroup[] {
  const byDate = [...projects].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
  const groups: TopicGroup[] = TOPICS.map((t) => ({
    id: t.id,
    label: t.label,
    projects: byDate.filter((p) => p.data.topic === t.id),
  }));
  const other = byDate.filter((p) => !p.data.topic);
  if (other.length) groups.push({ id: "other", label: "Other", projects: other });
  return groups.filter((g) => g.projects.length > 0);
}

/** The most used tags across a set of projects, for the filter row. */
export function topTags(projects: Project[], max = 9): string[] {
  const count = new Map<string, number>();
  for (const p of projects) for (const t of p.data.tags) count.set(t, (count.get(t) ?? 0) + 1);
  return [...count.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([tag]) => tag);
}
