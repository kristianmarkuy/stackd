import "./globals.css";

export const metadata = {
  title: "PADULAY · Open play",
  icons: { icon: "/assets/mark.svg" },
};
export const viewport = { themeColor: "#F7F5EF", viewportFit: "cover" };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
