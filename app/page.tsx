import HeroOverlay from "@/components/HeroOverlay";
import OrbAudio from "@/components/OrbAudio";
import OrbScene from "@/components/OrbScene";
import OrbTags from "@/components/OrbTags";
import ProjectUI from "@/components/ProjectUI";
import { projects } from "@/data/projects";

export default function Home() {
  const projectCount = projects.length;
  const firstProjectId = projects[0]?.id;
  const scrollSections = ["intro", ...projects.map((project) => project.id)];

  return (
    <main
      id="orb-scroll"
      className="relative min-h-screen overflow-x-hidden bg-[#05080f] text-white"
    >
      <OrbAudio>
        <div className="fixed inset-0">
          <div className="absolute inset-0">
            <div className="absolute -left-32 top-8 h-[420px] w-[420px] rounded-full bg-cyan-400/20 blur-[140px]" />
            <div className="absolute bottom-0 right-0 h-[480px] w-[480px] rounded-full bg-sky-500/20 blur-[160px]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_transparent_45%)]" />
          </div>

          <div className="absolute inset-0 z-0">
            <OrbScene scrollRootSelector="#orb-scroll" />
          </div>
        </div>
      </OrbAudio>

      <HeroOverlay
        projectCount={projectCount}
        fadeEndSectionId={firstProjectId}
        scrollRootSelector="#orb-scroll"
      />

      <OrbTags />

      <ProjectUI />

      <div aria-hidden className="relative z-0">
        {scrollSections.map((sectionId, index) => (
          <div
            key={sectionId}
            data-orb-section={sectionId}
            className={index === 0 ? "h-[80vh]" : "h-[120vh]"}
          />
        ))}
      </div>
    </main>
  );
}
