import React from "react";

import Header from "@/components/Header";
import Footer from "@/components/Footer";

import Hero from "@/components/Hero";
import About from "@/components/About";
import CafeWorkspace from "@/components/CafeWorkspace";
import Chefs from "@/components/Chefs";

const SECTIONS = [
  { id: "hero", Component: Hero },
  { id: "about", Component: About },
  { id: "menu", Component: CafeWorkspace },
  { id: "chefs", Component: Chefs },
];

const HomePage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      {SECTIONS.map(({ id, Component }) => (
        <section key={id} id={id}>
          <Component />
        </section>
      ))}

      <Footer />
    </div>
  );
};

export default HomePage;
