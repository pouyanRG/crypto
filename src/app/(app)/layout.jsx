import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import MobileTabBar from "../../components/layout/MobileTabBar";

export default function AppLayout({ children }) {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header />
      <main
        id="main-content"
        className="app-content mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8"
      >
        {children}
      </main>
      <Footer />
      <MobileTabBar />
    </div>
  );
}
