import type { Metadata } from "next";
import AboutPanel from "./AboutPanel";

export const metadata: Metadata = {
  title: "About Ian Hudicourt | Hudimakes",
  description: "Ian Hudicourt, software engineer and full-stack web developer.",
};

export default function AboutPage() {
  return (
    <main className="pointer-events-none relative grid min-h-svh w-full place-items-center px-6 py-24 text-white md:px-12">
      <AboutPanel />
    </main>
  );
}
