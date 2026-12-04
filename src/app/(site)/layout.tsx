import Footer from "@/components/Footer";
import { Skyline } from "@/components/Kochi";
import Nav from "@/components/Nav";

/** Shell shared by the home page and the inner pages (speakers, team, badge, FAQ). */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Nav />
      <main id="main">{children}</main>
      <Skyline />
      <Footer />
    </>
  );
}
