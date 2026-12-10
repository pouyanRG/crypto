import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Providers from "./providers";
import "../styles/tokens.css";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: {
    default: "Crypto Analytics Dashboard",
    template: "%s | Crypto Analytics Dashboard",
  },
  description:
    "Track live crypto market data, top movers, and your watchlist.",
  openGraph: {
    title: "Crypto Analytics Dashboard",
    description: "Track live crypto market data, top movers, and your watchlist.",
    type: "website",
  },
};

export const viewport = {
  colorScheme: "dark light",
  themeColor: "#0b0e14",
  viewportFit: "cover",
};

const themeScript = `
  (function () {
    try {
      const raw = localStorage.getItem("crypto-dashboard:app-state");
      if (!raw) return;
      const stored = JSON.parse(raw);
      const theme = stored?.state?.theme ?? stored?.theme;
      if (theme === "light" || theme === "dark") {
        document.documentElement.dataset.theme = theme;
      }
    } catch {}
  })();
`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${inter.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-[var(--color-bg)] text-[var(--color-text-primary)] font-sans">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
