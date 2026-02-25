import React, { useEffect, useRef } from 'react';

const SpaceBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const stars: { x: number; y: number; z: number }[] = [];
    const numStars = 800;
    const speed = 2; // Speed of stars

    // Initialize stars
    for (let i = 0; i < numStars; i++) {
      stars.push({
        x: Math.random() * width - width / 2,
        y: Math.random() * height - height / 2,
        z: Math.random() * width,
      });
    }

    const draw = () => {
      // Clear screen with a slight fade for trails (optional, but solid black is better for crisp stars)
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // Center of screen
      const cx = width / 2;
      const cy = height / 2;

      for (let i = 0; i < numStars; i++) {
        const star = stars[i];

        // Move star closer
        star.z -= speed;

        // Reset star if it passes the screen
        if (star.z <= 0) {
          star.x = Math.random() * width - width / 2;
          star.y = Math.random() * height - height / 2;
          star.z = width;
        }

        // Project 3D coordinates to 2D
        const x = (star.x / star.z) * width + cx;
        const y = (star.y / star.z) * height + cy;

        // Calculate size based on distance
        const size = (1 - star.z / width) * 3;
        
        // Calculate brightness based on distance
        const brightness = Math.floor((1 - star.z / width) * 255);
        
        // Draw star
        if (x >= 0 && x < width && y >= 0 && y < height) {
          ctx.fillStyle = `rgb(${brightness}, ${brightness}, ${brightness})`;
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      requestAnimationFrame(draw);
    };

    const animationId = requestAnimationFrame(draw);

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none bg-black"
    />
  );
};

export default SpaceBackground;
