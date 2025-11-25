import React from "react";

import Navbar from "./Navbar";

const Layout = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-[#ffffff]">
    <Navbar />
    <main className="flex-1">
      {children}
    </main>
  </div>
);

export default Layout;