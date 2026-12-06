import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SupportChatbot from "../components/SupportChatbot";

const Layout = () => {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Navbar stays fixed at the top and only renders once */}
      <Navbar />

      {/* The main content area changes based on the URL */}
      <main className="flex-grow">
        <Outlet /> 
      </main>

      {/* Footer stays at the bottom and only renders once */}
      <Footer />

      {/* Global 24/7 AI Support Chat Widget */}
      <SupportChatbot />
    </div>
  );
};

export default Layout;