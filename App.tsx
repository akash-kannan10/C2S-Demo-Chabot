import React from 'react';
import { AssistantWidget } from './components/AssistantWidget';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-100 relative">
      {/* 
        This is a visual placeholder for the Clean2Shine website 
        to demonstrate how the widget overlays on the actual site.
      */}
      <header className="bg-white shadow-sm p-4">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#00A99D] rounded-full"></div>
            <span className="text-xl font-bold text-gray-800">Clean<span className="text-[#00A99D]">2</span>Shine</span>
          </div>
          <nav className="hidden md:flex gap-6 text-sm font-medium text-gray-600">
            <a href="#" className="hover:text-[#00A99D]">Home</a>
            <a href="#" className="hover:text-[#00A99D]">Services</a>
            <a href="#" className="hover:text-[#00A99D]">About Us</a>
            <a href="#" className="hover:text-[#00A99D]">Contact</a>
          </nav>
        </div>
      </header>

      <main className="container mx-auto p-8 mt-10">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-800">
            Professional Cleaning Services <br />
            <span className="text-[#00A99D]">For Your Home & Office</span>
          </h1>
          <p className="text-gray-600 text-lg">
            Experience the joy of a spotless environment with our expert deep cleaning solutions.
            Reliable, efficient, and affordable.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 text-left">
            {[
              { title: "Home Deep Cleaning", desc: "Complete top-to-bottom cleaning." },
              { title: "Sofa & Carpet", desc: "Shampooing and stain removal." },
              { title: "Kitchen Cleaning", desc: "Oil and grease removal specialists." }
            ].map((service, idx) => (
              <div key={idx} className="bg-white p-6 rounded-xl shadow-md border-t-4 border-[#00A99D]">
                <h3 className="font-bold text-lg text-gray-800 mb-2">{service.title}</h3>
                <p className="text-gray-500 text-sm">{service.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* The Actual Widget */}
      <AssistantWidget />
    </div>
  );
};

export default App;