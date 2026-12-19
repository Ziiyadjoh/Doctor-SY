import React from 'react'

const Card = ({ title, count, description, color, buttonText, onButtonClick}) => {
  return (
   <div className={`flex-1 bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transition duration-300`}>
      <h2 className={`text-2xl font-bold mb-2 ${color}`}>{title}</h2>
      <p className="text-black text-lg mb-4">{description}</p>
      <div className="text-4xl text-[#147d78] font-extrabold">{count}</div>
       <button 
        onClick={onButtonClick} 
        className="mt-6 bg-[#eaf5f3] text-[#147d78] font-bold px-5 py-2 rounded-lg hover:bg-[#d7eeeb] transition"
      >
        {buttonText}
      </button>
    </div>
  )
}

export default Card