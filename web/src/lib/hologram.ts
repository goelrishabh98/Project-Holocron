import { getCollection } from "astro:content";
import { getVault } from "./vault";
import { getVisibleProjects } from "./projects";
import { TOPICS, groupByTopic } from "./topics";
import { countWord, dateRange, plural } from "./text";
import { url } from "./url";

export interface HoloItem {
  h: string;
  d: string;
  href: string;
}

export interface HoloEntry {
  label: string;
  /** Cube rotation that brings this entry's face to the front. */
  rx: number;
  ry: number;
  /** What the droid says when the entry opens. */
  quip: string;
  href: string;
  link: string;
  items: HoloItem[];
}

/** "Protean: An Energy-Efficient ..." becomes "Protean"; titles with no short name are kept whole. */
function shortTitle(title: string): string {
  const head = title.split(":")[0].trim();
  return head.length <= 28 ? head : title;
}

function list(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * The six entries of the hologram on the home page, one per cube face.
 * Everything is read from the vault and the content collections, so the
 * hologram stays in step with the rest of the site.
 */
export async function getHologram(): Promise<HoloEntry[]> {
  const vault = getVault();
  const projects = await getVisibleProjects();
  const pubs = (await getCollection("publications")).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
  const research = projects
    .filter((p) => p.data.category === "research")
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
  const groups = groupByTopic(projects);
  const featured = projects.filter((p) => p.data.featured);

  const pubItem = (p: (typeof pubs)[number]): HoloItem => ({
    h: shortTitle(p.data.title),
    d: `${p.data.venue.split(/[:(]/)[0].trim()}, ${p.data.date.getFullYear()}`,
    href: p.data.doi ? `https://doi.org/${p.data.doi}` : url("/publications"),
  });

  const researchItems: HoloItem[] = [
    ...research.map((p) => ({ h: p.data.title, d: p.data.tagline, href: url(`/projects/${p.data.slug}`) })),
    ...pubs.map(pubItem),
  ].slice(0, 4);

  const projectItems: HoloItem[] = groups.map((g) => ({
    h: g.label,
    d: `${list(g.projects.slice(0, 3).map((p) => p.data.title))}.`,
    href: url(`/projects#topic-${g.id}`),
  }));
  if (featured.length && projectItems.length < 4) {
    projectItems.push({
      h: "Featured",
      d: `${list(featured.map((p) => p.data.title))}.`,
      href: url(`/projects/${featured[0].data.slug}`),
    });
  }

  const resumeItems: HoloItem[] = [
    ...vault.experience.map((x) => ({ h: x.role, d: `${x.company}, ${dateRange(x.date)}`, href: url("/resume") })),
    ...vault.education.map((x) => ({ h: x.degree, d: `${x.institution}, ${dateRange(x.date)}`, href: url("/resume") })),
  ].slice(0, 4);

  const topicCount = groups.filter((g) => TOPICS.some((t) => t.id === g.id)).length;

  return [
    {
      label: "Research",
      rx: 0,
      ry: 0,
      quip: "here is the research.",
      href: url("/research"),
      link: "See the research",
      items: researchItems,
    },
    {
      label: "Projects",
      rx: 0,
      ry: 180,
      quip: `${countWord(projects.length)} ${plural(projects.length, "project")}, in ${countWord(topicCount)} ${plural(topicCount, "topic")}.`,
      href: url("/projects"),
      link: `See all ${projects.length} projects`,
      items: projectItems,
    },
    {
      label: "Publications",
      rx: 0,
      ry: -90,
      quip: `${countWord(pubs.length)} ${plural(pubs.length, "paper")} so far.`,
      href: url("/publications"),
      link: `See all ${pubs.length} publications`,
      items: pubs.slice(0, 4).map(pubItem),
    },
    {
      label: "Resume",
      rx: 0,
      ry: 90,
      quip: "here is the resume.",
      href: url("/resume"),
      link: "See the full resume",
      items: resumeItems,
    },
    {
      label: "Skills",
      rx: -90,
      ry: 0,
      quip: "here are the skills.",
      href: "#skills",
      link: "See all skills",
      items: vault.skills.categories.slice(0, 4).map((c) => ({
        h: c.name.replace(/&/g, "and"),
        d: c.items.slice(0, 3).join(", "),
        href: "#skills",
      })),
    },
    {
      label: "Patents",
      rx: 90,
      ry: 0,
      quip: `${countWord(vault.patents.length)} patent ${plural(vault.patents.length, "filing")} found.`,
      href: "#patents",
      link: "See the patents",
      items: vault.patents.slice(0, 4).map((p) => ({
        h: p.title,
        d: [p.number, p.status, String(p.year)].filter(Boolean).join(" · "),
        href: "#patents",
      })),
    },
  ];
}
