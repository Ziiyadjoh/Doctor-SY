import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email === "admin1" && password === "1234") {
      navigate("/home1");
    } else if (email === "admin2" && password === "4567") {
      navigate("/home2");
    } else {
      setError("Identifiants invalides. Veuillez réessayer.");
    }
  };

  return (
<div className="relative bg-[#f3ebe5] flex min-h-screen items-center justify-center" style={{ backgroundImage: `url('${process.env.PUBLIC_URL}/bg2.jpg')`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }}>      <div className="bg-white backdrop-blur-lg shadow-2xl rounded-2xl p-10 w-full max-w-md z-10 mt-24">
        {/* Logo */}
        <div className="flex flex-col items-center justify-center">
        <img src={process.env.PUBLIC_URL + "/logo.svg"} alt="Logo" height="100" width="200" className=" w-[200px] pt-0 mb-0 mt-0" />          <p className="text-[#907965] text-center  mt-0">
            Connectez-vous pour continuer
          </p>
        </div>

        {/* Form */}
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="text"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="exemple@email.com"
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#907965] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#907965] focus:outline-none"
            />
            {error && (
              <p className="text-red-500 text-sm mt-2">{error}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#907965] hover:bg-[#735a44] text-white font-semibold transition-all"
          >
            Se connecter
          </button>
        </form>
      </div>
      
    </div>
  );
}
