import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Xsiter",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
