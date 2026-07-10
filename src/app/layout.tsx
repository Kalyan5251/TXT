import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/supabase/auth-context";

export const metadata: Metadata = {
  title: "TXT — The Information Operating System",
  description: "Organize, understand, and track knowledge from across the world without distractions.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased overflow-hidden h-screen bg-[#0a0c10] text-[#e2e8f0] scroll-thin">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
