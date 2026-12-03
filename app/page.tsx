import HeroOverlay from "@/components/HeroOverlay";
import OrbTags from "@/components/OrbTags";
import { projects } from "@/data/projects";

export default function Home() {
  const projectCount = projects.length;
  const firstProjectId = projects[0]?.id;

  return (
    <main
      id="orb-scroll"
      className="pointer-events-none relative min-h-screen overflow-x-hidden text-white"
    >
      <div data-orb-section="intro" className="lg:landscape:h-[56vh]">
        <HeroOverlay
          projectCount={projectCount}
          fadeEndSectionId={firstProjectId}
          scrollRootSelector="#orb-scroll"
        />
      </div>

      <OrbTags />

      <div aria-hidden="true">
        {projects.map(({ id }) => (
          <div key={id} data-orb-section={id} className="h-[60svh]" />
        ))}
        <div className="h-dvh" />
      </div>
    </main>
  );
}
