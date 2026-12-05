import Header from "./components/Header";
import Hero from "./components/Hero";
import PoolStrip from "./components/PoolStrip";
import HowItWorks from "./components/HowItWorks";
import Pplns from "./components/Pplns";
import Fees from "./components/Fees";
import Governance from "./components/Governance";
import Quickstart from "./components/Quickstart";
import Footer from "./components/Footer";
import Auth from "./components/Auth";
import Dashboard from "./components/Dashboard";

export default function App() {
  const path = window.location.pathname.replace(/\/$/, "");
  if (path === "/login" || path === "/signup") {
    return <Auth mode={path === "/signup" ? "signup" : "login"} />;
  }
  if (path === "/dashboard") {
    return <Dashboard />;
  }
  return (
    <div className="page">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <PoolStrip />
        <HowItWorks />
        <Pplns />
        <Fees />
        <Governance />
        <Quickstart />
      </main>
      <Footer />
    </div>
  );
}
