import React, { useEffect, useRef } from 'react';

const FallingNumbers: React.FC = () => {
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

    const columnWidth = 20;
    const columns = Math.floor(width / columnWidth);
    
    // State for each column
    const drops: { y: number; speed: number; length: number; opacity: number }[] = [];

    for (let i = 0; i < columns; i++) {
      drops[i] = {
        y: Math.random() * -height,
        speed: Math.random() * 5 + 2,
        length: Math.random() * 50 + 10, // Length of the trail in blocks
        opacity: Math.random() * 0.5 + 0.1
      };
    }

    const draw = () => {
      // Clear with transparency for trail effect? 
      // Actually for this specific "tech" look, crisp clear + manual trails might be better,
      // or just standard clearRect if we draw long trails.
      // Let's try standard clear to avoid muddiness, and draw long gradients.
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < drops.length; i++) {
        const drop = drops[i];
        const x = i * columnWidth;

        // Draw the trail
        const gradient = ctx.createLinearGradient(x, drop.y, x, drop.y - drop.length * 10);
        gradient.addColorStop(0, `rgba(6, 182, 212, ${drop.opacity})`); // Cyan tip
        gradient.addColorStop(1, 'rgba(6, 182, 212, 0)'); // Fade out

        ctx.fillStyle = gradient;
        ctx.fillRect(x, drop.y - drop.length * 10, columnWidth - 2, drop.length * 10);

        // Draw the "head" block
        ctx.fillStyle = `rgba(200, 255, 255, ${drop.opacity + 0.2})`;
        ctx.fillRect(x, drop.y, columnWidth - 2, 10); // Block height 10

        // Move
        drop.y += drop.speed;

        // Reset
        if (drop.y - drop.length * 10 > height) {
          drop.y = Math.random() * -100;
          drop.speed = Math.random() * 5 + 2;
          drop.length = Math.random() * 50 + 10;
          drop.opacity = Math.random() * 0.5 + 0.1;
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
      className="fixed inset-0 z-0 pointer-events-none mix-blend-screen"
    />
  );
};

export default FallingNumbers;
