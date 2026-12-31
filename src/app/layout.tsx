import type { Metadata, Viewport } from "next";
import { Cairo, Aref_Ruqaa, Great_Vibes } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const arefRuqaa = Aref_Ruqaa({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-aref-ruqaa",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-great-vibes",
  display: "swap",
});

export const metadata: Metadata = {
  title: "رسالة لك",
  description: "رسالة إلكترونية خاصة",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14100F",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${arefRuqaa.variable} ${greatVibes.variable}`}
    >
      <body className="min-h-dvh bg-[#14100F] text-[#F3EDE3] font-sans overflow-x-clip">
        {children}
        <Toaster
          position="top-center"
          dir="rtl"
          toastOptions={{
            style: {
              background: "#1E1B19",
              color: "#F3EDE3",
              border: "1px solid rgba(200, 164, 106, 0.35)",
              fontFamily: "var(--font-cairo), Cairo, sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}
