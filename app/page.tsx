'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Undo2, RotateCcw, Play, Info, X } from 'lucide-react';

const COLORS = [
  '#ef4444', // red
  '#3b82f6', // blue
  '#eab308', // yellow
  '#22c55e', // green
  '#a855f7', // purple
  '#f97316', // orange
  '#ec4899', // pink
  '#14b8a6', // teal
];

function generateLevel(level: number) {
  const numColors = Math.min(level + 1, COLORS.length);
  const numTubes = numColors + 2;
  const colorsToUse = COLORS.slice(0, numColors);
  
  let tubes: string[][] = [];
  for (let i = 0; i < numColors; i++) {
    tubes.push([colorsToUse[i], colorsToUse[i], colorsToUse[i], colorsToUse[i]]);
  }
  for (let i = 0; i < 2; i++) {
    tubes.push([]);
  }
  
  const numShuffles = level * 50 + 50;
  
  for (let i = 0; i < numShuffles; i++) {
    const validSources = [];
    for (let j = 0; j < numTubes; j++) {
      if (tubes[j].length === 1) {
        validSources.push(j);
      } else if (tubes[j].length >= 2) {
        const top1 = tubes[j][tubes[j].length - 1];
        const top2 = tubes[j][tubes[j].length - 2];
        if (top1 === top2) {
          validSources.push(j);
        }
      }
    }
    
    if (validSources.length === 0) break;
    
    const srcIdx = validSources[Math.floor(Math.random() * validSources.length)];
    
    const validDests = [];
    for (let j = 0; j < numTubes; j++) {
      if (j !== srcIdx && tubes[j].length < 4) {
        validDests.push(j);
      }
    }
    
    if (validDests.length === 0) continue;
    
    const destIdx = validDests[Math.floor(Math.random() * validDests.length)];
    
    const color = tubes[srcIdx].pop()!;
    tubes[destIdx].push(color);
  }
  
  return tubes;
}

