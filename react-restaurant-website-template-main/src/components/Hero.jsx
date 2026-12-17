import { Button } from "@/components/ui/button";

// Configurable constants for section targets
const MENU_SECTION_ID = "#menu";
const CONTACT_SECTION_ID = "#contact";

const Hero = () => {
  // Smooth scroll to a target section
  const scrollToSection = (href) => {
    if (!href || href === "#") return;
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-950 via-stone-900 to-amber-950/60 overflow-hidden"
    >
      {/* Subtle ambient glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(217,119,6,0.16),transparent_60%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/65" />

      {/* Content Container */}
      <div className="relative z-10 text-center max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1
          data-aos="fade-up"
          data-aos-delay="100"
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-playfair font-bold text-white mb-6 leading-tight"
        >
          Welcome to <span className="text-primary">Chamisse Cafe</span>
        </h1>

        <p
          data-aos="fade-up"
          data-aos-delay="500"
          className="text-lg sm:text-xl md:text-2xl text-gray-200 mb-8 max-w-2xl mx-auto leading-relaxed"
        >
          Where culinary artistry meets exceptional hospitality. Experience the
          finest flavors crafted with passion and precision.
        </p>

        {/* Call-to-action buttons */}
        <div
          data-aos="fade-up"
          data-aos-delay="1000"
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <Button
            size="lg"
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-lg font-semibold transition-all duration-300 transform hover:scale-105 cursor-pointer"
            onClick={() => scrollToSection(MENU_SECTION_ID)}
          >
            Explore Menu
          </Button>

          <Button
            variant="outline"
            size="lg"
            className="border-white text-white hover:bg-white hover:text-black px-8 py-3 text-lg font-semibold transition-all duration-300 transform hover:scale-105 cursor-pointer"
            onClick={() => scrollToSection(CONTACT_SECTION_ID)}
          >
            Make Reservation
          </Button>
        </div>
      </div>

      {/* Scroll indicator to encourage downward navigation */}
      <div
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
        data-aos="fade-up"
        data-aos-delay="1500"
      >
        <div className="w-6 h-10 border-2 border-white rounded-full flex justify-center">
          <div className="w-1 h-3 bg-white rounded-full mt-2 animate-pulse" />
        </div>
      </div>
    </section>
  );
};

export default Hero;
