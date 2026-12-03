import Image from "next/image";
import HeroOverlay from "@/components/HeroOverlay";
import OrbTags from "@/components/OrbTags";
import { projects } from "@/data/projects";

export default function Home() {
  const firstProjectId = projects[0]?.id;

  return (
    <main
      id="orb-scroll"
      tabIndex={-1}
      className="pointer-events-none relative min-h-screen overflow-x-hidden text-white"
    >
      <div data-orb-section="intro" className="lg:landscape:h-[56vh]">
        <HeroOverlay
          fadeEndSectionId={firstProjectId}
          scrollRootSelector="#orb-scroll"
        />
      </div>

      <OrbTags />

      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-20 flex min-h-11 items-center gap-2.5 text-xs text-white/60">
        <span>Powered by</span>
        <Image src="/branding/compact-dark.svg" alt="Hudimakes" width={62} height={25} unoptimized />
      </div>

      <div aria-hidden="true">
        {projects.map(({ id }) => (
          <div key={id} data-orb-section={id} className="h-[60svh]" />
        ))}
        <div className="h-dvh" />
      </div>
    </main>
  );
}
