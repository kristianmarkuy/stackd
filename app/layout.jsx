import "./globals.css";
import { AppearanceProvider } from "../components/Appearance";
import { initializeAppearance } from "../lib/appearance";

export const metadata = {
  title: "PADULAY · Open play",
  icons: { icon: "/assets/mark.svg" },
};
export const viewport = { themeColor: "#F4F4F5", viewportFit: "cover" };
export default function Layout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: initializeAppearance }} /></head>
      <body><AppearanceProvider>{children}</AppearanceProvider></body>
    </html>
  );
}
