import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import OrbAudio from "@/components/OrbAudio";
import OrbScene from "@/components/OrbScene";
import ProjectUI from "@/components/ProjectUI";
import ProjectDetailScene from "@/components/ProjectDetailScene";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Hudimakes",
  description:
    "A scroll-driven 3D orb portfolio that maps selected projects across a futuristic interface.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <OrbAudio>
          <OrbScene />
          {children}
          <ProjectUI />
          <ProjectDetailScene />
        </OrbAudio>
      </body>
    </html>
  );
}
