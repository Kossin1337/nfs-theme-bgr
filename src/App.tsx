import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";

/* components */
import About from "./components/about/About";
import Contact from "./components/contact/Contact";
import Credits from "./components/credits/Credits";
import Fleet from "./components/fleet/Fleet";
import Footer from "./components/footer/Footer";
import Main from "./components/main/Main";
import Navigation from "./components/navigation/Navigation";
import Offer from "./components/offer/Offer";
import Showroom from "./components/showroom/Showroom";
import Steps from "./components/steps/Steps";
import { type Car, SHOWROOM } from "./data/fleet";
import { scrollToSection } from "./utils/scroll";
import { dismissSplash } from "./utils/splash";

import "./App.scss";

const Home = () => {
  const [car, setCar] = useState<Car>(() => SHOWROOM[0]);

  const viewIn3D = useCallback((next: Car) => {
    setCar(next);
    scrollToSection("showroom");
  }, []);

  return (
    <main className="content">
      <h1 className="visually-hidden">BGR Garage - sports, luxury and off-road car rental</h1>
      <Main />
      <Showroom car={car} onSelect={setCar} />
      <Fleet onView={viewIn3D} />
      <Offer />
      <Steps />
      <About />
    </main>
  );
};

const App = () => {
  const { pathname, hash, key } = useLocation();

  // `key` changes on every click, so re-clicking the current link scrolls again.
  useEffect(() => {
    if (hash) scrollToSection(hash.slice(1));
    else window.scrollTo({ top: 0, behavior: pathname === "/" && key !== "default" ? "smooth" : "auto" });
  }, [pathname, hash, key]);

  // The first screen is in the page: the loading screen may go once its fonts and photo are in too.
  useEffect(dismissSplash, []);

  return (
    <div className="application">
      <Navigation />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/contact"
          element={
            <main className="content">
              <Contact />
            </main>
          }
        />
        <Route path="/credits" element={<Credits />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </div>
  );
};

export default App;
