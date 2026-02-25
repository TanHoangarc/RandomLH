import React from 'react';

const TechBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      {/* Deep Blue Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#000814] via-[#001845] to-[#000814]" />

      {/* Perspective Grid Floor */}
      <div 
        className="absolute bottom-0 left-[-50%] right-[-50%] h-[50vh] opacity-30"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(6, 182, 212, 0.3) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(6, 182, 212, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
          transform: 'perspective(500px) rotateX(60deg) translateY(0)',
          transformOrigin: 'bottom center',
          maskImage: 'linear-gradient(to top, black, transparent)'
        }}
      />

      {/* Ceiling Grid (Optional, subtle) */}
      <div 
        className="absolute top-0 left-[-50%] right-[-50%] h-[30vh] opacity-10"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(6, 182, 212, 0.3) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(6, 182, 212, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          transform: 'perspective(500px) rotateX(-60deg) translateY(0)',
          transformOrigin: 'top center',
          maskImage: 'linear-gradient(to bottom, black, transparent)'
        }}
      />

      {/* Tech Elements / Crosshairs */}
      <div className="absolute top-10 left-10 w-8 h-8 border-t-2 border-l-2 border-cyan-500/50" />
      <div className="absolute top-10 right-10 w-8 h-8 border-t-2 border-r-2 border-cyan-500/50" />
      <div className="absolute bottom-10 left-10 w-8 h-8 border-b-2 border-l-2 border-cyan-500/50" />
      <div className="absolute bottom-10 right-10 w-8 h-8 border-b-2 border-r-2 border-cyan-500/50" />

      {/* Random connecting lines/dots (simulated with SVG) */}
      <svg className="absolute inset-0 w-full h-full opacity-20">
        <line x1="0" y1="20%" x2="100%" y2="20%" stroke="#06b6d4" strokeWidth="1" strokeDasharray="5,5" />
        <line x1="0" y1="80%" x2="100%" y2="80%" stroke="#06b6d4" strokeWidth="1" strokeDasharray="10,10" />
        <circle cx="10%" cy="20%" r="3" fill="#06b6d4" />
        <circle cx="90%" cy="80%" r="3" fill="#06b6d4" />
      </svg>
      
      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#000000_100%)] opacity-60" />
    </div>
  );
};

export default TechBackground;
