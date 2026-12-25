import React, { useEffect, useRef, useState } from 'react';
import { Gamepad2, RotateCcw, WifiOff } from 'lucide-react';
import { retroAudio } from './retro-os';

const SNAKES: Record<number, number> = {
  98: 79,
  95: 75,
  92: 73,
  87: 36,
  64: 60,
  62: 19,
  54: 34,
  17: 7,
};

const LADDERS: Record<number, number> = {
  4: 14,
  9: 31,
  21: 42,
  28: 84,
  51: 67,
  71: 91,
  80: 99,
};

function getCellCoords(num: number): { row: number; col: number } {
  const zeroIdx = num - 1;
  const rowFromBottom = Math.floor(zeroIdx / 10);
  const row = 9 - rowFromBottom;
  const rawCol = zeroIdx % 10;
  const col = rowFromBottom % 2 === 0 ? rawCol : 9 - rawCol;
  return { row, col };
}

function getBoardCellNumber(row: number, col: number): number {
  const rowFromBottom = 9 - row;
  const base = rowFromBottom * 10;
  return rowFromBottom % 2 === 0 ? base + col + 1 : base + (9 - col) + 1;
}

function DinoRunnerGame({ isOffline }: { isOffline: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem('haris-dino-highscore') || '0');
    } catch {
      return 0;
    }
  });
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  const stateRef = useRef({
    dinoY: 0,
    dinoVy: 0,
    ducking: false,
    obstacles: [] as { x: number; w: number; h: number; yOffset: number }[],
    speed: 4.5,
    score: 0,
    running: false,
    gameOver: false,
    frame: 0,
  });

  const startOrJump = () => {
    const s = stateRef.current;
    if (!s.running || s.gameOver) {
      s.dinoY = 0;
      s.dinoVy = 0;
      s.obstacles = [];
      s.speed = 4.6;
      s.score = 0;
      s.gameOver = false;
      s.running = true;
      setScore(0);
      setGameOver(false);
      setStarted(true);
      retroAudio.windowOpen();
      return;
    }
    if (s.dinoY === 0) {
      s.dinoVy = -10.8;
      retroAudio.click();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        startOrJump();
      } else if (e.code === 'ArrowDown') {
        stateRef.current.ducking = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown') {
        stateRef.current.ducking = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const groundY = 148;
    const dinoX = 46;

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const s = stateRef.current;
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#f7f7f2';
      ctx.fillRect(0, 0, w, h);

      // Ground line
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      if (s.running && !s.gameOver) {
        s.frame++;
        s.speed = Math.min(9.5, 4.6 + s.score * 0.004);
        s.dinoVy += 0.58;
        s.dinoY = Math.min(0, s.dinoY + s.dinoVy);
        if (s.dinoY === 0) s.dinoVy = 0;

        // Spawn cacti or pterodactyl
        const lastObs = s.obstacles[s.obstacles.length - 1];
        if (!lastObs || w - lastObs.x > 170 + Math.random() * 140) {
          const isBird = s.score > 120 && Math.random() > 0.72;
          s.obstacles.push({
            x: w + 20,
            w: isBird ? 24 : 14 + Math.floor(Math.random() * 12),
            h: isBird ? 14 : 24 + Math.floor(Math.random() * 18),
            yOffset: isBird ? -26 : 0,
          });
        }

        const dinoW = s.ducking ? 28 : 22;
        const dinoH = s.ducking ? 18 : 30;
        const dinoTop = groundY - dinoH + s.dinoY;

        for (let i = s.obstacles.length - 1; i >= 0; i--) {
          const obs = s.obstacles[i];
          obs.x -= s.speed;
          const obsTop = groundY - obs.h + obs.yOffset;
          if (
            dinoX + dinoW - 4 > obs.x + 2 &&
            dinoX + 4 < obs.x + obs.w - 2 &&
            dinoTop + dinoH - 3 > obsTop + 2 &&
            dinoTop + 3 < obsTop + obs.h
          ) {
            s.gameOver = true;
            s.running = false;
            setGameOver(true);
            retroAudio.error();
            setHighScore((prev) => {
              const best = Math.max(prev, Math.floor(s.score));
              try {
                window.localStorage.setItem('haris-dino-highscore', String(best));
              } catch {}
              return best;
            });
          }
          if (obs.x + obs.w < -10) s.obstacles.splice(i, 1);
        }

        if (s.frame % 4 === 0 && !s.gameOver) {
          s.score += 1;
          setScore(s.score);
        }
      }

      // Draw Obstacles
      s.obstacles.forEach((obs) => {
        ctx.fillStyle = '#111111';
        ctx.fillRect(obs.x, groundY - obs.h + obs.yOffset, obs.w, obs.h);
        if (obs.yOffset === 0) {
          ctx.fillStyle = '#61bb46';
          ctx.fillRect(obs.x + 2, groundY - obs.h + 2, obs.w - 4, obs.h - 4);
        }
      });

      // Draw Pixel Dino
      const dW = s.ducking ? 28 : 22;
      const dH = s.ducking ? 18 : 30;
      const dTop = groundY - dH + s.dinoY;
      ctx.fillStyle = '#111111';
      ctx.fillRect(dinoX, dTop, dW, dH - 4);
      // Eye
      ctx.fillStyle = '#d8ee57';
      ctx.fillRect(dinoX + dW - 7, dTop + 4, 4, 4);
      // Legs
      const legOffset = s.running && Math.floor(s.frame / 6) % 2 === 0 ? 4 : 0;
      ctx.fillStyle = '#111111';
      ctx.fillRect(dinoX + 3, dTop + dH - 4, 5, 4 - (legOffset ? 2 : 0));
      ctx.fillRect(dinoX + 12, dTop + dH - 4, 5, 4 - (legOffset ? 0 : 2));
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="space-y-3 font-mono">
      {isOffline && (
        <div className="flex items-center gap-2 rounded border-2 border-black bg-[#ff5938] px-3 py-1.5 text-xs font-bold text-white">
          <WifiOff size={14} />
          <span>No Internet Detected — Classic Chrome Dino Mode Active!</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded border-2 border-black bg-[#f4f4f0] px-3 py-2 text-xs font-bold">
        <span>SCORE: {String(score).padStart(5, '0')}</span>
        <span className="rounded bg-black px-2 py-0.5 text-[#d8ee57]">
          HI: {String(highScore).padStart(5, '0')}
        </span>
      </div>

      <div
        onClick={startOrJump}
        className="relative overflow-hidden rounded border-2 border-black bg-[#f7f7f2] shadow-[4px_4px_0px_#000] cursor-pointer"
      >
        <canvas ref={canvasRef} width={520} height={180} className="w-full h-auto block" />
        {(!started || gameOver) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 p-3 text-center text-white">
            <p className="text-sm font-bold uppercase tracking-wider text-[#d8ee57]">
              {gameOver ? 'GAME OVER' : 'CHROME DINO RUNNER'}
            </p>
            <p className="mt-1 text-[11px]">Tap screen or press SPACE / ↑ to Jump</p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                startOrJump();
              }}
              className="mt-2.5 flex items-center gap-1 rounded border-2 border-black bg-[#d8ee57] px-3 py-1 text-xs font-bold text-black hover:bg-white cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>{gameOver ? 'Play Again' : 'Start Run'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[10px] font-semibold text-black/70">
        <span>Controls: SPACE / ↑ Jump · ↓ Duck · Tap Canvas</span>
        <button
          type="button"
          onMouseDown={() => (stateRef.current.ducking = true)}
          onMouseUp={() => (stateRef.current.ducking = false)}
          onTouchStart={() => (stateRef.current.ducking = true)}
          onTouchEnd={() => (stateRef.current.ducking = false)}
          className="rounded border border-black bg-white px-2.5 py-1 text-[10px] font-bold text-black hover:bg-black hover:text-white cursor-pointer"
        >
          Hold to Duck ↓
        </button>
      </div>
    </div>
  );
}

function SnakesAndLaddersGame() {
  const [p1Pos, setP1Pos] = useState(1);
  const [cpuPos, setCpuPos] = useState(1);
  const [turn, setTurn] = useState<'p1' | 'cpu'>('p1');
  const [dice, setDice] = useState<number | null>(null);
  const [status, setStatus] = useState('Your turn! Roll the dice.');
  const [winner, setWinner] = useState<'You' | 'Macintosh CPU' | null>(null);
  const [wins, setWins] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem('haris-snakes-wins') || '0');
    } catch {
      return 0;
    }
  });

  const applyMove = (current: number, roll: number, who: 'You' | 'Macintosh CPU'): { next: number; note: string } => {
    if (current + roll > 100) {
      return { next: current, note: `${who} rolled ${roll} — needs exact roll to reach 100.` };
    }
    let next = current + roll;
    let note = `${who} rolled ${roll} → ${next}`;
    if (LADDERS[next]) {
      const dest = LADDERS[next];
      note = `${who} rolled ${roll} → Ladder! Climbed ${next} ↑ ${dest}`;
      next = dest;
      retroAudio.windowOpen();
    } else if (SNAKES[next]) {
      const dest = SNAKES[next];
      note = `${who} rolled ${roll} → Snake! Slid ${next} ↓ ${dest}`;
      next = dest;
      retroAudio.error();
    } else {
      retroAudio.click();
    }
    return { next, note };
  };

  const rollDice = () => {
    if (winner || turn !== 'p1') return;
    const roll = Math.floor(Math.random() * 6) + 1;
    setDice(roll);
    const { next, note } = applyMove(p1Pos, roll, 'You');
    setP1Pos(next);
    if (next === 100) {
      setWinner('You');
      setStatus('🏆 You reached 100 and beat Macintosh CPU!');
      setWins((w) => {
        const updated = w + 1;
        try {
          window.localStorage.setItem('haris-snakes-wins', String(updated));
        } catch {}
        return updated;
      });
      return;
    }
    setStatus(note);
    setTurn('cpu');

    window.setTimeout(() => {
      const cpuRoll = Math.floor(Math.random() * 6) + 1;
      setDice(cpuRoll);
      setCpuPos((prevCpu) => {
        const res = applyMove(prevCpu, cpuRoll, 'Macintosh CPU');
        if (res.next === 100) {
          setWinner('Macintosh CPU');
          setStatus('🤖 Macintosh CPU reached 100!');
        } else {
          setStatus(`${res.note} · Your turn!`);
          setTurn('p1');
        }
        return res.next;
      });
    }, 650);
  };

  const resetGame = () => {
    retroAudio.click();
    setP1Pos(1);
    setCpuPos(1);
    setTurn('p1');
    setDice(null);
    setWinner(null);
    setStatus('Your turn! Roll the dice.');
  };

  const p1Coord = getCellCoords(p1Pos);
  const cpuCoord = getCellCoords(cpuPos);

  return (
    <div className="space-y-3 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border-2 border-black bg-[#f4f4f0] px-3 py-2 text-xs font-bold">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#3b62d1] border border-black" /> You: {p1Pos}
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#e03a3e] border border-black" /> CPU: {cpuPos}
          </span>
        </div>
        <span className="rounded bg-black px-2 py-0.5 text-[#d8ee57]">WINS: {wins}</span>
      </div>

      {/* 10x10 Snakes & Ladders Board */}
      <div className="relative mx-auto aspect-square w-full max-w-[340px] border-2 border-black bg-white shadow-[4px_4px_0px_#000]">
        <div className="grid h-full w-full grid-cols-10 grid-rows-10">
          {Array.from({ length: 100 }, (_, i) => {
            const row = Math.floor(i / 10);
            const col = i % 10;
            const num = getBoardCellNumber(row, col);
            const hasLadder = Boolean(LADDERS[num]);
            const hasSnake = Boolean(SNAKES[num]);
            return (
              <div
                key={num}
                className={`relative flex items-center justify-center border border-black/15 text-[8px] sm:text-[9px] font-bold ${
                  num === 100
                    ? 'bg-[#d8ee57] text-black'
                    : hasLadder
                    ? 'bg-emerald-100 text-emerald-900'
                    : hasSnake
                    ? 'bg-rose-100 text-rose-900'
                    : (row + col) % 2 === 0
                    ? 'bg-[#fafaf6] text-black/70'
                    : 'bg-[#efefea] text-black/70'
                }`}
              >
                <span>{num}</span>
                {hasLadder && <span className="absolute bottom-0 right-0.5 text-[7px]">🪜</span>}
                {hasSnake && <span className="absolute bottom-0 right-0.5 text-[7px]">🐍</span>}
              </div>
            );
          })}
        </div>

        {/* Player Tokens */}
        <div
          style={{
            left: `${p1Coord.col * 10 + 2.5}%`,
            top: `${p1Coord.row * 10 + 2.5}%`,
          }}
          className="pointer-events-none absolute h-[5%] w-[5%] rounded-full border-2 border-black bg-[#3b62d1] transition-all duration-300 shadow-sm"
        />
        <div
          style={{
            left: `${cpuCoord.col * 10 + 4.5}%`,
            top: `${cpuCoord.row * 10 + 4.5}%`,
          }}
          className="pointer-events-none absolute h-[5%] w-[5%] rounded-full border-2 border-black bg-[#e03a3e] transition-all duration-300 shadow-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded border-2 border-black bg-white p-2.5 text-[11px] font-semibold">
        <span className="flex-1">{status}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={rollDice}
            disabled={Boolean(winner) || turn !== 'p1'}
            className="mac-button rounded border-2 border-black bg-[#d8ee57] px-3 py-1 text-xs font-bold text-black hover:bg-black hover:text-[#d8ee57] disabled:opacity-50 cursor-pointer"
          >
            🎲 {dice ? `Roll (${dice})` : 'Roll Dice'}
          </button>
          <button
            type="button"
            onClick={resetGame}
            className="mac-button rounded border border-black bg-[#f0f0f0] px-2.5 py-1 text-xs font-bold text-black hover:bg-black hover:text-white cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}

export function RetroGamesArcade({
  initialTab = 'dino',
  isOffline = false,
}: {
  initialTab?: 'dino' | 'snakes';
  isOffline?: boolean;
}) {
  const [tab, setTab] = useState<'dino' | 'snakes'>(initialTab);

  useEffect(() => {
    if (isOffline) setTab('dino');
  }, [isOffline]);

  return (
    <div className="space-y-4 text-[#111111]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/80 bg-white/80 text-slate-900 shadow-sm">
            <Gamepad2 size={18} />
          </div>
          <div>
            <h2 className="font-bold text-base uppercase tracking-tight text-slate-900">Arcade</h2>
            <p className="font-mono text-[10px] font-semibold text-slate-600">
              High scores &amp; wins saved automatically to localStorage
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setTab('dino');
            }}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
              tab === 'dino'
                ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                : 'border-slate-900/10 bg-white/75 text-slate-800 hover:bg-white'
            }`}
          >
            🦖 Dino Runner
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setTab('snakes');
            }}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
              tab === 'snakes'
                ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                : 'border-slate-900/10 bg-white/75 text-slate-800 hover:bg-white'
            }`}
          >
            🐍 Snakes &amp; Ladders
          </button>
        </div>
      </div>

      {tab === 'dino' ? <DinoRunnerGame isOffline={isOffline} /> : <SnakesAndLaddersGame />}
    </div>
  );
}
