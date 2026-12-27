import { AboutSection } from "@/components/AboutSection";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/HeroSection";
import { HoursSection } from "@/components/HoursSection";
import { Navbar } from "@/components/Navbar";
import { NewsSection } from "@/components/NewsSection";
import { ServicesSection } from "@/components/ServicesSection";
import { ThemeSection } from "@/components/ThemeSection";
import { getVerifiedSessionUser } from "@/lib/auth";
import { getPublishedNewsPosts } from "@/lib/news";
import { getPublicServices } from "@/lib/services";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [sessionUser, newsResult, services] = await Promise.all([
    getVerifiedSessionUser(),
    getPublishedNewsPosts(),
    getPublicServices(),
  ]);

  return (
    <>
      <Navbar
        sessionUser={
          sessionUser
            ? {
                name: sessionUser.name,
                email: sessionUser.email,
                roleName: sessionUser.roleName,
              }
            : null
        }
      />
      <main id="konten-utama">
        <HeroSection />
        <AboutSection />
        <ServicesSection services={services} />
        <HoursSection />
        <NewsSection posts={newsResult.posts} source={newsResult.source} />
        <ContactSection />
        <ThemeSection />
      </main>
      <Footer />
    </>
  );
}
