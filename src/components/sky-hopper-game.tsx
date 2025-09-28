"use client";

import { useState, useEffect, useCallback, useRef, memo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

// --- CONSTANTS ---
const GAME_WIDTH = 480;
const GAME_HEIGHT = 640;
const BIRD_WIDTH = 40;
const BIRD_HEIGHT = 30;
const BIRD_LEFT = GAME_WIDTH / 4;
const GRAVITY = 0.6;
const FLAP_STRENGTH = -10;
const PIPE_WIDTH = 70;
const PIPE_GAP = 180;
const PIPE_SPEED = 4;
const PIPE_INTERVAL = 90; // Generate a new pipe every 90 frames

// --- TYPES ---
type PipeType = {
  x: number;
  topHeight: number;
  passed: boolean;
};
type GameState = 'start' | 'playing' | 'gameOver';

// --- STYLED COMPONENTS (Memoized for performance) ---
const Bird = memo(({ position }: { position: number }) => (
  <div
    style={{
      position: 'absolute',
      backgroundColor: 'hsl(var(--primary))',
      width: BIRD_WIDTH,
      height: BIRD_HEIGHT,
      left: BIRD_LEFT,
      top: position,
      borderRadius: '4px',
      border: '3px solid hsl(var(--foreground))',
      transition: 'transform 0.1s ease-out',
    }}
  />
));
Bird.displayName = 'Bird';

const PipeComponent = memo(({ pipe }: { pipe: PipeType }) => (
  <>
    {/* Top Pipe */}
    <div
      style={{
        position: 'absolute',
        backgroundColor: 'hsl(var(--accent))',
        width: PIPE_WIDTH,
        height: pipe.topHeight,
        left: pipe.x,
        top: 0,
        border: '3px solid hsl(var(--foreground))',
        borderRadius: '8px',
      }}
    />
    {/* Bottom Pipe */}
    <div
      style={{
        position: 'absolute',
        backgroundColor: 'hsl(var(--accent))',
        width: PIPE_WIDTH,
        height: GAME_HEIGHT - pipe.topHeight - PIPE_GAP,
        left: pipe.x,
        top: pipe.topHeight + PIPE_GAP,
        border: '3px solid hsl(var(--foreground))',
        borderRadius: '8px',
      }}
    />
  </>
));
PipeComponent.displayName = 'Pipe';

// --- MAIN GAME COMPONENT ---
export default function SkyHopperGame() {
  const [gameState, setGameState] = useState<GameState>('start');
  const [birdPosition, setBirdPosition] = useState(GAME_HEIGHT / 2);
  const [birdVelocity, setBirdVelocity] = useState(0);
  const [pipes, setPipes] = useState<PipeType[]>([]);
  const [score, setScore] = useState(0);
  const loopCounter = useRef(0);

  const resetGame = useCallback(() => {
    setGameState('playing');
    setBirdPosition(GAME_HEIGHT / 2);
    setBirdVelocity(0);
    setPipes([]);
    setScore(0);
    loopCounter.current = 0;
  }, []);

  const handleFlap = useCallback(() => {
    setBirdVelocity(FLAP_STRENGTH);
  }, []);

  // Game Loop
  useEffect(() => {
    let gameLoopId: number;

    if (gameState === 'playing') {
      gameLoopId = requestAnimationFrame(() => {
        // Bird physics
        const newVelocity = birdVelocity + GRAVITY;
        const newPosition = birdPosition + newVelocity;

        // Pipe logic
        loopCounter.current += 1;
        let newPipes = pipes.map(pipe => ({ ...pipe, x: pipe.x - PIPE_SPEED }));

        // Scoring
        const pipeToScore = newPipes.find(p => !p.passed && p.x + PIPE_WIDTH < BIRD_LEFT);
        if (pipeToScore) {
          pipeToScore.passed = true;
          setScore(prevScore => prevScore + 1);
        }

        // Add new pipes
        if (loopCounter.current % PIPE_INTERVAL === 0) {
          const minTopHeight = 60;
          const maxTopHeight = GAME_HEIGHT - PIPE_GAP - 60;
          const topHeight = Math.floor(Math.random() * (maxTopHeight - minTopHeight + 1) + minTopHeight);
          newPipes.push({ x: GAME_WIDTH, topHeight, passed: false });
        }
        
        // Remove off-screen pipes
        newPipes = newPipes.filter(pipe => pipe.x > -PIPE_WIDTH);
        
        // Update state
        setBirdVelocity(newVelocity);
        setBirdPosition(newPosition);
        setPipes(newPipes);

        // Collision detection
        // 1. Ground/Sky collision
        if (newPosition <= 0 || newPosition >= GAME_HEIGHT - BIRD_HEIGHT) {
          setGameState('gameOver');
        }

        // 2. Pipe collision
        for (const pipe of pipes) {
          const birdRight = BIRD_LEFT + BIRD_WIDTH;
          const pipeRight = pipe.x + PIPE_WIDTH;

          const isHorizontallyColliding = birdRight > pipe.x && BIRD_LEFT < pipeRight;
          const isVerticallyColliding = newPosition < pipe.topHeight || newPosition + BIRD_HEIGHT > pipe.topHeight + PIPE_GAP;

          if (isHorizontallyColliding && isVerticallyColliding) {
            setGameState('gameOver');
            return;
          }
        }
      });
    }
    return () => {
      cancelAnimationFrame(gameLoopId);
    };
  }, [gameState, birdPosition, birdVelocity, pipes]);

  const handleUserAction = useCallback(() => {
    if (gameState === 'playing') {
      handleFlap();
    } else {
      resetGame();
    }
  }, [gameState, handleFlap, resetGame]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        handleUserAction();
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleUserAction]);

  return (
    <div
      className="relative overflow-hidden bg-background font-headline select-none cursor-pointer shadow-lg"
      style={{
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
        border: '2px solid hsl(var(--border))',
        borderRadius: 'var(--radius)',
      }}
      onClick={handleUserAction}
      role="button"
      tabIndex={0}
      aria-label="Game Area"
    >
      {gameState !== 'start' && <Bird position={birdPosition} />}
      {pipes.map((pipe, index) => (
        <PipeComponent key={index} pipe={pipe} />
      ))}
      
      {gameState === 'playing' && (
        <div className="absolute top-8 left-1/2 z-10 -translate-x-1/2 text-6xl font-bold text-white" style={{ textShadow: '3px 3px 6px hsla(var(--foreground), 0.5)' }}>
          {score}
        </div>
      )}

      {gameState === 'start' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <Card className="text-center animate-in fade-in zoom-in-95">
            <CardHeader>
              <CardTitle className="text-4xl">Get Ready!</CardTitle>
              <CardDescription>Click or Press Space to Flap</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={resetGame} size="lg">Start Game</Button>
            </CardContent>
          </Card>
        </div>
      )}

      {gameState === 'gameOver' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <Card className="text-center animate-in fade-in zoom-in-95">
            <CardHeader>
              <CardTitle className="text-4xl">Game Over</CardTitle>
              <CardDescription>You scored</CardDescription>
              <p className="text-7xl font-bold text-primary">{score}</p>
            </CardHeader>
            <CardContent>
              <Button onClick={resetGame} size="lg" variant="destructive">Restart</Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
