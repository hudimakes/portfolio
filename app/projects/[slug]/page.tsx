import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "@/data/projects";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.filter((project) => project.detail).map(({ id }) => ({ slug: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find(({ id }) => id === slug);
  if (!project?.detail) return { title: "Project | Hudimakes" };

  return {
    title: `${project.title} | Hudimakes`,
    description: project.detail.overview,
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = projects.find(({ id }) => id === slug);
  if (!project?.detail) notFound();

  return null;
}
