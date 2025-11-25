import React from "react";
import { Routes, Route } from "react-router-dom";
import Login from "./compoenents/Login";
import './index.css';
import InterfaceDoc from "./compoenents/InterfaceDoc";
import InterfaceRec from "./compoenents/InterfaceRec";
import Layout from "./compoenents/Layout";
import Profile from "./compoenents/Profile";

function App() {
  return (
    <Routes>
      {/* Login route without Layout */}
      <Route path="/" element={<Login/>} />

      {/* Routes wrapped with Layout */}
      <Route path="/home1" element={
        <Layout>
          <InterfaceDoc />
        </Layout>
      } />
      <Route path="/home2" element={
        <Layout>
          <InterfaceRec />
        </Layout>
      } />

      <Route path="/patient/:id" element={
        <Layout>
          <Profile />
        </Layout>
      } />
    </Routes>
  );
}

export default App;
