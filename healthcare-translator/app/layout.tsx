import type React from "react"
import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Healthcare Translation | Fictional Demo",
  description: "Student prototype exploring multilingual healthcare communication using fictional examples.",
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en">
    <body className="min-h-screen antialiased font-sans">{children}</body>
  </html>
}
