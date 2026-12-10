import localFont from "next/font/local";
import Providers from "./providers";
import "../styles/tokens.css";
import "./globals.css";

/* Self-hosted so builds do not depend on reaching fonts.googleapis.com. */
const inter = localFont({
  src: [
    { path: "../../public/fonts/inter-latin-400.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/inter-latin-500.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/inter-latin-600.woff2", weight: "600", style: "normal" },
    { path: "../../public/fonts/inter-latin-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [
    { path: "../../public/fonts/jetbrains-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/jetbrains-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/jetbrains-mono-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
});

const spaceGrotesk = localFont({
  src: [
    { path: "../../public/fonts/space-grotesk-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/space-grotesk-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/space-grotesk-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../public/fonts/space-grotesk-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-display",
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
