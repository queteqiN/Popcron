import confetti from 'canvas-confetti';

export const triggerConfetti = (e) => {
  let origin = { x: 0.5, y: 0.5 };
  
  if (e && e.clientX && e.clientY) {
    origin = {
      x: e.clientX / window.innerWidth,
      y: e.clientY / window.innerHeight
    };
  }

  confetti({
    particleCount: 40,
    spread: 45,
    origin: origin,
    colors: ['#F59E0B', '#8B5CF6', '#ffffff'],
    disableForReducedMotion: true
  });
};
