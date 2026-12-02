import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = { title: "RAVON OS · RAVON TRAVEL", description: "RAVON TRAVEL jamoasi uchun mijozlar va qayta aloqa boshqaruvi." };
export default function Layout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="uz"><body>{children}</body></html>;
}