export default function WaterSortGame() {
  const [gameState, setGameState] = useState<'splash' | 'playing' | 'won'>('splash');
  const [level, setLevel] = useState(1);
  const [tubes, setTubes] = useState<string[][]>([]);
  const [history, setHistory] = useState<string[][][]>([]);
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const initLevel = useCallback((lvl: number) => {
    const newTubes = generateLevel(lvl);
    setTubes(newTubes);
    setHistory([JSON.parse(JSON.stringify(newTubes))]);
    setSelectedTube(null);
    setShowConfetti(false);
  }, []);

  const startGame = () => {
    initLevel(level);
    setGameState('playing');
  };

  const nextLevel = () => {
    const nextLvl = level + 1;
    setLevel(nextLvl);
    initLevel(nextLvl);
    setGameState('playing');
  };

  const restartLevel = () => {
    if (history.length > 0) {
      setTubes(JSON.parse(JSON.stringify(history[0])));
      setHistory([JSON.parse(JSON.stringify(history[0]))]);
      setSelectedTube(null);
    }
  };

  const undo = () => {
    if (history.length > 1) {
      const newHistory = [...history];
      newHistory.pop(); // remove current state
      setTubes(JSON.parse(JSON.stringify(newHistory[newHistory.length - 1])));
      setHistory(newHistory);
      setSelectedTube(null);
    }
  };

  const checkWin = (currentTubes: string[][]) => {
    return currentTubes.every(tube => 
      tube.length === 0 || (tube.length === 4 && tube.every(c => c === tube[0]))
    );
  };

  const handleTubeClick = (idx: number) => {
    if (gameState !== 'playing') return;

    if (selectedTube === null) {
      if (tubes[idx].length > 0) {
        const isComplete = tubes[idx].length === 4 && tubes[idx].every(c => c === tubes[idx][0]);
        if (!isComplete) {
          setSelectedTube(idx);
        }
      }
    } else {
      if (selectedTube === idx) {
        setSelectedTube(null);
        return;
      }

      const srcTube = [...tubes[selectedTube]];
      const destTube = [...tubes[idx]];

      if (srcTube.length === 0 || destTube.length === 4) {
        setSelectedTube(null);
        return;
      }

      const colorToMove = srcTube[srcTube.length - 1];

      if (destTube.length > 0 && destTube[destTube.length - 1] !== colorToMove) {
        if (tubes[idx].length > 0) {
          setSelectedTube(idx);
        } else {
          setSelectedTube(null);
        }
        return;
      }

      let count = 0;
      for (let i = srcTube.length - 1; i >= 0; i--) {
        if (srcTube[i] === colorToMove) count++;
        else break;
      }

      const spaceLeft = 4 - destTube.length;
      const amountToMove = Math.min(count, spaceLeft);

      for (let i = 0; i < amountToMove; i++) {
        destTube.push(srcTube.pop()!);
      }

      const newTubes = [...tubes];
      newTubes[selectedTube] = srcTube;
      newTubes[idx] = destTube;

      setTubes(newTubes);
      setHistory([...history, JSON.parse(JSON.stringify(newTubes))]);
      setSelectedTube(null);

      if (checkWin(newTubes)) {
        setGameState('won');
        setShowConfetti(true);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex flex-col items-center justify-center font-sans overflow-hidden relative">
      
      {/* Splash Screen */}
      <AnimatePresence>
        {gameState === 'splash' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 flex items-center justify-center z-50"
          >
            <div className="bg-white/40 backdrop-blur-xl border border-white/50 shadow-2xl rounded-3xl p-12 text-center max-w-md w-full mx-4 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
              <h1 className="text-5xl font-extrabold text-gray-800 tracking-tighter mb-2 drop-shadow-sm relative z-10">
                OYUNMABEDİ
              </h1>
              <p className="text-lg font-medium text-gray-600 mb-8 tracking-wide relative z-10">
                oyunmabedi.netlify.app
              </p>

              <div className="text-left bg-white/50 p-5 rounded-2xl mb-8 text-sm text-gray-700 space-y-3 relative z-10 shadow-inner border border-white/60">
                <p className="font-bold text-base text-indigo-900 border-b border-indigo-100 pb-2">Nasıl Oynanır?</p>
                <ul className="list-disc pl-5 space-y-1.5 font-medium">
                  <li>Amacın her tüpte sadece <strong>tek bir renk</strong> biriktirmek.</li>
                  <li>Sıvıyı seçmek için bir tüpe, dökmek için hedef tüpe tıkla.</li>
                  <li>Sadece <strong>aynı renkteki</strong> sıvıların üzerine veya <strong>boş</strong> tüplere döküm yapabilirsin.</li>
                </ul>
              </div>
              
              <button 
                onClick={startGame}
                className="group relative overflow-hidden px-8 py-4 rounded-2xl bg-white/60 hover:bg-white/80 transition-all duration-300 text-gray-800 font-bold text-xl shadow-sm hover:shadow-lg flex items-center justify-center mx-auto gap-2"
              >
                <span className="relative z-10">Zihni Boşalt (Oyna)</span>
                <Play className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform" />
                
                {/* CSS Wave Effect */}
                <div className="absolute inset-0 -translate-x-full group-hover:animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent z-0" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Screen */}
      <AnimatePresence>
        {gameState !== 'splash' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-4xl mx-auto p-4 flex flex-col items-center h-full min-h-screen py-12"
          >
            {/* Header */}
            <div className="w-full flex items-center justify-between mb-16 px-4">
              <div className="text-2xl font-bold text-gray-700 bg-white/40 px-6 py-2 rounded-full backdrop-blur-md shadow-sm border border-white/50">
                Seviye {level}
              </div>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowInfo(true)}
                  className="p-3 rounded-full bg-white/40 hover:bg-white/60 transition-all shadow-sm backdrop-blur-md border border-white/50 text-indigo-600"
                  title="Nasıl Oynanır?"
                >
                  <Info className="w-6 h-6" />
                </button>
                <button 
                  onClick={undo}
                  disabled={history.length <= 1 || gameState === 'won'}
                  className="p-3 rounded-full bg-white/40 hover:bg-white/60 disabled:opacity-50 disabled:hover:bg-white/40 transition-all shadow-sm backdrop-blur-md border border-white/50 text-gray-700"
                  title="Geri Al"
                >
                  <Undo2 className="w-6 h-6" />
                </button>
                <button 
                  onClick={restartLevel}
                  disabled={gameState === 'won'}
                  className="p-3 rounded-full bg-white/40 hover:bg-white/60 disabled:opacity-50 disabled:hover:bg-white/40 transition-all shadow-sm backdrop-blur-md border border-white/50 text-gray-700"
                  title="Yeniden Başlat"
                >
                  <RotateCcw className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Tubes Grid */}
            <div className="relative w-full max-w-3xl flex justify-center">
              <div className="flex flex-wrap justify-center gap-6 md:gap-10 relative z-10 pb-4">
                {tubes.map((tube, idx) => (
                  <div 
                    key={idx}
                    onClick={() => handleTubeClick(idx)}
                    className={`
                      relative w-14 sm:w-16 h-48 sm:h-56 rounded-b-full rounded-t-lg border-4 border-white/60 bg-white/20 backdrop-blur-md shadow-inner cursor-pointer flex flex-col justify-end overflow-hidden transition-all duration-300
                      ${selectedTube === idx ? 'transform -translate-y-6 shadow-2xl border-white ring-4 ring-white/30' : 'hover:-translate-y-2 hover:shadow-lg'}
                    `}
                  >
                    {/* Glass highlight effect */}
                    <div className="absolute inset-0 w-1/3 bg-gradient-to-r from-white/40 to-transparent z-10 pointer-events-none rounded-b-full" />
                    
                    {/* Liquid Slots (Top to Bottom: 3, 2, 1, 0) */}
                    {[3, 2, 1, 0].map(slotIdx => {
                      const color = tube[slotIdx];
                      return (
                        <div 
                          key={slotIdx}
                          className="w-full transition-all duration-500 ease-in-out relative"
                          style={{ 
                            height: color ? '25%' : '0%', 
                            backgroundColor: color || 'transparent',
                          }}
                        >
                          {/* Subtle top reflection for each liquid block */}
                          {color && (
                            <div className="absolute top-0 left-0 right-0 h-1 bg-white/20" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              {/* Shelf */}
              <div className="absolute bottom-0 left-0 right-0 h-4 bg-white/30 rounded-full shadow-md backdrop-blur-sm border border-white/40" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info Modal */}
      <AnimatePresence>
        {showInfo && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl max-w-md w-full relative border border-white"
            >
              <button 
                onClick={() => setShowInfo(false)} 
                className="absolute top-5 right-5 text-gray-400 hover:text-gray-800 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              <h3 className="text-2xl font-extrabold mb-6 text-indigo-900">Nasıl Oynanır?</h3>
              <ul className="list-disc pl-5 space-y-3 text-gray-700 font-medium">
                <li>Amacın her tüpte sadece <strong>tek bir renk</strong> biriktirmek.</li>
                <li>Sıvıyı seçmek için bir tüpe, dökmek için hedef tüpe tıkla.</li>
                <li>Sadece <strong>aynı renkteki</strong> sıvıların üzerine veya <strong>boş</strong> tüplere döküm yapabilirsin.</li>
                <li>Her tüp en fazla <strong>4 birim</strong> sıvı alır.</li>
                <li>Takılırsan <strong>Geri Al</strong> veya <strong>Yeniden Başlat</strong> butonlarını kullanabilirsin.</li>
              </ul>
              <button 
                onClick={() => setShowInfo(false)} 
                className="mt-8 w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl font-bold text-lg shadow-md hover:shadow-lg transition-all"
              >
                Anladım, Devam Et
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Win Popup */}
      <AnimatePresence>
        {gameState === 'won' && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="absolute z-50 flex flex-col items-center bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white"
          >
            <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-600 mb-4">
              Başarılı!
            </h2>
            <p className="text-gray-600 mb-8 font-medium">Harika bir iş çıkardın.</p>
            <button 
              onClick={nextLevel}
              className="px-8 py-3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold text-lg shadow-lg hover:shadow-xl hover:scale-105 transition-all"
            >
              Sonraki Seviye
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confetti Particles */}
      {showConfetti && <Confetti />}
    </div>
  );
}

function Confetti() {
  const [particles, setParticles] = useState<{
    id: number, 
    x: number, 
    color: string, 
    delay: number,
    scale: number,
    targetXOffset: number,
    targetRotate: number,
    duration: number
  }[]>([]);

  useEffect(() => {
    const colors = ['#ef4444', '#3b82f6', '#eab308', '#22c55e', '#a855f7'];
    const newParticles = Array.from({ length: 80 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, // vw
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 0.5,
      scale: Math.random() + 0.5,
      targetXOffset: Math.random() * 40 - 20,
      targetRotate: Math.random() * 720,
      duration: 2 + Math.random() * 2
    }));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setParticles(newParticles);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
      {particles.map(p => (
        <motion.div
          key={p.id}
          initial={{ top: '100%', left: `${p.x}vw`, opacity: 1, scale: p.scale }}
          animate={{ 
            top: '-10%', 
            left: `${p.x + p.targetXOffset}vw`,
            opacity: 0,
            rotate: p.targetRotate 
          }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeOut" }}
          className="absolute w-3 h-3 rounded-sm"
          style={{ backgroundColor: p.color }}
        />
      ))}
    </div>
  );
}
