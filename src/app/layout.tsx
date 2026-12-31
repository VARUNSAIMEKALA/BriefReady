import "@fontsource-variable/cormorant-garamond/index.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/bodoni-moda/index.css";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/inter/index.css";
import "@/frontend/styles/globals.css";
import { Toaster } from "sonner";
export const metadata = {
  title: "BriefReady — Every project starts with a conversation",
  description:
    "Turn client conversations into a project brief you can both approve.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        {children}
        <Toaster richColors />
      </body>
    </html>
  );
}
