import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { retroAudio } from './retro-os';
import { kanyeStrongerPlayer } from '@/lib/kanye-stronger-8bit';
import { runRoomSentinelAction } from '@/lib/sibling-agents';

export type RoomAction =
  | { type: 'enter-os'; windowId?: string }
  | { type: 'exit-os' }
  | { type: 'toggle-power' }
  | { type: 'toggle-floppy' }
  | { type: 'mouse-click' }
  | { type: 'next-channel' }
  | { type: 'prev-channel' }
  | { type: 'toggle-bgm' }
  | { type: 'toggle-tv-play' };

export interface CrtScreenBounds {
  left: number;
  top: number;
  width: number;
  height: number;
  matrix3d?: string;
}

/**
 * Computes an exact CSS matrix3d() homography mapping a (0,0)-(w,h) DOM box
 * onto 4 projected 2D screen-space corners [topLeft, topRight, botLeft, botRight].
 */
function computeMatrix3d(
  w: number,
  h: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number]
): string {
  const src: [number, number][] = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ];
  const dst = [p0, p1, p2, p3];
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  // Solve 8x8 system via Gaussian elimination with partial pivoting
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let row = col + 1; row < 8; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
    }
    [A[col], A[pivot]] = [A[pivot], A[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    const div = A[col][col] || 1e-12;
    for (let j = col; j < 8; j++) A[col][j] /= div;
    b[col] /= div;
    for (let row = 0; row < 8; row++) {
      if (row === col) continue;
      const factor = A[row][col];
      for (let j = col; j < 8; j++) A[row][j] -= factor * A[col][j];
      b[row] -= factor * b[col];
    }
  }
  const [h0, h1, h2, h3, h4, h5, h6, h7] = b;
  // Column-major 4x4 CSS matrix3d
  return `matrix3d(${h0},${h3},0,${h6},${h1},${h4},0,${h7},0,0,1,0,${h2},${h5},0,1)`;
}

export const TV_CHANNELS = [
  { id: 0, code: 'CH-01', title: 'CHANNEL 01', sub: 'STUDIO TV', videoId: 'LLVzrG0JpNY' },
  { id: 1, code: 'CH-02', title: 'CHANNEL 02', sub: 'STUDIO TV', videoId: 'v9w9mQx7MN4' },
  { id: 2, code: 'CH-03', title: 'CHANNEL 03', sub: 'STUDIO TV', videoId: 'Gcg__eDktgY' },
  { id: 3, code: 'CH-04', title: 'CHANNEL 04', sub: 'STUDIO TV', videoId: 'prmmCg5bKxA' },
  { id: 4, code: 'CH-05', title: 'CHANNEL 05', sub: 'STUDIO TV', videoId: 'DUT5rEU6pqM' },
  { id: 5, code: 'CH-06', title: 'CHANNEL 06', sub: 'STUDIO TV', videoId: 'nmnjL26OBcY' },
  { id: 6, code: 'CH-07', title: 'CHANNEL 07', sub: 'STUDIO TV', videoId: 'YVkUvmDQ3HY' },
  { id: 7, code: 'CH-08', title: 'CHANNEL 08', sub: 'STUDIO TV', videoId: 'KV2ssT8lzj8' },
  { id: 8, code: 'CH-09', title: 'CHANNEL 09', sub: 'STUDIO TV', videoId: 'E58qLXBfLrs' },
  { id: 9, code: 'CH-10', title: 'CHANNEL 10', sub: 'STUDIO TV', videoId: 'r_0JjYUe5jo' },
  { id: 10, code: 'CH-11', title: 'CHANNEL 11', sub: 'STUDIO TV', videoId: 'XbGs_qK2PQA' },
  { id: 11, code: 'CH-12', title: 'CHANNEL 12', sub: 'STUDIO TV', videoId: 'iUFlb4YYYKo' },
  { id: 12, code: 'CH-13', title: 'CHANNEL 13', sub: 'STUDIO TV', videoId: 'SD4yRDY9mek' },
  { id: 13, code: 'CH-14', title: 'CHANNEL 14', sub: 'STUDIO TV', videoId: 'B5YNiCfWC3A' },
  { id: 14, code: 'CH-15', title: 'CHANNEL 15', sub: 'STUDIO TV', videoId: 'CdqEe3k1ohc' },
  { id: 15, code: 'CH-16', title: 'CHANNEL 16', sub: 'STUDIO TV', videoId: '8MmW_GOFS8I' },
  { id: 16, code: 'CH-17', title: 'CHANNEL 17', sub: 'STUDIO TV', videoId: 'dW2MmuA1nI4' },
  { id: 17, code: 'CH-18', title: 'CHANNEL 18', sub: 'STUDIO TV', videoId: 'AlP95HVyVnw' },
  { id: 18, code: 'CH-19', title: 'CHANNEL 19', sub: 'STUDIO TV', videoId: 'CCF1_jI8Prk' },
  { id: 19, code: 'CH-20', title: 'CHANNEL 20', sub: 'STUDIO TV', videoId: '34Na4j8AVgA' },
  { id: 20, code: 'CH-21', title: 'CHANNEL 21', sub: 'STUDIO TV', videoId: 'QxVFsqgKiSs' },
  { id: 21, code: 'CH-22', title: 'CHANNEL 22', sub: 'STUDIO TV', videoId: '5qm8PH4xAss' },
  { id: 22, code: 'CH-23', title: 'CHANNEL 23', sub: 'STUDIO TV', videoId: 'UDApZhXTpH8' },
  { id: 23, code: 'CH-24', title: 'CHANNEL 24', sub: 'STUDIO TV', videoId: 'tfSS1e3kYeo' },
  { id: 24, code: 'CH-25', title: 'CHANNEL 25', sub: 'STUDIO TV', videoId: '2LegcNVM_nM' },
  { id: 25, code: 'CH-26', title: 'CHANNEL 26', sub: 'STUDIO TV', videoId: 'LkIS4DpRPHY' },
  { id: 26, code: 'CH-27', title: 'CHANNEL 27', sub: 'STUDIO TV', videoId: '5EpyN_6dqyk' },
  { id: 27, code: 'CH-28', title: 'CHANNEL 28', sub: 'STUDIO TV', videoId: '1XqIWr_WqM4' },
  { id: 28, code: 'CH-29', title: 'CHANNEL 29', sub: 'STUDIO TV', videoId: 'nfs8NYg7yQM' },
  { id: 29, code: 'CH-30', title: 'CHANNEL 30', sub: 'STUDIO TV', videoId: 'xnP7qKxwzjg' },
  { id: 30, code: 'CH-31', title: 'CHANNEL 31', sub: 'STUDIO TV', videoId: 'sQEgklEwhSo' },
  { id: 31, code: 'CH-32', title: 'CHANNEL 32', sub: 'STUDIO TV', videoId: '0KSOMA3QBU0' },
  { id: 32, code: 'CH-33', title: 'CHANNEL 33', sub: 'STUDIO TV', videoId: '2fDzCWNS3ig' },
  { id: 33, code: 'CH-34', title: 'CHANNEL 34', sub: 'STUDIO TV', videoId: '8zHWTsdnC7A' },
  { id: 34, code: 'CH-35', title: 'CHANNEL 35', sub: 'STUDIO TV', videoId: 'Tpcpl44bIbY' },
  { id: 35, code: 'CH-36', title: 'CHANNEL 36', sub: 'STUDIO TV', videoId: 'wfTC2o05OEw' },
  { id: 36, code: 'CH-37', title: 'CHANNEL 37', sub: 'STUDIO TV', videoId: '5NPBIwQyPWE' },
  { id: 37, code: 'CH-38', title: 'CHANNEL 38', sub: 'STUDIO TV', videoId: 'Bg59q4puhmg' },
  { id: 38, code: 'CH-39', title: 'CHANNEL 39', sub: 'STUDIO TV', videoId: 'kffacxfA7G4' },
  { id: 39, code: 'CH-40', title: 'CHANNEL 40', sub: 'STUDIO TV', videoId: 'hN5duQfLd4o' },
  { id: 40, code: 'CH-41', title: 'CHANNEL 41', sub: 'STUDIO TV', videoId: 'QqzXvvdk3bQ' },
  { id: 41, code: 'CH-42', title: 'CHANNEL 42', sub: 'STUDIO TV', videoId: '8ekJMC8OtGU' },
  { id: 42, code: 'CH-43', title: 'CHANNEL 43', sub: 'STUDIO TV', videoId: 'HBMy-y2wb4I' },
  { id: 43, code: 'CH-44', title: 'CHANNEL 44', sub: 'STUDIO TV', videoId: 'diW6jXhLE0E' },
  { id: 44, code: 'CH-45', title: 'CHANNEL 45', sub: 'STUDIO TV', videoId: 'weU76DGHKU0' },
  { id: 45, code: 'CH-46', title: 'CHANNEL 46', sub: 'STUDIO TV', videoId: '-r4Xcns47YA' },
  { id: 46, code: 'CH-47', title: 'CHANNEL 47', sub: 'STUDIO TV', videoId: 'SsKT0s5J8ko' },
] as const;

interface MacintoshRoom3DProps {
  active: boolean;
  focusedOnMac: boolean;
  powerOn: boolean;
  floppyInserted: boolean;
  tvChannel: number;
  bgmPlaying: boolean;
  crtEnabled: boolean;
  onAction: (action: RoomAction) => void;
  onCrtBoundsChange?: (bounds: CrtScreenBounds | null) => void;
  onCrtReadyChange?: (ready: boolean) => void;
  onLoadProgress?: (pct: number) => void;
  tvOverlayRef?: React.RefObject<HTMLDivElement | null>;
  activeWindowTitle?: string;
  felixEnabled?: boolean;
}

interface HotspotScreenPos {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  accent?: boolean;
}

type PosterTheme = 'manga' | 'hiphop' | 'walkman' | 'amp' | 'phone' | 'games' | 'desk-sticker';

function createThemedPosterTexture(theme: PosterTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  const drawBorder = (bg: string, border = '#111111') => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 680);
    ctx.strokeStyle = border;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 660);
  };

  if (theme === 'manga') {
    drawBorder('#f7f4eb');
    ctx.save();
    ctx.translate(256, 310);
    ctx.strokeStyle = 'rgba(17,17,17,0.18)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 90, Math.sin(a) * 90);
      ctx.lineTo(Math.cos(a) * 340, Math.sin(a) * 340);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#e03a3e';
    ctx.fillRect(32, 32, 448, 92);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(32, 32, 448, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px sans-serif';
    ctx.fillText('MANGA // 90s ERA', 50, 92);

    ctx.fillStyle = '#f5821f';
    ctx.beginPath();
    ctx.arc(256, 305, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#111';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(138, 305);
    ctx.lineTo(374, 305);
    ctx.moveTo(256, 187);
    ctx.lineTo(256, 423);
    ctx.stroke();

    ctx.fillStyle = '#111111';
    ctx.fillRect(32, 465, 448, 120);
    ctx.fillStyle = '#d8ee57';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('SLAM DUNK // VOL.10', 54, 515);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('SHOHOKU · TOKYO · 1993', 54, 558);
  } else if (theme === 'hiphop') {
    drawBorder('#141418');
    ctx.fillStyle = '#d8ee57';
    ctx.fillRect(30, 30, 452, 86);
    ctx.fillStyle = '#111111';
    ctx.font = '900 44px sans-serif';
    ctx.fillText('HIP HOP // BEATS', 48, 90);

    ctx.fillStyle = '#25272e';
    ctx.fillRect(56, 150, 400, 310);
    ctx.strokeStyle = '#d8ee57';
    ctx.lineWidth = 5;
    ctx.strokeRect(56, 150, 400, 310);

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(225, 305, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3c3f4a';
    ctx.lineWidth = 2;
    for (let r = 45; r < 115; r += 14) {
      ctx.beginPath();
      ctx.arc(225, 305, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#e03a3e';
    ctx.beginPath();
    ctx.arc(225, 305, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(225, 305, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d8d8d8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(410, 190);
    ctx.lineTo(360, 340);
    ctx.lineTo(315, 365);
    ctx.stroke();

    const eqColors = ['#61bb46', '#fdb827', '#f5821f', '#e03a3e', '#963d97', '#009ddc'];
    for (let i = 0; i < 12; i++) {
      const h = 35 + ((i * 37) % 85);
      ctx.fillStyle = eqColors[i % eqColors.length];
      ctx.fillRect(42 + i * 36, 610 - h, 26, h);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('STRONGER · 8-BIT MPC MIX', 44, 505);
  } else if (theme === 'walkman') {
    drawBorder('#2b59c3');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(30, 30, 452, 82);
    ctx.fillStyle = '#111111';
    ctx.font = '900 40px sans-serif';
    ctx.fillText('WALKMAN // TPS-L2', 46, 86);

    ctx.fillStyle = '#1a367d';
    ctx.fillRect(116, 155, 280, 360);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(116, 155, 280, 360);

    ctx.fillStyle = '#d9dce3';
    ctx.fillRect(116, 155, 64, 360);
    ctx.strokeRect(116, 155, 64, 360);

    ctx.fillStyle = '#111318';
    ctx.fillRect(210, 215, 145, 210);
    ctx.strokeStyle = '#8fa3c7';
    ctx.lineWidth = 4;
    ctx.strokeRect(210, 215, 145, 210);

    [265, 375].forEach((ry) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(282, ry, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(282, ry, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#f5821f';
    ctx.fillRect(128, 450, 40, 36);
    ctx.fillStyle = '#d8ee57';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('ANALOG SOUND · 1979-Y2K', 56, 585);
  } else if (theme === 'amp') {
    drawBorder('#ece9df');
    ctx.fillStyle = '#111111';
    ctx.fillRect(30, 30, 452, 82);
    ctx.fillStyle = '#d8ee57';
    ctx.font = '900 40px sans-serif';
    ctx.fillText('HI-FI STEREO AMP', 50, 86);

    ctx.fillStyle = '#b9bcc2';
    ctx.fillRect(42, 175, 428, 250);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 175, 428, 250);

    [76, 268].forEach((vx) => {
      ctx.fillStyle = '#ffbe4d';
      ctx.fillRect(vx, 210, 168, 96);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 4;
      ctx.strokeRect(vx, 210, 168, 96);
      ctx.strokeStyle = '#d93829';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(vx + 84, 302);
      ctx.lineTo(vx + 126, 224);
      ctx.stroke();
    });

    [104, 184, 328, 408].forEach((kx, idx) => {
      ctx.fillStyle = '#222428';
      ctx.beginPath();
      ctx.arc(kx, 368, idx === 3 ? 34 : 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(kx, 368);
      ctx.lineTo(kx + 12, 352);
      ctx.stroke();
    });

    ctx.fillStyle = '#111111';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('PURE CLASS-A · +12dB', 74, 515);
    ctx.fillText('BASS / TREBLE / DIRECT', 74, 560);
  } else if (theme === 'phone') {
    drawBorder('#68c796');
    ctx.fillStyle = '#111111';
    ctx.fillRect(30, 30, 452, 82);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px sans-serif';
    ctx.fillText('Y2K MOBILE // 3310', 48, 86);

    ctx.fillStyle = '#262b38';
    ctx.fillRect(156, 150, 200, 390);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(156, 150, 200, 390);

    ctx.fillStyle = '#9cc94b';
    ctx.fillRect(184, 192, 144, 108);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 4;
    ctx.strokeRect(184, 192, 144, 108);
    ctx.fillStyle = '#15220a';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('SNAKE II', 206, 232);
    ctx.fillText('SCORE: 2000', 194, 268);

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#cfd5e0';
        ctx.fillRect(184 + c * 50, 336 + r * 44, 42, 30);
      }
    }

    ctx.fillStyle = '#111111';
    ctx.font = 'bold 25px monospace';
    ctx.fillText('POLYPHONIC RINGTONES', 72, 600);
  } else if (theme === 'games') {
    drawBorder('#e94735');
    ctx.fillStyle = '#d8ee57';
    ctx.fillRect(30, 30, 452, 82);
    ctx.fillStyle = '#111111';
    ctx.font = '900 38px sans-serif';
    ctx.fillText('Y2K VIDEO GAMES', 56, 86);

    ctx.fillStyle = '#dcdad2';
    ctx.fillRect(76, 210, 360, 175);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(76, 210, 360, 175);

    ctx.fillStyle = '#1d1e22';
    ctx.fillRect(132, 260, 26, 78);
    ctx.fillRect(106, 286, 78, 26);

    const btns = [
      { x: 355, y: 262, c: '#3b62d1' },
      { x: 390, y: 296, c: '#e03a3e' },
      { x: 355, y: 330, c: '#61bb46' },
      { x: 320, y: 296, c: '#fdb827' },
    ];
    btns.forEach((b) => {
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('PS1 · DREAMCAST · GBA', 64, 470);
    ctx.fillStyle = '#d8ee57';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('PRESS START // 1999-2002', 64, 520);
  } else {
    // Funny Parody & Fair-Use Disclaimer Poster (Protects HarisTosh & YouTube TV embeds!)
    drawBorder('#f7f4eb');
    ctx.fillStyle = '#e03a3e';
    ctx.fillRect(28, 28, 456, 86);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 456, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px sans-serif';
    ctx.fillText('PARODY // FAIR USE', 46, 85);

    ctx.fillStyle = '#d8ee57';
    ctx.fillRect(36, 140, 440, 145);
    ctx.strokeRect(36, 140, 440, 145);
    ctx.fillStyle = '#111111';
    ctx.font = '900 32px sans-serif';
    ctx.fillText('NOT APPLE! IT IS', 54, 188);
    ctx.fillText('"HARIS-TOSH" 7.5', 54, 232);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('100% PARODY TRIBUTE · NO SUE PLZ', 54, 268);

    ctx.fillStyle = '#111111';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('YOUTUBE TV DISCLAIMER:', 36, 338);
    ctx.font = '20px monospace';
    ctx.fillText('ALL VIDEOS STREAM VIA OFFICIAL', 36, 380);
    ctx.fillText('YOUTUBE EMBED PLAYER ONLY.', 36, 415);
    ctx.fillText('ZERO PIRACY · JUST GOOD VIBES', 36, 450);
    ctx.fillText('IN HARIS\'S ANTI-DESIGN ROOM.', 36, 485);

    ctx.fillStyle = '#3b62d1';
    ctx.fillRect(36, 515, 440, 74);
    ctx.strokeRect(36, 515, 440, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('PLEASE NO COPYRIGHT STRIKE :)', 54, 560);
  }

  ctx.fillStyle = '#111111';
  ctx.fillRect(26, 616, 460, 38);
  ctx.fillStyle = '#d8ee57';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('HARIS.STUDIO // ANTI-DESIGN ROOM', 42, 641);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createBookCoverTexture(
  bg: string,
  fg: string,
  accent: string,
  title: string,
  author: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 360);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 348);

  ctx.fillStyle = accent;
  ctx.fillRect(18, 22, 220, 44);
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(author.toUpperCase(), 26, 50);

  ctx.fillStyle = fg;
  ctx.font = '900 28px sans-serif';
  const words = title.split(' ');
  let y = 128;
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 210) {
      ctx.fillText(line, 20, y);
      line = w;
      y += 34;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 20, y);

  ctx.fillStyle = accent;
  ctx.fillRect(20, 290, 216, 40);
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('HARIS LIBRARY', 30, 316);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCautionSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e8b923';
  ctx.fillRect(0, 0, 256, 420);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 404);

  ctx.fillStyle = '#111111';
  ctx.font = '900 28px sans-serif';
  ctx.fillText('CAUTION', 56, 58);

  // Warning triangle
  ctx.beginPath();
  ctx.moveTo(128, 82);
  ctx.lineTo(188, 182);
  ctx.lineTo(68, 182);
  ctx.closePath();
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.font = '900 54px sans-serif';
  ctx.fillText('!', 118, 168);

  ctx.font = 'bold 18px monospace';
  ctx.fillText('PARODY NOTICE:', 36, 226);
  ctx.font = 'bold 15px monospace';
  ctx.fillText('HARIS-TOSH 7.5', 42, 256);
  ctx.fillText('NOT APPLE INC.', 42, 280);
  ctx.fillText('OFFICIAL YT EMBED', 32, 314);
  ctx.fillText('NO COPYRIGHT', 54, 344);
  ctx.fillText('STRIKE PLZ :)', 50, 368);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTileFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2f0e8';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(0,0,0,0.02)';
  for (let i = 0; i < 600; i++) {
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 3, 3);
  }

  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Draws the 4 animated Anime TV channels on the Wall-Mounted Room TV:
 * 0: Slam Dunk, 1: Golden Boy, 2: Berserk, 3: Benimaru Shinmon (Fire Force)
 */
function drawAnimeTvCanvas(ctx: CanvasRenderingContext2D, channel: number, time: number) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const ch = TV_CHANNELS[channel % TV_CHANNELS.length];

  if (ch.id === 0) {
    // SLAM DUNK: Shohoku #10 Red & Court Speedlines
    ctx.fillStyle = '#1b0b0d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      const x = ((i * 53 + time * 120) % (w + 100)) - 50;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 60, h);
      ctx.stroke();
    }
    // Bouncing animated basketball
    const bx = w * 0.72;
    const by = h * 0.56 - Math.abs(Math.sin(time * 3.8)) * 95;
    ctx.fillStyle = '#f5821f';
    ctx.beginPath();
    ctx.arc(bx, by, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Shohoku #10 Jersey Badge
    ctx.fillStyle = '#d92b2b';
    ctx.fillRect(38, 120, 230, 175);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(38, 120, 230, 175);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px sans-serif';
    ctx.fillText('10', 105, 225);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('SHOHOKU // DUNK', 56, 272);
  } else if (ch.id === 1) {
    // GOLDEN BOY: 90s OVA Neon & Spinning Bicycle Wheel
    ctx.fillStyle = '#171229';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f7d038';
    ctx.fillRect(28, 118, w - 56, 190);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 118, w - 56, 190);

    // Spinning bicycle wheel
    ctx.save();
    ctx.translate(495, 214);
    ctx.rotate(time * 4.5);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#111111';
    ctx.font = '900 40px sans-serif';
    ctx.fillText('GOLDEN BOY', 52, 185);
    ctx.font = 'bold 22px monospace';
    ctx.fillText('"SO EDUCATIONAL!" // 1995', 52, 236);
    ctx.fillStyle = '#e03a3e';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('KINTARO OE · STUDY MODE', 52, 278);
  } else if (ch.id === 2) {
    // BERSERK: Crimson Eclipse Moon & Brand of Sacrifice
    ctx.fillStyle = '#090608';
    ctx.fillRect(0, 0, w, h);
    // Crimson Eclipse
    const pulse = 82 + Math.sin(time * 2.2) * 5;
    ctx.fillStyle = '#b81414';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.56, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090608';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.56, pulse - 18, 0, Math.PI * 2);
    ctx.fill();

    // Brand of Sacrifice
    ctx.strokeStyle = '#ff2a2a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(140, 125);
    ctx.lineTo(140, 295);
    ctx.moveTo(100, 175);
    ctx.lineTo(180, 235);
    ctx.lineTo(100, 265);
    ctx.moveTo(180, 175);
    ctx.lineTo(100, 235);
    ctx.lineTo(180, 265);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px serif';
    ctx.fillText('BERSERK // 1997', 210, 200);
    ctx.fillStyle = '#ff4a4a';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('GUTS · DRAGONSLAYER · ECLIPSE', 210, 240);
  } else {
    // FIRE FORCE: Benimaru Shinmon (Crimson/Blue Flames & Crescent Moon Eye)
    ctx.fillStyle = '#0b101d';
    ctx.fillRect(0, 0, w, h);
    // Animated blue/crimson flames
    for (let i = 0; i < 14; i++) {
      const fx = 30 + i * 44;
      const fh = 55 + Math.abs(Math.sin(time * 5.2 + i * 0.8)) * 110;
      ctx.fillStyle = i % 2 === 0 ? '#e03a3e' : '#38a3ff';
      ctx.fillRect(fx, h - fh, 30, fh);
    }
    // Crescent Moon Eye
    ctx.fillStyle = '#f5e642';
    ctx.beginPath();
    ctx.arc(135, 205, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b101d';
    ctx.beginPath();
    ctx.arc(152, 195, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px sans-serif';
    ctx.fillText('BENIMARU SHINMON', 218, 192);
    ctx.fillStyle = '#38a3ff';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('FIRE FORCE // COMPANY 7', 218, 234);
  }

  // Channel OSD Overlay (Top bar)
  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.fillRect(18, 16, w - 36, 56);
  ctx.strokeStyle = '#d8ee57';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 16, w - 36, 56);
  ctx.fillStyle = '#d8ee57';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`${ch.code} · ${ch.title}`, 34, 51);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText('[USE REMOTE TO SWITCH]', w - 245, 50);

  // CRT scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }
}

// Precomputed deterministic starfield & galactic sky-search points for the pulsar/celestial-sphere screensaver (zero text!)
const STAR_SPECS: { x: number; y: number; r: number; phase: number }[] = Array.from({ length: 72 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233 + 1.3) * 24634.6345;
  return {
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: 0.7 + (i % 5) * 0.32,
    phase: i * 0.73,
  };
});

const PULSAR_SKY_POINTS: { lat: number; lon: number; band: number }[] = Array.from({ length: 140 }, (_, i) => {
  const s1 = Math.sin(i * 45.164 + 0.7) * 18493.29;
  const s2 = Math.sin(i * 93.713 + 2.1) * 31947.57;
  const u = s1 - Math.floor(s1);
  const v = s2 - Math.floor(s2);
  // Concentrate warmly along galactic equator band like the BOINC Einstein@Home sky map
  const isBand = i < 84;
  const lat = isBand ? (u - 0.5) * 0.42 : Math.asin(2 * u - 1);
  const lon = v * Math.PI * 2;
  return { lat, lon, band: isBand ? 1 : 0 };
});

function projectCelestial(
  lat: number,
  lon: number,
  rotY: number,
  tiltX: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number; z: number } {
  const cosLat = Math.cos(lat);
  const x0 = radius * cosLat * Math.sin(lon + rotY);
  const y0 = radius * Math.sin(lat);
  const z0 = radius * cosLat * Math.cos(lon + rotY);
  const cosT = Math.cos(tiltX);
  const sinT = Math.sin(tiltX);
  const y1 = y0 * cosT - z0 * sinT;
  const z1 = y0 * sinT + z0 * cosT;
  return { x: cx + x0, y: cy - y1, z: z1 / Math.max(1, radius) };
}

function drawCrtScreenCanvas(
  ctx: CanvasRenderingContext2D,
  powerLevel: number,
  _floppyInserted: boolean,
  time: number,
  _activeWindowTitle: string,
  focusedMode = false
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  // Solid deep slate backdrop when live OS overlay is active (zero bleed or overlap!)
  if (focusedMode) {
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (powerLevel <= 0.02) {
    ctx.fillStyle = '#020804';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  ctx.save();
  const scaleY = Math.max(0.015, Math.min(1, powerLevel * 1.15));
  const scaleX = powerLevel < 0.35 ? 0.35 + powerLevel * 1.8 : 1;
  ctx.translate(w / 2, h / 2);
  ctx.scale(scaleX, scaleY);
  ctx.translate(-w / 2, -h / 2);

  // Retro Sci-Fi phosphor-green CRT mainframe console backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.05, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#061a0e');
  bg.addColorStop(0.65, '#030d07');
  bg.addColorStop(1, '#010503');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const P_BRIGHT = '#4dff88';
  const P_MID = 'rgba(57, 255, 122, 0.58)';
  const P_DIM = 'rgba(34, 197, 94, 0.24)';
  const pad = Math.round(w * 0.028);
  const gap = Math.round(w * 0.018);

  const drawPanel = (x: number, y: number, pw: number, ph: number, title: string) => {
    ctx.fillStyle = 'rgba(4, 22, 11, 0.65)';
    ctx.fillRect(x, y, pw, ph);
    ctx.strokeStyle = P_MID;
    ctx.lineWidth = Math.max(1.2, w * 0.0014);
    ctx.strokeRect(x, y, pw, ph);

    // Subtle glowing corner ticks
    const tick = Math.min(pw, ph) * 0.08;
    ctx.strokeStyle = P_BRIGHT;
    ctx.lineWidth = Math.max(1.8, w * 0.0022);
    ctx.beginPath();
    ctx.moveTo(x, y + tick); ctx.lineTo(x, y); ctx.lineTo(x + tick, y);
    ctx.moveTo(x + pw - tick, y); ctx.lineTo(x + pw, y); ctx.lineTo(x + pw, y + tick);
    ctx.moveTo(x, y + ph - tick); ctx.lineTo(x, y + ph); ctx.lineTo(x + tick, y + ph);
    ctx.moveTo(x + pw - tick, y + ph); ctx.lineTo(x + pw, y + ph); ctx.lineTo(x + pw, y + ph - tick);
    ctx.stroke();

    // Header strip
    const hh = Math.max(18, ph * 0.105);
    ctx.fillStyle = 'rgba(57, 255, 122, 0.10)';
    ctx.fillRect(x, y, pw, hh);
    ctx.strokeStyle = P_DIM;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + hh);
    ctx.lineTo(x + pw, y + hh);
    ctx.stroke();

    ctx.fillStyle = P_BRIGHT;
    ctx.font = `bold ${Math.max(10, Math.round(hh * 0.56))}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 10, y + hh * 0.52);

    return { ix: x + 8, iy: y + hh + 6, iw: pw - 16, ih: ph - hh - 14 };
  };

  // Top status bar
  const topH = Math.round(h * 0.068);
  ctx.fillStyle = 'rgba(57, 255, 122, 0.08)';
  ctx.fillRect(pad, pad, w - pad * 2, topH);
  ctx.strokeStyle = P_MID;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(pad, pad, w - pad * 2, topH);
  ctx.fillStyle = P_BRIGHT;
  ctx.font = `bold ${Math.max(12, Math.round(topH * 0.48))}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillText('RETRO SCI-FI // MAINFRAME TELEMETRY', pad + 14, pad + topH * 0.52);
  const pulseOn = Math.floor(time * 2.2) % 2 === 0;
  ctx.textAlign = 'right';
  ctx.fillStyle = pulseOn ? P_BRIGHT : 'rgba(77, 255, 136, 0.45)';
  ctx.fillText(`● SYS ONLINE  T+${time.toFixed(1).padStart(6, '0')}s`, w - pad - 14, pad + topH * 0.52);
  ctx.textAlign = 'left';

  // Grid dimensions
  const gridY = pad + topH + gap;
  const gridH = h - gridY - pad;
  const row1H = Math.round(gridH * 0.56);
  const row2Y = gridY + row1H + gap;
  const row2H = gridH - row1H - gap;
  const sideW = Math.round((w - pad * 2 - gap * 2) * 0.255);
  const centerW = w - pad * 2 - gap * 2 - sideW * 2;
  const col1X = pad;
  const col2X = col1X + sideW + gap;
  const col3X = col2X + centerW + gap;

  // ── PANEL 1 (Top-Left): Orbital Radar Sweep ──
  const p1 = drawPanel(col1X, gridY, sideW, row1H, '01 // RADAR');
  const rcx = p1.ix + p1.iw * 0.5;
  const rcy = p1.iy + p1.ih * 0.5;
  const rR = Math.min(p1.iw, p1.ih) * 0.44;
  ctx.strokeStyle = P_DIM;
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(rcx, rcy, (rR * i) / 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(rcx - rR, rcy); ctx.lineTo(rcx + rR, rcy);
  ctx.moveTo(rcx, rcy - rR); ctx.lineTo(rcx, rcy + rR);
  ctx.stroke();

  // Rotating phosphor sweep wedge
  const sweepAng = (time * 1.45) % (Math.PI * 2);
  for (let s = 0; s < 14; s++) {
    const a0 = sweepAng - (s * 0.065);
    const a1 = sweepAng - ((s + 1) * 0.065);
    ctx.fillStyle = `rgba(77, 255, 136, ${(0.24 * (1 - s / 14)).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.arc(rcx, rcy, rR, a1, a0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = P_BRIGHT;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(rcx, rcy);
  ctx.lineTo(rcx + Math.cos(sweepAng) * rR, rcy + Math.sin(sweepAng) * rR);
  ctx.stroke();

  // Radar blips
  const blips = [
    { a: 0.7, d: 0.58 },
    { a: 2.35, d: 0.76 },
    { a: 4.1, d: 0.42 },
    { a: 5.45, d: 0.68 },
  ];
  for (const b of blips) {
    const diff = ((sweepAng - b.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const fade = Math.max(0.18, Math.exp(-diff * 1.2));
    ctx.fillStyle = `rgba(110, 255, 155, ${fade.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rcx + Math.cos(b.a) * rR * b.d, rcy + Math.sin(b.a) * rR * b.d, 3.2 + fade * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── PANEL 2 (Top-Center): 3D Perspective Wireframe Terrain Grid ──
  const p2 = drawPanel(col2X, gridY, centerW, row1H, '02 // VECTOR TERRAIN & HORIZON');
  ctx.save();
  ctx.beginPath();
  ctx.rect(p2.ix, p2.iy, p2.iw, p2.ih);
  ctx.clip();
  const hY = p2.iy + p2.ih * 0.42;
  const vCx = p2.ix + p2.iw * 0.5;

  // Wireframe sun / ringed planet above horizon
  const sunR = Math.min(p2.iw, p2.ih) * 0.22;
  ctx.strokeStyle = P_MID;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(vCx, hY - sunR * 0.25, sunR, Math.PI, 0);
  ctx.stroke();
  for (let l = 1; l <= 4; l++) {
    const yy = hY - sunR * 0.25 - (sunR * l) / 5;
    const hw = Math.sqrt(Math.max(0, sunR * sunR - (yy - (hY - sunR * 0.25)) ** 2));
    ctx.strokeStyle = `rgba(77, 255, 136, ${(0.55 - l * 0.08).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(vCx - hw, yy);
    ctx.lineTo(vCx + hw, yy);
    ctx.stroke();
  }

  // Horizon line
  ctx.strokeStyle = P_BRIGHT;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(p2.ix, hY);
  ctx.lineTo(p2.ix + p2.iw, hY);
  ctx.stroke();

  // Scrolling 3D wireframe terrain mesh
  const cols = 14;
  const rows = 10;
  const scrollZ = (time * 1.6) % 1;
  ctx.lineWidth = 1.1;
  for (let r = 0; r < rows; r++) {
    const zNorm = (r + scrollZ) / rows;
    const persp = Math.pow(zNorm, 1.85);
    const yBase = hY + persp * (p2.iy + p2.ih - hY);
    ctx.strokeStyle = `rgba(77, 255, 136, ${(0.18 + 0.72 * zNorm).toFixed(2)})`;
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) {
      const u = c / cols - 0.5;
      const spread = p2.iw * (0.35 + persp * 1.15);
      const x = vCx + u * spread;
      const ridge =
        Math.abs(u) > 0.16
          ? (Math.sin(c * 1.7 + r * 0.8 + time * 1.1) * 0.5 + 0.5) * 18 * persp * (Math.abs(u) * 2.2)
          : 0;
      const y = yBase - ridge;
      if (c === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let c = 0; c <= cols; c++) {
    const u = c / cols - 0.5;
    ctx.strokeStyle = 'rgba(57, 255, 122, 0.42)';
    ctx.beginPath();
    ctx.moveTo(vCx + u * p2.iw * 0.35, hY);
    ctx.lineTo(vCx + u * p2.iw * 1.5, p2.iy + p2.ih);
    ctx.stroke();
  }
  ctx.restore();

  // ── PANEL 3 (Top-Right): Scrolling Hex Telemetry Stream ──
  const p3 = drawPanel(col3X, gridY, sideW, row1H, '03 // STREAM');
  const lineH = Math.max(14, p3.ih / 11);
  ctx.font = `${Math.max(10, Math.round(lineH * 0.68))}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textBaseline = 'top';
  const scrollLine = Math.floor(time * 5.2);
  for (let i = 0; i < 10; i++) {
    const seed = scrollLine + i * 7;
    const hex = (((seed * 2654435761) >>> 0).toString(16).toUpperCase().padStart(8, '0')).slice(0, 6);
    const val = ((seed * 37) % 99).toString().padStart(2, '0');
    const isHi = i === 9;
    ctx.fillStyle = isHi ? P_BRIGHT : `rgba(77, 255, 136, ${(0.32 + i * 0.06).toFixed(2)})`;
    ctx.fillText(`0x${hex}  [${val}%] ${isHi ? 'LOCK' : 'OK  '}`, p3.ix + 2, p3.iy + i * lineH + 2);
  }

  // ── PANEL 4 (Bottom-Left): Dual Oscilloscope Waveform ──
  const p4 = drawPanel(col1X, row2Y, sideW, row2H, '04 // SCOPE');
  const wCy = p4.iy + p4.ih * 0.5;
  ctx.strokeStyle = P_DIM;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p4.ix, wCy);
  ctx.lineTo(p4.ix + p4.iw, wCy);
  ctx.stroke();

  for (let ch = 0; ch < 2; ch++) {
    ctx.strokeStyle = ch === 0 ? P_BRIGHT : 'rgba(57, 255, 122, 0.5)';
    ctx.lineWidth = ch === 0 ? 2 : 1.3;
    ctx.beginPath();
    const steps = 60;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const xx = p4.ix + f * p4.iw;
      const yy =
        wCy +
        Math.sin(f * Math.PI * (ch === 0 ? 4 : 6) + time * (ch === 0 ? 4.2 : -2.8)) *
          (p4.ih * (ch === 0 ? 0.30 : 0.18)) *
          Math.sin(f * Math.PI);
      if (s === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }

  // ── PANEL 5 (Bottom-Center): Circuit Trace Matrix & Data Packets ──
  const p5 = drawPanel(col2X, row2Y, centerW, row2H, '05 // CIRCUIT BUS');
  const nodes = 6;
  const rowsC = 3;
  for (let ry = 0; ry < rowsC; ry++) {
    const ny = p5.iy + (p5.ih * (ry + 0.5)) / rowsC;
    ctx.strokeStyle = P_DIM;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p5.ix + 8, ny);
    ctx.lineTo(p5.ix + p5.iw - 8, ny);
    ctx.stroke();

    // Moving glowing packet along trace
    const dir = ry % 2 === 0 ? 1 : -1;
    const prog = ((time * (0.45 + ry * 0.14) * dir) % 1 + 1) % 1;
    const px = p5.ix + 12 + prog * (p5.iw - 24);
    ctx.fillStyle = P_BRIGHT;
    ctx.beginPath();
    ctx.arc(px, ny, 4.2, 0, Math.PI * 2);
    ctx.fill();

    for (let nx = 0; nx < nodes; nx++) {
      const xx = p5.ix + 20 + ((p5.iw - 40) * nx) / (nodes - 1);
      ctx.fillStyle = '#041a0d';
      ctx.fillRect(xx - 6, ny - 6, 12, 12);
      ctx.strokeStyle = (nx + ry + Math.floor(time * 3)) % 4 === 0 ? P_BRIGHT : P_MID;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(xx - 6, ny - 6, 12, 12);
    }
  }

  // ── PANEL 6 (Bottom-Right): Reactor Flux Bar Meters ──
  const p6 = drawPanel(col3X, row2Y, sideW, row2H, '06 // FLUX');
  const bars = 10;
  const bw = (p6.iw - (bars - 1) * 4) / bars;
  for (let b = 0; b < bars; b++) {
    const amp = 0.2 + 0.78 * (0.5 + 0.5 * Math.sin(time * (2.6 + (b % 4) * 0.7) + b * 0.9));
    const bh = Math.max(4, Math.round(p6.ih * amp));
    const bx = p6.ix + b * (bw + 4);
    const segCount = Math.max(1, Math.floor(bh / 8));
    for (let sg = 0; sg < segCount; sg++) {
      const sy = p6.iy + p6.ih - (sg + 1) * 8 + 2;
      ctx.fillStyle = sg > segCount - 2 ? '#9effbc' : P_BRIGHT;
      ctx.globalAlpha = 0.45 + 0.55 * (sg / Math.max(1, segCount));
      ctx.fillRect(bx, sy, bw, 5);
    }
  }
  ctx.globalAlpha = 1;

  // Classic Retro Sci-Fi horizontal CRT scanlines & subtle phosphor vignette
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1.5);
  }
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 8, 3, 0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

export function MacintoshRoom3D({
  active,
  focusedOnMac,
  powerOn,
  floppyInserted,
  tvChannel,
  bgmPlaying,
  onAction,
  onCrtBoundsChange,
  onCrtReadyChange,
  onLoadProgress,
  tvOverlayRef,
  activeWindowTitle = 'HarisOS — Portfolio',
  felixEnabled = true,
}: MacintoshRoom3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPart, setHoveredPart] = useState<string | null>(null);
  const [focusedOnRack, setFocusedOnRack] = useState(false);
  const focusedOnRackRef = useRef(false);
  const [rackTier, setRackTier] = useState(0);
  const rackTierRef = useRef(0);
  const rackTierLabels = [
    'All Shelves',
    'Vinyl LPs',
    'Books',
    'Ferrari F40',
  ];
  const [focusedOnDeck, setFocusedOnDeck] = useState(false);
  const focusedOnDeckRef = useRef(false);
  const [focusedOnTv, setFocusedOnTv] = useState(false);
  const focusedOnTvRef = useRef(false);
  const [focusedOnCat, setFocusedOnCat] = useState(false);
  const focusedOnCatRef = useRef(false);
  const [focusedOnBed, setFocusedOnBed] = useState(false);
  const focusedOnBedRef = useRef(false);
  const [focusedOnSofa, setFocusedOnSofa] = useState(false);
  const focusedOnSofaRef = useRef(false);
  const [focusedOnVegeta, setFocusedOnVegeta] = useState(false);
  const focusedOnVegetaRef = useRef(false);
  const [failedGlbCount, setFailedGlbCount] = useState(0);
  const [fpsExpanded, setFpsExpanded] = useState(false);
  const fpsValRef = useRef<HTMLSpanElement | null>(null);
  const fpsMsRef = useRef<HTMLSpanElement | null>(null);
  const fpsPeakRef = useRef<HTMLSpanElement | null>(null);
  const fpsDotRef = useRef<HTMLSpanElement | null>(null);
  const fpsBadgeRef = useRef<HTMLSpanElement | null>(null);
  const [focusedPoster, setFocusedPoster] = useState<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    label: string;
    windowId: string;
  } | null>(null);
  const focusedPosterRef = useRef<typeof focusedPoster>(null);
  useEffect(() => {
    focusedOnRackRef.current = focusedOnRack;
    if (!focusedOnRack) {
      setRackTier(0);
    }
  }, [focusedOnRack]);
  useEffect(() => {
    rackTierRef.current = rackTier;
  }, [rackTier]);
  useEffect(() => {
    focusedOnDeckRef.current = focusedOnDeck;
  }, [focusedOnDeck]);
  useEffect(() => {
    focusedOnTvRef.current = focusedOnTv;
  }, [focusedOnTv]);
  useEffect(() => {
    focusedOnCatRef.current = focusedOnCat;
  }, [focusedOnCat]);
  useEffect(() => {
    focusedOnBedRef.current = focusedOnBed;
  }, [focusedOnBed]);
  useEffect(() => {
    focusedOnSofaRef.current = focusedOnSofa;
  }, [focusedOnSofa]);
  useEffect(() => {
    focusedOnVegetaRef.current = focusedOnVegeta;
  }, [focusedOnVegeta]);
  useEffect(() => {
    focusedPosterRef.current = focusedPoster;
  }, [focusedPoster]);
  useEffect(() => {
    if (focusedOnMac) {
      setFocusedOnRack(false);
      setFocusedOnDeck(false);
      setFocusedOnTv(false);
      setFocusedPoster(null);
    }
  }, [focusedOnMac]);
  const [hotspots, setHotspots] = useState<HotspotScreenPos[]>([]);

  const propsRef = useRef({
    active,
    focusedOnMac,
    powerOn,
    floppyInserted,
    tvChannel,
    bgmPlaying,
    onAction,
    onCrtBoundsChange,
    onCrtReadyChange,
    tvOverlayRef,
    activeWindowTitle,
    felixEnabled,
  });
  propsRef.current = {
    active,
    focusedOnMac,
    powerOn,
    floppyInserted,
    tvChannel,
    bgmPlaying,
    onAction,
    onCrtBoundsChange,
    onCrtReadyChange,
    tvOverlayRef,
    activeWindowTitle,
    felixEnabled,
  };

  const animStateRef = useRef({
    floppyProgress: floppyInserted ? 1 : 0,
    powerProgress: powerOn ? 1 : 0,
    powerSwitchAngle: powerOn ? 0.32 : -0.32,
    mouseClickProgress: 0,
    remoteClickProgress: 0,
    targetMouseX: 0,
    targetMouseZ: 0,
    keyPressPulse: 0,
    activeKeyIdx: -1,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Dedicated synchronous LoadingManager created BEFORE any GLB or texture is requested!
    // Guarantees the loading screen NEVER dismisses until 100% of GLBs, walls, ceiling, posters,
    // books, vinyls, Ferrari F40, sofa, laptop, and gaming chair are fully loaded AND uploaded to GPU.
    let setupComplete = false;
    let allReadyFired = false;
    let lastLoaded = 0;
    let lastTotal = 0;
    let maxPct = 0;
    let gpuReadyTimer: number | null = null;
    const failedAssets = new Set<string>();

    const reportProgress = (loaded: number, total: number) => {
      if (allReadyFired) return;
      lastLoaded = loaded;
      lastTotal = Math.max(lastTotal, total);
      const rawPct = lastTotal > 0 ? Math.round((lastLoaded / lastTotal) * 98) : 0;
      const nextPct = Math.min(98, Math.max(maxPct, rawPct));
      maxPct = nextPct;
      onLoadProgress?.(nextPct);
    };

    const tryFinishLoading = () => {
      if (disposed || !setupComplete || allReadyFired || lastTotal === 0 || lastLoaded < lastTotal) return;
      allReadyFired = true;
      const failedGlbs = Array.from(failedAssets).filter((u) => u.includes('.glb'));
      if (failedAssets.size > 0) {
        console.warn('Some assets failed to load:', Array.from(failedAssets));
      }
      if (failedGlbs.length >= 2) {
        setFailedGlbCount(failedGlbs.length);
      }
      if (gpuReadyTimer !== null) window.clearTimeout(gpuReadyTimer);
      // Room Sentinel (guarded sibling agent): runs automatically on every load/hard-reload
      // Strictly scoped to layout/overlap repair only — zero access to auth, cookies, or visitor data!
      try {
        scene.updateMatrixWorld(true);
        runRoomSentinelAction('fix_sakura_corridor', () => {
          if (Math.abs(sakuraGroup.position.x) < 1.8 && sakuraGroup.position.z > 3.2) {
            sakuraGroup.position.set(-3.68, 0, 4.92);
            return true;
          }
          return false;
        });
        runRoomSentinelAction('fix_desk_spacing', () => {
          const rightDeskSpk = speakerModelSlots.find((s) => s.label.includes('Front-Right Monitor'))?.grp;
          if (!rightDeskSpk) return false;
          const spkBox = new THREE.Box3().setFromObject(rightDeskSpk);
          const vegBox = new THREE.Box3().setFromObject(vegetaSlot);
          if (spkBox.max.x > spkBox.min.x && vegBox.max.x > vegBox.min.x) {
            const minSafeX = spkBox.max.x + 0.06;
            if (vegBox.min.x < minSafeX) {
              const shiftX = minSafeX - vegBox.min.x;
              const maxCenterX = 1.425 - (vegBox.max.x - vegBox.min.x) * 0.5 - 0.02;
              vegetaSlot.position.x = Math.min(maxCenterX, vegetaSlot.position.x + shiftX);
              return true;
            }
          }
          return false;
        });
        runRoomSentinelAction('fix_floor_grounding', () => {
          let adjusted = false;
          for (const obj of [chairGroup, hyenaGroup, sofaGroup, bedGroup, signGroup, sakuraGroup, lanternGroup]) {
            obj.updateMatrixWorld(true);
            const b = new THREE.Box3().setFromObject(obj);
            if (isFinite(b.min.y) && Math.abs(b.min.y) > 0.01 && Math.abs(b.min.y) < 0.35) {
              obj.position.y -= b.min.y;
              adjusted = true;
            }
          }
          return adjusted;
        });
        runRoomSentinelAction('fix_tv_clearance', () => {
          const tvBox = new THREE.Box3().setFromObject(tvGroup);
          if (isFinite(tvBox.max.y) && tvBox.max.y > 4.0) {
            tvGroup.position.y -= tvBox.max.y - 4.0;
            return true;
          }
          return false;
        });
        scene.updateMatrixWorld(true);
      } catch (guardErr) {
        console.warn('[Room Sentinel]', guardErr);
      }
      // Pre-compile shaders & render 4 warm-up frames so every texture/buffer is resident on the GPU
      onLoadProgress?.(99);
      try {
        renderer.compile(scene, camera);
      } catch {
        // Ignore non-fatal precompile warnings on older GPUs
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              onLoadProgress?.(100);
            });
          });
        });
      });
    };

    let disposed = false;
    const retryTimers = new Set<number>();
    const roomLoadingMgr = new THREE.LoadingManager();
    roomLoadingMgr.onStart = (_url, loaded, total) => {
      if (!disposed) reportProgress(loaded, total);
    };
    roomLoadingMgr.onProgress = (_url, loaded, total) => {
      if (!disposed) reportProgress(loaded, total);
    };
    roomLoadingMgr.onError = (url) => {
      failedAssets.add(url);
      console.warn('Asset failed to load:', url);
    };
    roomLoadingMgr.onLoad = () => {
      if (disposed) return;
      // Wait a short beat in case another loader starts synchronously inside an onLoaded callback
      if (gpuReadyTimer !== null) window.clearTimeout(gpuReadyTimer);
      gpuReadyTimer = window.setTimeout(() => {
        tryFinishLoading();
      }, 120);
    };
    const sharedTexLoader = new THREE.TextureLoader(roomLoadingMgr);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c101b');
    scene.fog = new THREE.Fog('#0c101b', 10, 22);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isMobileOrTablet = window.innerWidth <= 1024 || window.matchMedia?.('(pointer: coarse)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileOrTablet ? 1.75 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      40
    );

    const getRoomPose = (aspect: number) => {
      if (aspect < 0.72) {
        return { pos: new THREE.Vector3(0, 2.08, 5.15), target: new THREE.Vector3(0, 1.15, -0.35), fov: 56 };
      }
      if (aspect < 1.15) {
        return { pos: new THREE.Vector3(0, 2.02, 4.75), target: new THREE.Vector3(0, 1.62, -0.85), fov: 56 };
      }
      return { pos: new THREE.Vector3(0.08, 1.88, 4.35), target: new THREE.Vector3(0, 1.62, -0.85), fov: 52 };
    };

    // Focused "System Inside System" pose: zooms squarely onto the Gaming Laptop widescreen display (dynamically updated on load!)
    const getFocusedMacPose = (aspect: number) => {
      if (aspect < 0.72) {
        return { pos: new THREE.Vector3(0, 1.32, 1.35), target: new THREE.Vector3(0, 1.24, -0.58), fov: 50 };
      }
      if (aspect < 1.15) {
        return { pos: new THREE.Vector3(0, 1.32, 0.96), target: new THREE.Vector3(0, 1.24, -0.58), fov: 46 };
      }
      return { pos: new THREE.Vector3(0, 1.32, 0.82), target: new THREE.Vector3(0, 1.24, -0.58), fov: 45 };
    };

    let roomPose = getRoomPose(container.clientWidth / Math.max(1, container.clientHeight));
    let macPose = getFocusedMacPose(container.clientWidth / Math.max(1, container.clientHeight));
    camera.fov = roomPose.fov;
    camera.position.copy(roomPose.pos);
    camera.updateProjectionMatrix();

    // Balanced Studio Lighting (warm key light + bright neutral fill so walls, ceiling, and textures read crisply)
    const hemiLight = new THREE.HemisphereLight('#fffaf2', '#707582', 1.85);
    scene.add(hemiLight);

    const mainLight = new THREE.DirectionalLight('#fffaf0', 1.55);
    mainLight.position.set(1.6, 4.2, 3.0);
    mainLight.castShadow = true;
    const shadowRes = isMobileOrTablet ? 1024 : 1536;
    mainLight.shadow.mapSize.width = shadowRes;
    mainLight.shadow.mapSize.height = shadowRes;
    mainLight.shadow.radius = 2.5;
    mainLight.shadow.camera.near = 0.5;
    mainLight.shadow.camera.far = 14;
    mainLight.shadow.camera.left = -4.5;
    mainLight.shadow.camera.right = 4.5;
    mainLight.shadow.camera.top = 4.5;
    mainLight.shadow.camera.bottom = -4.5;
    mainLight.shadow.bias = -0.0008;
    scene.add(mainLight);

    const crtGlowLight = new THREE.PointLight('#d8ee57', 0.35, 2.0);
    crtGlowLight.position.set(-0.08, 1.28, 0.28);
    scene.add(crtGlowLight);

    const shelfLight = new THREE.PointLight('#fff4e0', 1.25, 4.2);
    shelfLight.position.set(2.15, 1.55, -1.05);
    scene.add(shelfLight);

    // =========================================================================
    // 1. ANTI-DESIGN INTERIOR ROOM
    // =========================================================================
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const floorTex = createTileFloorTexture();
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.05 });
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      floorMat
    );
    floor.position.set(0, 0, 1.5);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    roomGroup.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#dfe35c', roughness: 0.85, side: THREE.DoubleSide });
    const baseboardMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.65, metalness: 0.1 });

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.8), wallMat);
    backWall.position.set(0, 2.4, -2.5);
    backWall.receiveShadow = false;
    roomGroup.add(backWall);

    const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 0.04), baseboardMat);
    backBaseboard.position.set(0, 0.08, -2.48);
    backBaseboard.visible = false;
    roomGroup.add(backBaseboard);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.8), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-4.2, 2.4, 1.5);
    leftWall.receiveShadow = false;
    roomGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.8), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(4.2, 2.4, 1.5);
    rightWall.receiveShadow = false;
    roomGroup.add(rightWall);

    // 4th Front Wall (completes 360-degree room) + Baseboard
    const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.8), wallMat);
    frontWall.rotation.y = Math.PI;
    frontWall.position.set(0, 2.4, 5.5);
    roomGroup.add(frontWall);

    const frontBaseboard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 0.04), baseboardMat);
    frontBaseboard.position.set(0, 0.08, 5.48);
    frontBaseboard.visible = false;
    roomGroup.add(frontBaseboard);

    const posterTextures: THREE.Texture[] = [];
    const woodFrameMat = new THREE.MeshStandardMaterial({ color: '#17171a', roughness: 0.36, metalness: 0.22 });

    // Studio Door on Front Wall
    const doorGroup = new THREE.Group();
    doorGroup.position.set(-2.35, 0, 5.46);
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#4c301c', roughness: 0.55 });
    const doorWoodMat = new THREE.MeshStandardMaterial({ color: '#7a4e2d', roughness: 0.5 });
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.32, 0.05), doorWoodMat);
    doorPanel.position.set(0, 1.16, 0);
    const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.09, 0.08), doorFrameMat);
    doorFrameTop.position.set(0, 2.36, 0);
    const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08), doorFrameMat);
    doorFrameL.position.set(-0.59, 1.2, 0);
    const doorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08), doorFrameMat);
    doorFrameR.position.set(0.59, 1.2, 0);
    const doorKnob = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#e6c15a', metalness: 0.75, roughness: 0.25 })
    );
    doorKnob.position.set(0.42, 1.05, -0.04);
    const doorFallbackGroup = new THREE.Group();
    doorFallbackGroup.add(doorPanel, doorFrameTop, doorFrameL, doorFrameR, doorKnob);
    doorGroup.add(doorFallbackGroup);
    roomGroup.add(doorGroup);

    // Real-Time Animated Night-Sky Windows (Twinkling Stars, Shooting Star & Moon on Right Window only)
    const nightWinCanvas = document.createElement('canvas');
    nightWinCanvas.width = 256;
    nightWinCanvas.height = 256;
    const nightWinCtx = nightWinCanvas.getContext('2d')!;
    const nightWinNoMoonCanvas = document.createElement('canvas');
    nightWinNoMoonCanvas.width = 256;
    nightWinNoMoonCanvas.height = 256;
    const nightWinNoMoonCtx = nightWinNoMoonCanvas.getContext('2d')!;

    const drawNightSky = (g: CanvasRenderingContext2D, t: number, showMoon = true) => {
      // Deep cosmic galaxy + nebula outer atmosphere
      const sky = g.createLinearGradient(0, 0, 0, 256);
      sky.addColorStop(0, '#090d24');
      sky.addColorStop(0.45, '#191442');
      sky.addColorStop(0.75, '#0f294a');
      sky.addColorStop(1, '#080e1c');
      g.fillStyle = sky;
      g.fillRect(0, 0, 256, 256);

      // Soft swirling cosmic nebula clouds (violet, magenta, cyan-teal)
      const nebulae: [number, number, number, string][] = [
        [68, 72, 92, 'rgba(139, 92, 246, 0.38)'],
        [176, 98, 86, 'rgba(56, 189, 248, 0.30)'],
        [124, 58, 74, 'rgba(236, 72, 153, 0.24)'],
        [50, 140, 72, 'rgba(45, 212, 191, 0.22)'],
      ];
      nebulae.forEach(([nx, ny, nr, col]) => {
        const ng = g.createRadialGradient(nx, ny, 4, nx, ny, nr);
        ng.addColorStop(0, col);
        ng.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = ng;
        g.beginPath();
        g.arc(nx, ny, nr, 0, Math.PI * 2);
        g.fill();
      });

      // Twinkling stars in real time
      for (let i = 0; i < 68; i++) {
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.2 + (i % 5) * 0.45) + i * 1.7));
        g.fillStyle = i % 5 === 0
          ? `rgba(255, 247, 194, ${twinkle.toFixed(2)})`
          : `rgba(255, 255, 255, ${twinkle.toFixed(2)})`;
        const sx = (i * 73 + 19) % 248 + 4;
        const sy = (i * 41 + 11) % 165 + 6;
        const sz = i % 4 === 0 ? 2.2 : 1.5;
        g.fillRect(sx, sy, sz, sz);
      }

      // Occasional shooting star
      const meteorCycle = (t * 0.28) % 1;
      if (meteorCycle < 0.25) {
        const p = meteorCycle / 0.25;
        const mx = 30 + p * 170;
        const my = 22 + p * 65;
        g.strokeStyle = `rgba(255, 250, 220, ${(1 - p).toFixed(2)})`;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(mx, my);
        g.lineTo(mx - 22, my - 9);
        g.stroke();
      }

      // Glowing Moon with pulsing outer corona (only when showMoon is true)
      if (showMoon) {
        const moonPulse = 36 + Math.sin(t * 1.8) * 4;
        const moonGrad = g.createRadialGradient(192, 60, 12, 192, 60, moonPulse + 14);
        moonGrad.addColorStop(0, 'rgba(255, 249, 214, 0.95)');
        moonGrad.addColorStop(0.4, 'rgba(255, 244, 185, 0.38)');
        moonGrad.addColorStop(1, 'rgba(255, 244, 185, 0)');
        g.fillStyle = moonGrad;
        g.beginPath();
        g.arc(192, 60, moonPulse + 14, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fffbe0';
        g.beginPath();
        g.arc(192, 60, 18, 0, Math.PI * 2);
        g.fill();
      }

      // Distant Night Skyline
      g.fillStyle = '#060a16';
      const blds = [
        [0, 190, 38, 66], [36, 172, 34, 84], [68, 198, 42, 58],
        [108, 160, 36, 96], [142, 184, 44, 72], [184, 168, 38, 88], [220, 190, 36, 66],
      ];
      blds.forEach(([bx, by, bw, bh]) => g.fillRect(bx, by, bw, bh));
      g.fillStyle = '#ffd97d';
      for (let w = 0; w < 18; w++) {
        g.fillRect(10 + (w * 29) % 232, 182 + (w * 13) % 58, 3, 4);
      }
    };
    drawNightSky(nightWinCtx, 0, true);
    drawNightSky(nightWinNoMoonCtx, 0, false);
    const nightWinTex = new THREE.CanvasTexture(nightWinCanvas);
    nightWinTex.colorSpace = THREE.SRGBColorSpace;
    const nightWinNoMoonTex = new THREE.CanvasTexture(nightWinNoMoonCanvas);
    nightWinNoMoonTex.colorSpace = THREE.SRGBColorSpace;
    posterTextures.push(nightWinTex, nightWinNoMoonTex);

    const windowFrameSlots: { group: THREE.Group; pane: THREE.Mesh; w: number; h: number }[] = [];
    const addNightWindow = (x: number, y: number, z: number, ry: number, w = 1.65, h = 1.45, hasMoon = true) => {
      const wg = new THREE.Group();
      wg.position.set(x, y, z);
      wg.rotation.y = ry;
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: hasMoon ? nightWinTex : nightWinNoMoonTex })
      );
      pane.position.z = 0.015;
      if (hasMoon) {
        const moonLight = new THREE.PointLight('#fff4c4', 0.9, 4.2);
        moonLight.position.set(0.35, 0.25, 0.45);
        wg.add(moonLight);
      }
      const frameSlot = new THREE.Group();
      const winFrameMat = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.4 });
      const sillMat = new THREE.MeshStandardMaterial({ color: '#3b2b20', roughness: 0.55 });
      const curtainMat = new THREE.MeshStandardMaterial({ color: '#272a36', roughness: 0.85 });
      const rodMat = new THREE.MeshStandardMaterial({ color: '#d4d4d8', metalness: 0.8, roughness: 0.25 });

      const topF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.08, 0.08), winFrameMat);
      topF.position.y = h / 2 + 0.03;
      const botF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.07, 0.16), sillMat);
      botF.position.set(0, -h / 2 - 0.035, 0.04);
      const leftF = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.08), winFrameMat);
      leftF.position.x = -w / 2 - 0.03;
      const rightF = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.08), winFrameMat);
      rightF.position.x = w / 2 + 0.03;
      const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.038, h, 0.05), winFrameMat);
      mullionV.position.z = 0.028;
      const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.038, 0.05), winFrameMat);
      mullionH.position.z = 0.028;

      // Top Venetian blind slats
      for (let b = 0; b < 4; b++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.012, 0.035), winFrameMat);
        slat.position.set(0, h / 2 - 0.06 - b * 0.045, 0.035);
        slat.rotation.x = 0.35;
        frameSlot.add(slat);
      }

      // Curtain rod + finials + draped side curtains
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, w + 0.48, 12), rodMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, h / 2 + 0.14, 0.08);
      for (const side of [-1, 1]) {
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), rodMat);
        finial.position.set(side * (w / 2 + 0.25), h / 2 + 0.14, 0.08);
        const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, h + 0.24, 12), curtainMat);
        curtain.scale.set(1.1, 1, 0.55);
        curtain.position.set(side * (w / 2 + 0.06), 0.02, 0.08);
        frameSlot.add(finial, curtain);
      }

      frameSlot.add(topF, botF, leftF, rightF, mullionV, mullionH, rod);
      wg.add(pane, frameSlot);
      windowFrameSlots.push({ group: frameSlot, pane, w, h });
      roomGroup.add(wg);
    };
    // Sakura-side front window: no moon; Owl-side right window: glowing moon
    addNightWindow(1.25, 2.35, 5.45, Math.PI, 1.85, 1.5, false);
    addNightWindow(4.16, 2.35, 2.25, -Math.PI / 2, 1.65, 1.45, true);

    // Tall Corner Floor Lamp (as sketched in corner next to Night Window)
    const cornerLampGroup = new THREE.Group();
    cornerLampGroup.position.set(3.65, 0, 4.95);
    const cLampMat = new THREE.MeshStandardMaterial({ color: '#24262e', metalness: 0.65, roughness: 0.3 });
    const cLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.045, 20), cLampMat);
    cLampBase.position.y = 0.0225;
    const cLampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.82, 12), cLampMat);
    cLampPole.position.y = 0.93;
    const cLampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.34, 0.32, 24, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#fff3d6',
        emissive: '#ffcb70',
        emissiveIntensity: 0.95,
        roughness: 0.4,
        side: THREE.DoubleSide,
      })
    );
    cLampShade.position.y = 1.92;
    const cLampCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.225, 0.06, 24),
      cLampMat
    );
    cLampCap.position.y = 2.11;
    const cLampLight = new THREE.PointLight('#ffd27d', 2.1, 6.8);
    cLampLight.position.set(0, 1.82, 0);
    cornerLampGroup.add(cLampBase, cLampPole, cLampShade, cLampCap, cLampLight);
    roomGroup.add(cornerLampGroup);

    // Standing Lantern Lamp by the Door
    const lanternGroup = new THREE.Group();
    // Floor lamp placed cleanly in the open space between the wooden door and the bed (clears Gengar poster & sofa)
    lanternGroup.position.set(-0.35, 0, 4.95);
    const lanternBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: '#2b1d12', roughness: 0.6 })
    );
    lanternBase.position.y = 0.025;
    const lanternPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.034, 1.45, 12),
      new THREE.MeshStandardMaterial({ color: '#3b2718', roughness: 0.6 })
    );
    lanternPole.position.y = 0.74;
    const lanternShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.36, 16),
      new THREE.MeshStandardMaterial({
        color: '#fff2cf',
        emissive: '#ffbd59',
        emissiveIntensity: 0.75,
        roughness: 0.5,
      })
    );
    lanternShade.position.y = 1.55;
    const lanternCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: '#2b1d12', roughness: 0.6 })
    );
    lanternCap.position.y = 1.76;
    const lanternLight = new THREE.PointLight('#ffbe63', 2.4, 7.5);
    lanternLight.position.set(0, 1.55, 0);
    lanternGroup.add(lanternBase, lanternPole, lanternShade, lanternCap, lanternLight);
    roomGroup.add(lanternGroup);

    // Sakura Cherry Blossom Tree Pot tucked cleanly into deep front-left corner
    const sakuraGroup = new THREE.Group();
    sakuraGroup.position.set(-3.68, 0, 4.92);
    const sakuraPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.17, 0.38, 16),
      new THREE.MeshStandardMaterial({ color: '#2c303a', roughness: 0.65 })
    );
    sakuraPot.position.y = 0.19;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.03, 16),
      new THREE.MeshStandardMaterial({ color: '#2b1f16', roughness: 0.9 })
    );
    soil.position.y = 0.37;
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#472c1d', roughness: 0.85 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 1.05, 10), trunkMat);
    trunk.position.y = 0.86;
    trunk.rotation.z = 0.08;
    const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.58, 8), trunkMat);
    branch1.position.set(-0.18, 1.32, 0.05);
    branch1.rotation.z = 0.68;
    const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.54, 8), trunkMat);
    branch2.position.set(0.2, 1.38, -0.05);
    branch2.rotation.z = -0.62;
    sakuraGroup.add(sakuraPot, soil, trunk, branch1, branch2);

    const sakuraBloomMats = [
      new THREE.MeshStandardMaterial({ color: '#ffb7d5', roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: '#ff94c2', roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: '#ffd6e8', roughness: 0.7 }),
    ];
    const bloomCoords = [
      [0, 1.62, 0, 0.25], [-0.32, 1.48, 0.08, 0.21], [0.34, 1.54, -0.06, 0.22],
      [-0.14, 1.72, -0.16, 0.19], [0.16, 1.68, 0.18, 0.18], [0.02, 1.44, 0.22, 0.17],
      [-0.28, 1.64, -0.1, 0.16], [0.28, 1.72, 0.08, 0.15],
    ];
    bloomCoords.forEach(([bx, by, bz, br], i) => {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(br, 1),
        sakuraBloomMats[i % sakuraBloomMats.length]
      );
      puff.position.set(bx, by, bz);
      sakuraGroup.add(puff);
    });
    const sakuraTreeSlot = new THREE.Group();
    const sakuraPotSlot = new THREE.Group();
    sakuraGroup.add(sakuraPotSlot, sakuraTreeSlot);
    roomGroup.add(sakuraGroup);

    // Real-Time Drifting Sakura Petals around the Cherry Blossom Tree
    const sakuraPetals: { mesh: THREE.Mesh; ox: number; oz: number; speed: number; phase: number }[] = [];
    const petalMat = new THREE.MeshStandardMaterial({
      color: '#ffb7d8',
      emissive: '#ff6ca8',
      emissiveIntensity: 0.25,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    for (let p = 0; p < 24; p++) {
      const petal = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 0.018), petalMat);
      const ox = (Math.sin(p * 2.1) * 0.48);
      const oz = (Math.cos(p * 1.7) * 0.48);
      petal.position.set(-0.98 + ox, 0.2 + (p / 24) * 1.65, 4.72 + oz);
      roomGroup.add(petal);
      sakuraPetals.push({ mesh: petal, ox, oz, speed: 0.22 + (p % 5) * 0.05, phase: p * 0.8 });
    }

    const eyeAmberMat = new THREE.MeshPhysicalMaterial({ color: '#ffae19', emissive: '#4d2b00', roughness: 0.1, clearcoat: 1.0 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: '#070709' });

    // Virtual Felix the Cat (Windows XP MyFelix Tuxedo Cat) Roaming the Room
    const catGroup = new THREE.Group();
    const felixBlackMat = new THREE.MeshStandardMaterial({ color: '#111216', roughness: 0.62 });
    const felixWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.68 });
    const felixPinkMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.45 });
    const felixGreenEyeMat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#16a34a',
      emissiveIntensity: 0.35,
      roughness: 0.25,
    });
    const felixCollarMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 });
    const felixBellMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.7, roughness: 0.25 });

    const catTorsoPts = [
      new THREE.Vector2(0.01, -0.21),
      new THREE.Vector2(0.088, -0.17),
      new THREE.Vector2(0.105, -0.05),
      new THREE.Vector2(0.102, 0.08),
      new THREE.Vector2(0.112, 0.17),
      new THREE.Vector2(0.01, 0.21),
    ];
    const catTorso = new THREE.Mesh(new THREE.LatheGeometry(catTorsoPts, 20), felixBlackMat);
    catTorso.rotation.x = Math.PI / 2;
    catTorso.scale.set(0.95, 1.0, 0.94);
    catTorso.position.set(0, 0.22, 0);
    catTorso.castShadow = true;

    // Smooth neck bridging torso and head seamlessly
    const catNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.085, 0.11, 16), felixBlackMat);
    catNeck.position.set(0, 0.27, 0.19);
    catNeck.rotation.x = 0.42;

    // White tuxedo chest bib
    const catRuff = new THREE.Mesh(new THREE.SphereGeometry(0.092, 18, 18), felixWhiteMat);
    catRuff.scale.set(0.84, 1.08, 0.65);
    catRuff.position.set(0, 0.20, 0.168);

    // Classic red collar + gold bell
    const felixCollar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.013, 12, 24), felixCollarMat);
    felixCollar.rotation.x = Math.PI / 2.25;
    felixCollar.position.set(0, 0.265, 0.192);
    const felixBell = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 12), felixBellMat);
    felixBell.position.set(0, 0.238, 0.268);

    const catHead = new THREE.Group();
    catHead.position.set(0, 0.335, 0.235);
    const catSkull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 24), felixBlackMat);
    catSkull.scale.set(1.1, 0.96, 0.94);
    // White tuxedo cheeks, muzzle & cute cartoon smile
    const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), felixWhiteMat);
    cheekL.position.set(-0.045, -0.028, 0.068);
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.045;
    const muzzleL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 14), felixWhiteMat);
    muzzleL.position.set(-0.019, -0.026, 0.105);
    const muzzleR = muzzleL.clone();
    muzzleR.position.x = 0.019;
    const chinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 14), felixWhiteMat);
    chinMesh.position.set(0, -0.052, 0.092);
    const smileMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.024, 0.004, 8, 16, Math.PI * 0.85),
      pupilMat
    );
    smileMesh.rotation.z = Math.PI + 0.24;
    smileMesh.position.set(0, -0.033, 0.114);
    const catNose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 12), felixPinkMat);
    catNose.scale.set(1.15, 0.85, 0.85);
    catNose.position.set(0, -0.012, 0.12);

    // Pointed black ears with pink inner triangles
    const catEarL = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.088, 12), felixBlackMat);
    catEarL.position.set(-0.078, 0.102, -0.005);
    catEarL.rotation.z = 0.26;
    const catInnerEarL = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.052, 10), felixPinkMat);
    catInnerEarL.position.set(-0.077, 0.098, 0.013);
    catInnerEarL.rotation.z = 0.26;
    const catEarR = catEarL.clone();
    catEarR.position.x = 0.078;
    catEarR.rotation.z = -0.26;
    const catInnerEarR = catInnerEarL.clone();
    catInnerEarR.position.x = 0.077;
    catInnerEarR.rotation.z = -0.26;

    // Expressive Felix cartoon eyes: white sclera + emerald green iris + vertical slit pupil + catchlight
    const catScleraL = new THREE.Mesh(new THREE.SphereGeometry(0.029, 14, 14), felixWhiteMat);
    catScleraL.scale.set(0.92, 1.22, 0.65);
    catScleraL.position.set(-0.044, 0.022, 0.091);
    const catScleraR = catScleraL.clone();
    catScleraR.position.x = 0.044;

    const catEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 14), felixGreenEyeMat);
    catEyeL.scale.set(0.92, 1.18, 0.72);
    catEyeL.position.set(-0.044, 0.022, 0.101);
    const catEyeR = catEyeL.clone();
    catEyeR.position.x = 0.044;

    const catPupilL = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 10), pupilMat);
    catPupilL.scale.set(0.55, 1.28, 0.65);
    catPupilL.position.set(-0.044, 0.022, 0.111);
    const catPupilR = catPupilL.clone();
    catPupilR.position.x = 0.044;

    const eyeSparkL = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), felixWhiteMat);
    eyeSparkL.position.set(-0.038, 0.03, 0.116);
    const eyeSparkR = eyeSparkL.clone();
    eyeSparkR.position.x = 0.05;

    // Whiskers (3 per side)
    const whiskerGroup = new THREE.Group();
    [-1, 1].forEach((side) => {
      [-0.01, -0.022, -0.034].forEach((wy, wi) => {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.001, 0.085, 6), felixWhiteMat);
        wMesh.rotation.z = Math.PI / 2 + side * (wi - 1) * 0.12;
        wMesh.position.set(side * 0.068, wy, 0.095);
        whiskerGroup.add(wMesh);
      });
    });

    catHead.add(
      catSkull,
      cheekL,
      cheekR,
      muzzleL,
      muzzleR,
      chinMesh,
      smileMesh,
      catNose,
      catEarL,
      catInnerEarL,
      catEarR,
      catInnerEarR,
      catScleraL,
      catScleraR,
      catEyeL,
      catEyeR,
      catPupilL,
      catPupilR,
      eyeSparkL,
      eyeSparkR,
      whiskerGroup
    );

    const makeCatLeg = (lx: number, lz: number) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.17, lz);
      const joint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), felixBlackMat);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.112, 6, 12), felixBlackMat);
      limb.position.y = -0.068;
      limb.castShadow = true;
      // Crisp white tuxedo paws/socks
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.033, 10, 10), felixWhiteMat);
      paw.scale.set(1, 0.68, 1.24);
      paw.position.set(0, -0.142, 0.012);
      lg.add(joint, limb, paw);
      return lg;
    };
    const catLegs = [
      makeCatLeg(-0.055, 0.13),
      makeCatLeg(0.055, 0.13),
      makeCatLeg(-0.055, -0.13),
      makeCatLeg(0.055, -0.13),
    ];
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.09, -0.095),
      new THREE.Vector3(0, 0.20, -0.115),
      new THREE.Vector3(0, 0.27, -0.045),
    ]);
    const catTailGroup = new THREE.Group();
    catTailGroup.position.set(0, 0.22, -0.175);
    const catTailBase = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), felixBlackMat);
    const catTail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.026, 10, false), felixBlackMat);
    const catTailTip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), felixWhiteMat);
    catTailTip.position.set(0, 0.27, -0.045);
    catTailGroup.add(catTailBase, catTail, catTailTip);

    catGroup.add(catTorso, catNeck, catRuff, felixCollar, felixBell, catHead, catTailGroup, ...catLegs);
    roomGroup.add(catGroup);

    // Interactive 3D Ball of Yarn for Virtual Felix to bat & chase
    const yarnPos = new THREE.Vector3(1.65, 0.085, 2.15);
    const yarnVel = new THREE.Vector2(0, 0);
    const yarnGroup = new THREE.Group();
    yarnGroup.position.copy(yarnPos);
    const yarnMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.85 });
    const yarnMesh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), yarnMat);
    yarnMesh.castShadow = true;
    const yarnStripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.012, 8, 20), yarnMat);
    const yarnStripe2 = yarnStripe1.clone();
    yarnStripe2.rotation.x = Math.PI / 2.2;
    yarnStripe2.rotation.y = Math.PI / 3;
    yarnGroup.add(yarnMesh, yarnStripe1, yarnStripe2);
    roomGroup.add(yarnGroup);

    // Cozy 3D Cat Bed right next to the Bird Stand
    const catBedPos = new THREE.Vector3(3.35, 0, 1.35);
    const catBedGroup = new THREE.Group();
    catBedGroup.position.copy(catBedPos);
    const bedRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.075, 14, 28),
      new THREE.MeshStandardMaterial({ color: '#b85d43', roughness: 0.85 })
    );
    bedRim.rotation.x = Math.PI / 2;
    bedRim.position.y = 0.075;
    const bedPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24),
      new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.9 })
    );
    bedPad.position.y = 0.03;
    catBedGroup.add(bedRim, bedPad);
    roomGroup.add(catBedGroup);
    const catBedModelSlot = new THREE.Group();
    catBedGroup.add(catBedModelSlot);

    let riggedCatLegs: THREE.Object3D[] = catLegs;
    let riggedCatTail: THREE.Object3D = catTailGroup;
    let riggedCatHead: THREE.Object3D = catHead;
    let riggedCatEarL: THREE.Object3D = catEarL;
    let riggedCatEarR: THREE.Object3D = catEarR;
    let felixHappyTimer = 0;
    let felixChaseTimer = 0;
    let felixActionBubbleTimer = 0;
    let isBattingYarn = false;
    const felixMoods = [
      '🐱 Felix: *Purrrr...*',
      '🐱 Felix: *Meow!*',
      '🐱 Felix: *Bats the yarn!*',
      '🐱 Felix: *Stretches lazily*',
      '🐱 Felix: *Grooming paws*',
    ];
    let felixMoodIdx = 0;
    const rawGltfLoader = new GLTFLoader();
    const glbQueue: Array<() => void> = [];
    let activeGlbLoads = 0;
    const maxConcurrentGlbs = isMobileOrTablet ? 4 : 8;
    const pumpGlbQueue = () => {
      while (!disposed && activeGlbLoads < maxConcurrentGlbs && glbQueue.length > 0) {
        const nextJob = glbQueue.shift()!;
        activeGlbLoads++;
        nextJob();
      }
    };
    const gltfLoader = {
      load(
        url: string,
        onLoad: (gltf: Parameters<Parameters<GLTFLoader['load']>[1]>[0]) => void,
        _onProgress?: (event: ProgressEvent<EventTarget>) => void,
        onError?: (err: unknown) => void
      ) {
        roomLoadingMgr.itemStart(url);
        const attemptLoad = (attempt: number) => {
          if (disposed) return;
          const reqUrl = attempt === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}retry=${attempt}`;
          rawGltfLoader.load(
            reqUrl,
            (gltf) => {
              if (disposed) return;
              activeGlbLoads = Math.max(0, activeGlbLoads - 1);
              try {
                onLoad(gltf);
              } catch (cbErr) {
                console.warn('GLB callback error:', url, cbErr);
              }
              roomLoadingMgr.itemEnd(url);
              pumpGlbQueue();
            },
            undefined,
            (err) => {
              if (disposed) return;
              if (attempt < 2) {
                const delayMs = attempt === 0 ? 550 : 1500;
                const tid = window.setTimeout(() => {
                  retryTimers.delete(tid);
                  attemptLoad(attempt + 1);
                }, delayMs);
                retryTimers.add(tid);
                return;
              }
              activeGlbLoads = Math.max(0, activeGlbLoads - 1);
              failedAssets.add(url);
              roomLoadingMgr.itemError(url);
              roomLoadingMgr.itemEnd(url);
              console.warn('GLB failed after retries:', url, err);
              onError?.(err);
              pumpGlbQueue();
            }
          );
        };
        glbQueue.push(() => attemptLoad(0));
        pumpGlbQueue();
      },
    };
    const tryLoadBlenderGlb = (
      url: string,
      targetGroup: THREE.Group,
      scale = 1,
      actionId?: string,
      label?: string,
      onLoaded?: (root: THREE.Object3D) => void
    ) => {
      gltfLoader.load(
        url,
        (gltf) => {
          targetGroup.clear();
          gltf.scene.scale.setScalar(scale);
          targetGroup.add(gltf.scene);
          onLoaded?.(gltf.scene);
          if (actionId && label) {
            gltf.scene.traverse((c) => {
              if ((c as THREE.Mesh).isMesh) registerInteractive(c, actionId, label);
            });
          }
        },
        undefined,
        () => {
          // Keep procedural Three.js sculpted fallback
        }
      );
    };
    // Old procedural lantern_lamp.glb replaced by floor_lamp.glb below

    // Normalized high-end GLB loader (computes real post-transform Box3, scales cleanly, centers X/Z, grounds Y)
    const loadNormalizedGlb = (
      url: string,
      targetGroup: THREE.Group,
      opts: {
        fitAxis: 'x' | 'y' | 'z' | 'max';
        targetSize: number;
        rotX?: number;
        rotY?: number;
        rotZ?: number;
        groundY?: boolean;
        centerY?: boolean;
        zOffset?: number;
        emissiveHex?: number;
        emissiveIntensity?: number;
        actionId?: string;
        label?: string;
        onLoaded?: (fitBox: THREE.Box3) => void;
      }
    ) => {
      gltfLoader.load(
        url,
        (gltf) => {
          const model = gltf.scene;
          const pivot = new THREE.Group();
          if (opts.rotX) model.rotation.x = opts.rotX;
          if (opts.rotY) model.rotation.y = opts.rotY;
          if (opts.rotZ) model.rotation.z = opts.rotZ;
          pivot.add(model);
          pivot.updateMatrixWorld(true);

          const rawBox = new THREE.Box3().setFromObject(pivot);
          const rawSize = rawBox.getSize(new THREE.Vector3());
          const axisLen =
            opts.fitAxis === 'x'
              ? rawSize.x
              : opts.fitAxis === 'y'
                ? rawSize.y
                : opts.fitAxis === 'z'
                  ? rawSize.z
                  : Math.max(rawSize.x, rawSize.y, rawSize.z);
          if (axisLen > 0.0001) {
            const s = opts.targetSize / axisLen;
            pivot.scale.setScalar(s);
          }
          pivot.updateMatrixWorld(true);

          const fitBox = new THREE.Box3().setFromObject(pivot);
          const fitCenter = fitBox.getCenter(new THREE.Vector3());
          pivot.position.x -= fitCenter.x;
          pivot.position.z -= fitCenter.z - (opts.zOffset || 0);
          if (opts.groundY) {
            pivot.position.y -= fitBox.min.y;
          } else if (opts.centerY) {
            pivot.position.y -= fitCenter.y;
          }

          pivot.traverse((c) => {
            if ((c as THREE.Mesh).isMesh) {
              const mesh = c as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              if (opts.emissiveHex !== undefined) {
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                mats.forEach((m) => {
                  if (m && 'emissive' in m) {
                    const sm = m as THREE.MeshStandardMaterial;
                    sm.emissive.setHex(opts.emissiveHex!);
                    sm.emissiveIntensity = opts.emissiveIntensity ?? 0.55;
                  }
                });
              }
              if (opts.actionId && opts.label) {
                registerInteractive(mesh, opts.actionId, opts.label);
              }
            }
          });

          targetGroup.clear();
          targetGroup.add(pivot);
          if (opts.onLoaded) {
            targetGroup.updateMatrixWorld(true);
            opts.onLoaded(new THREE.Box3().setFromObject(pivot));
          }
        },
        undefined,
        () => {
          // Keep procedural fallback cleanly if asset fails to load
        }
      );
    };

    // Replace floor texture with clean, bright seamless Carrara marble tile texture (no black checkerboard voids)
    const marbleCanvas = document.createElement('canvas');
    marbleCanvas.width = 512;
    marbleCanvas.height = 512;
    const mCtx = marbleCanvas.getContext('2d')!;
    mCtx.fillStyle = '#f2f1ed';
    mCtx.fillRect(0, 0, 512, 512);
    // Soft marble veining across tile face
    for (let v = 0; v < 22; v++) {
      mCtx.beginPath();
      const sy = (v * 29) % 512;
      mCtx.moveTo(0, sy);
      mCtx.bezierCurveTo(
        170, sy + Math.sin(v * 1.7) * 48,
        340, sy - Math.cos(v * 1.3) * 52,
        512, sy + Math.sin(v * 2.1) * 32
      );
      mCtx.strokeStyle = v % 3 === 0 ? 'rgba(130, 134, 140, 0.22)' : 'rgba(175, 178, 182, 0.16)';
      mCtx.lineWidth = v % 4 === 0 ? 3.2 : 1.4;
      mCtx.stroke();
    }
    // Delicate thin warm-grey grout lines (2x2 tiles per repeat)
    mCtx.strokeStyle = 'rgba(145, 145, 142, 0.42)';
    mCtx.lineWidth = 3;
    mCtx.strokeRect(0, 0, 256, 256);
    mCtx.strokeRect(256, 0, 256, 256);
    mCtx.strokeRect(0, 256, 256, 256);
    mCtx.strokeRect(256, 256, 256, 256);
    const cleanMarbleTex = new THREE.CanvasTexture(marbleCanvas);
    cleanMarbleTex.wrapS = THREE.RepeatWrapping;
    cleanMarbleTex.wrapT = THREE.RepeatWrapping;
    cleanMarbleTex.repeat.set(5, 4.5);
    cleanMarbleTex.colorSpace = THREE.SRGBColorSpace;
    cleanMarbleTex.needsUpdate = true;
    posterTextures.push(cleanMarbleTex);
    floorMat.map = cleanMarbleTex;
    floorMat.roughness = 0.24;
    floorMat.metalness = 0.06;
    floorMat.needsUpdate = true;

    const cornerLampModelSlot = new THREE.Group();
    cornerLampGroup.add(cornerLampModelSlot);
    loadNormalizedGlb('/models/floor_lamp.glb', cornerLampModelSlot, {
      fitAxis: 'y',
      targetSize: 1.98,
      groundY: true,
      onLoaded: () => {
        cLampBase.visible = false;
        cLampPole.visible = false;
        cLampShade.visible = false;
        cLampCap.visible = false;
      },
    });

    // High-end Wooden Door (replaces procedural door panel/frame/knob)
    loadNormalizedGlb('/models/wooden_door.glb', doorFallbackGroup, {
      fitAxis: 'y',
      targetSize: 2.34,
      groundY: true,
      zOffset: -0.02,
    });

    // Click-to-draw animated royal blue curtains state (zero 22MB blob overhead)
    let curtainsOpen = false;
    let curtainsLerp = 0;
    const animCurtains: { left: THREE.Mesh[]; right: THREE.Mesh[]; leftBaseX: number[]; rightBaseX: number[]; leftBaseS: number[]; rightBaseS: number[] } = {
      left: [], right: [], leftBaseX: [], rightBaseX: [], leftBaseS: [], rightBaseS: [],
    };

    // High-end Sash Windows (window_(1).glb) facing straight into the room; pane displays exact night_sky.glb texture
    const realNightSkyTex = sharedTexLoader.load('/textures/night_sky_0.png');
    realNightSkyTex.colorSpace = THREE.SRGBColorSpace;
    realNightSkyTex.wrapS = THREE.RepeatWrapping;
    realNightSkyTex.wrapT = THREE.RepeatWrapping;
    posterTextures.push(realNightSkyTex);
    windowFrameSlots.forEach((slot) => {
      // Exact night_sky_visible_spectrum_monochromatic.glb sky texture (no painted stars, moon, buildings, or shooting stars)
      slot.pane.material = new THREE.MeshBasicMaterial({
        map: realNightSkyTex,
        side: THREE.DoubleSide,
      });
      slot.pane.position.set(0, 0, 0.03);
      loadNormalizedGlb('/models/window.glb', slot.group, {
        fitAxis: 'y',
        targetSize: slot.h * 1.12,
        rotY: 0,
        centerY: true,
        zOffset: 0.06,
        onLoaded: (box) => {
          // Fit night_sky pane strictly INSIDE the narrower sash window frame (zero black edge overhang)
          const sz = box.getSize(new THREE.Vector3());
          const frameW = Math.max(sz.x, sz.z);
          slot.pane.scale.set(
            Math.max(0.2, (frameW * 0.76) / slot.w),
            Math.max(0.2, (sz.y * 0.88) / slot.h),
            1
          );
          slot.pane.position.set(0, 0, 0.02);
          slot.group.traverse((c) => {
            if (!(c as THREE.Mesh).isMesh) return;
            const mesh = c as THREE.Mesh;
            const n = (c.name || '').toLowerCase();
            if (n.includes('glass')) {
              mesh.material = new THREE.MeshStandardMaterial({
                color: '#bfd8ff',
                transparent: true,
                opacity: 0.14,
                roughness: 0.06,
                metalness: 0.15,
                side: THREE.DoubleSide,
              });
            }
          });
        },
      });
    });

    // Outer night sky dome removed (Object_1/Object_2 created a floating red orb inside room; window panes use exact night_sky_0.png)

    // Load exact seamless medieval castle stone texture — apply map only once decoded so walls never flash black!
    wallMat.color.set('#3d3a36');
    wallMat.roughness = 0.86;
    const castleWallTex = sharedTexLoader.load('/textures/castle_stone_wall.jpg', (tex) => {
      wallMat.map = tex;
      wallMat.color.set('#d8d8d6');
      wallMat.needsUpdate = true;
    });
    castleWallTex.wrapS = THREE.RepeatWrapping;
    castleWallTex.wrapT = THREE.RepeatWrapping;
    castleWallTex.repeat.set(3, 1.5);
    castleWallTex.colorSpace = THREE.SRGBColorSpace;
    posterTextures.push(castleWallTex);

    // Upgrade old standing lantern post to matching high-end floor_lamp.glb
    const lanternModelSlot = new THREE.Group();
    lanternGroup.add(lanternModelSlot);
    loadNormalizedGlb('/models/floor_lamp.glb', lanternModelSlot, {
      fitAxis: 'y',
      targetSize: 1.98,
      groundY: true,
      onLoaded: () => {
        lanternBase.visible = false;
        lanternPole.visible = false;
        lanternShade.visible = false;
        lanternCap.visible = false;
      },
    });

    // High-end Sakura Cherry Blossom Tree seated directly inside the High-End Plant Pot
    sakuraPotSlot.position.set(0, 0, 0);
    sakuraTreeSlot.position.set(0, 0.34, 0);
    loadNormalizedGlb('/models/plant_pot.glb', sakuraPotSlot, {
      fitAxis: 'y',
      targetSize: 0.44,
      groundY: true,
      onLoaded: (potBox) => {
        sakuraTreeSlot.position.y = Math.max(0.24, potBox.max.y * 0.74);
      },
    });
    loadNormalizedGlb('/models/sakura_tree.glb', sakuraTreeSlot, {
      fitAxis: 'max',
      targetSize: 1.48,
      groundY: true,
    });
    // Hide procedural sakura geometry once high-end pot/tree group renders
    sakuraPot.visible = false;
    soil.visible = false;
    trunk.visible = false;
    branch1.visible = false;
    branch2.visible = false;
    sakuraGroup.children.forEach((c) => {
      if (c !== sakuraPotSlot && c !== sakuraTreeSlot) {
        c.visible = false;
      }
    });

    // Extra empty corner terracotta plant pot removed as requested

    // 3D Spacious Cushion Sofa along Left Wall (between Left Studio Deck and Standing Lantern Lamp)
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(-3.58, 0, 1.65);
    sofaGroup.rotation.y = Math.PI / 2;
    const sofaFallback = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 0.58, 1.06),
      new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.8 })
    );
    sofaFallback.position.y = 0.29;
    sofaGroup.add(sofaFallback);
    roomGroup.add(sofaGroup);
    loadNormalizedGlb('/models/cushion_sofa.glb', sofaGroup, {
      fitAxis: 'max',
      targetSize: 2.38,
      rotY: -Math.PI / 2,
      groundY: true,
      actionId: 'focus-sofa',
      label: 'Lounge Sofa (Click to Zoom)',
    });

    // 3D Bed (bed_(1).glb true vertices already span Y: 0.000..1.055 — keep groundY: false so rotated AABB never lifts it!)
    const bedGroup = new THREE.Group();
    bedGroup.position.set(1.45, 0, 4.30);
    // Face bed directly toward the TV (-Z) with headboard resting against the front stone wall
    bedGroup.rotation.y = 0;
    const bedFrameGroup = new THREE.Group();
    const bedFallback = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.42, 2.12),
      new THREE.MeshStandardMaterial({ color: '#2b3545', roughness: 0.8 })
    );
    bedFallback.position.y = 0.21;
    bedFrameGroup.add(bedFallback);
    bedGroup.add(bedFrameGroup);
    roomGroup.add(bedGroup);
    gltfLoader.load(
      '/models/studio_bed.glb',
      (gltf) => {
        const model = gltf.scene;
        model.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
            registerInteractive(c, 'focus-bed', 'Studio Bed (Click to Zoom)');
          }
        });
        // True vertex bounds: X -0.885..0.881, Y 0.000..1.055, Z -1.163..1.044 -> seat directly on y = 0!
        model.scale.setScalar(1.0);
        model.position.set(0, 0, 0);
        bedFrameGroup.clear();
        bedFrameGroup.add(model);
        liquidMattress.visible = false;
        liquidBaseGlow.visible = false;
      },
      undefined,
      (err) => {
        console.warn('GLB load failed:', err);
      }
    );

    // Animated Queen Liquid / Waterbed Mattress (1.50m x 2.00m subdivided wavy surface pinned inside bed rails)
    const liquidW = 1.50;
    const liquidD = 2.00;
    const liquidMattressGeo = new THREE.PlaneGeometry(liquidW, liquidD, 36, 48);
    liquidMattressGeo.rotateX(-Math.PI / 2);
    const liquidPosAttr = liquidMattressGeo.attributes.position as THREE.BufferAttribute;
    const liquidBaseXZ = new Float32Array(liquidPosAttr.count * 2);
    const liquidEdgeFade = new Float32Array(liquidPosAttr.count);
    for (let i = 0; i < liquidPosAttr.count; i++) {
      const vx = liquidPosAttr.getX(i);
      const vz = liquidPosAttr.getZ(i);
      liquidBaseXZ[i * 2] = vx;
      liquidBaseXZ[i * 2 + 1] = vz;
      const u = Math.max(0, Math.min(1, (vx + liquidW / 2) / liquidW));
      const v = Math.max(0, Math.min(1, (vz + liquidD / 2) / liquidD));
      liquidEdgeFade[i] = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
    }
    const liquidMattressMat = new THREE.MeshStandardMaterial({
      color: '#06b6d4',
      emissive: '#0c4a6e',
      emissiveIntensity: 0.44,
      roughness: 0.08,
      metalness: 0.24,
      transparent: true,
      opacity: 0.90,
      side: THREE.FrontSide,
    });
    const liquidMattress = new THREE.Mesh(liquidMattressGeo, liquidMattressMat);
    liquidMattress.position.set(0, 0.435, 0.02);
    liquidMattress.receiveShadow = true;
    bedGroup.add(liquidMattress);

    // Soft glossy aqua seam rim / sheen pad underneath the clear waterbed bladder
    const liquidBaseGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 1.98),
      new THREE.MeshBasicMaterial({ color: '#083344' })
    );
    liquidBaseGlow.rotation.x = -Math.PI / 2;
    liquidBaseGlow.position.set(0, 0.355, 0.02);
    bedGroup.add(liquidBaseGlow);

    const ceilingMat = new THREE.MeshStandardMaterial({ color: '#cfd34e', roughness: 0.9, side: THREE.DoubleSide });
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      ceilingMat
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 4.6, 1.5);
    roomGroup.add(ceiling);
    // Apply exact seamless acoustic ceiling tiles — attach map once decoded so ceiling never flashes black!
    ceilingMat.color.set('#9e9e9a');
    ceilingMat.roughness = 0.78;
    const ceilTex = sharedTexLoader.load('/textures/ceiling_tiles.jpg', (tex) => {
      ceilingMat.map = tex;
      ceilingMat.color.set('#f5f5f2');
      ceilingMat.needsUpdate = true;
    });
    ceilTex.wrapS = THREE.RepeatWrapping;
    ceilTex.wrapT = THREE.RepeatWrapping;
    ceilTex.repeat.set(5, 5);
    ceilTex.colorSpace = THREE.SRGBColorSpace;
    posterTextures.push(ceilTex);

    // Center Ceiling Chandelier (Brushed brass twin-tier rings, 12 glowing warm bulbs, 16 hanging crystal prisms)
    const chandelierGroup = new THREE.Group();
    chandelierGroup.position.set(0, 4.6, 1.5);
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.85, roughness: 0.25 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#fef3c7',
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.45,
      transparent: true,
      opacity: 0.88,
    });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fde68a',
      emissiveIntensity: 1.65,
      roughness: 0.15,
    });

    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.06, 24), brassMat);
    canopy.position.y = -0.03;
    const downRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 12), brassMat);
    downRod.position.y = -0.37;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), brassMat);
    hub.position.y = -0.71;
    chandelierGroup.add(canopy, downRod, hub);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.024, 14, 48), brassMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = -0.82;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 12, 36), brassMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = -0.62;
    chandelierGroup.add(outerRing, innerRing);

    // 8 spoke arms connecting hub to outer & inner tiers + 12 candle globes
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const ox = Math.cos(ang) * 0.72;
      const oz = Math.sin(ang) * 0.72;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.74, 8), brassMat);
      spoke.position.set(ox * 0.5, -0.765, oz * 0.5);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = -ang;
      spoke.rotation.x = 0;
      chandelierGroup.add(spoke);

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.022, 0.036, 12), brassMat);
      cup.position.set(ox, -0.785, oz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), bulbMat);
      bulb.position.set(ox, -0.725, oz);
      chandelierGroup.add(cup, bulb);

      // Crystal teardrop beneath outer ring
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), crystalMat);
      prism.scale.set(0.65, 1.85, 0.65);
      prism.position.set(ox, -0.92, oz);
      chandelierGroup.add(prism);

      // Second crystal drop offset between bulbs
      const midAng = ang + Math.PI / 8;
      const mx = Math.cos(midAng) * 0.72;
      const mz = Math.sin(midAng) * 0.72;
      const midPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), crystalMat);
      midPrism.scale.set(0.65, 1.65, 0.65);
      midPrism.position.set(mx, -0.90, mz);
      chandelierGroup.add(midPrism);
    }

    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const ix = Math.cos(ang) * 0.42;
      const iz = Math.sin(ang) * 0.42;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.032, 12), brassMat);
      cup.position.set(ix, -0.585, iz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), bulbMat);
      bulb.position.set(ix, -0.535, iz);
      chandelierGroup.add(cup, bulb);
    }

    const finialPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), crystalMat);
    finialPrism.scale.set(0.75, 1.55, 0.75);
    finialPrism.position.y = -0.92;
    chandelierGroup.add(finialPrism);

    const chandelierLight = new THREE.PointLight('#fff4e0', 1.9, 14, 1.4);
    chandelierLight.position.set(0, 3.85, 0.4);
    roomGroup.add(chandelierLight);
    let chandelierOn = true;

    // Hide old brass crystal chandelier so only the single modern centered ceiling light is shown
    chandelierGroup.visible = false;
    roomGroup.add(chandelierGroup);

    // Single centered animated Ceiling Fan (PBR 214 KB) mounted flush to ceiling at (0, 4.6, 1.5) — blades spin COUNTERCLOCKWISE viewed from below!
    let ceilingFanBlades: THREE.Object3D | null = null;
    let fanSpinOn = true;
    let fanCurrentSpeed = 3.8;
    const ceilingFanSlot = new THREE.Group();
    ceilingFanSlot.position.set(0, 4.6, 1.5);
    roomGroup.add(ceilingFanSlot);
    gltfLoader.load(
      '/models/ceiling_fan.glb',
      (gltf) => {
        const model = gltf.scene;
        ceilingFanBlades = model.getObjectByName('Ceiling_Fan_Blades') || null;
        const pivot = new THREE.Group();
        pivot.add(model);
        pivot.updateMatrixWorld(true);
        const rawB = new THREE.Box3().setFromObject(pivot);
        const rawSz = rawB.getSize(new THREE.Vector3());
        const horiz = Math.max(rawSz.x, rawSz.z);
        if (horiz > 0.0001) {
          pivot.scale.setScalar(2.15 / horiz);
        }
        pivot.updateMatrixWorld(true);
        const fitB = new THREE.Box3().setFromObject(pivot);
        const fitC = fitB.getCenter(new THREE.Vector3());
        // Flush canopy directly against ceiling plane (local y = 0 => world y = 4.6)
        pivot.position.set(-fitC.x, -fitB.max.y, -fitC.z);
        pivot.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const mesh = c as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            registerInteractive(mesh, 'toggle-chandelier', 'Ceiling Fan (Click to Toggle Spin)');
          }
        });
        ceilingFanSlot.add(pivot);
      },
      undefined,
      (err) => {
        console.warn('Ceiling fan GLB load failed:', err);
      }
    );

    // Wall-mounted glowing tube light bolted flush against back stone wall (z = -2.50)
    const wallTubeSlot = new THREE.Group();
    wallTubeSlot.position.set(0, 4.08, -2.49);
    roomGroup.add(wallTubeSlot);
    loadNormalizedGlb('/models/tube_light.glb', wallTubeSlot, {
      fitAxis: 'max',
      targetSize: 1.56,
      centerY: true,
      zOffset: 0,
      emissiveHex: 0xf8fafc,
      emissiveIntensity: 0.95,
    });

    // =========================================================================
    // 2. WALL-MOUNTED ANIME TV ON TOP OF THE ROOM
    // =========================================================================
    const interactiveMeshes: THREE.Object3D[] = [];
    const registerInteractive = (mesh: THREE.Object3D, actionId: string, label: string) => {
      mesh.userData = { actionId, label };
      interactiveMeshes.push(mesh);
    };
    // Animated Hyena (3.0 MB PBR + WebP, skeletal animation) — placed clearly in open floor space!
    catBedGroup.visible = false;
    catGroup.visible = false;
    const hyenaGroup = new THREE.Group();
    hyenaGroup.position.set(2.35, 0, 1.90);
    hyenaGroup.rotation.y = -0.95;
    roomGroup.add(hyenaGroup);
    let hyenaMixer: THREE.AnimationMixer | null = null;
    gltfLoader.load(
      '/models/hyena.glb',
      (gltf) => {
        const model = gltf.scene;
        const pivot = new THREE.Group();
        pivot.add(model);
        pivot.updateMatrixWorld(true);
        const rawB = new THREE.Box3().setFromObject(pivot);
        const rawSz = rawB.getSize(new THREE.Vector3());
        const maxDim = Math.max(rawSz.x, rawSz.y, rawSz.z);
        if (maxDim > 0.0001) {
          pivot.scale.setScalar(1.45 / maxDim);
        }
        pivot.updateMatrixWorld(true);
        const fitB = new THREE.Box3().setFromObject(pivot);
        const fitC = fitB.getCenter(new THREE.Vector3());
        pivot.position.set(-fitC.x, -fitB.min.y, -fitC.z);
        pivot.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const mesh = c as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            // Prevent SkinnedMesh rest-pose boundingSphere frustum culling while orbiting/zooming
            mesh.frustumCulled = false;
            registerInteractive(mesh, 'pet-felix', 'Hyena (Double-Click to Zoom · 360°)');
          }
        });
        hyenaGroup.add(pivot);
        if (gltf.animations && gltf.animations.length > 0) {
          hyenaMixer = new THREE.AnimationMixer(model);
          const idleClip = gltf.animations.find((a) => /idle/i.test(a.name)) || gltf.animations[0];
          const action = hyenaMixer.clipAction(idleClip);
          action.setLoop(THREE.LoopRepeat, Infinity);
          action.clampWhenFinished = false;
          action.timeScale = 1.0;
          action.play();
        }
      },
      undefined,
      (err) => {
        console.warn('Failed to load hyena.glb:', err);
      }
    );
    yarnGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        registerInteractive(c, 'bat-yarn', 'Ball of Yarn (Click to Roll for Felix!)');
      }
    });
    chandelierGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        registerInteractive(c, 'toggle-chandelier', 'Center Chandelier (Click to Toggle Lights)');
      }
    });

    const tvGroup = new THREE.Group();
    tvGroup.position.set(0, 2.92, -2.30);
    roomGroup.add(tvGroup);

    const tvFrameMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.25, metalness: 0.62 });
    const tvTrimMat = new THREE.MeshStandardMaterial({ color: '#3f3f46', roughness: 0.22, metalness: 0.85 });
    const tvRearMat = new THREE.MeshStandardMaterial({ color: '#0c0e12', roughness: 0.45, metalness: 0.3 });

    // Slim OLED main backing panel
    const tvBody = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.04, 0.048), tvFrameMat);
    tvBody.position.set(0, 0, 0.014);
    tvGroup.add(tvBody);

    // Real 3D extruded 4-sided raised bezel lip framing the recessed screen
    const bezelTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.058, 0.052), tvFrameMat);
    bezelTop.position.set(0, 0.495, 0.048);
    const bezelBot = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.068, 0.056), tvFrameMat);
    bezelBot.position.set(0, -0.495, 0.048);
    const bezelLeft = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.04, 0.052), tvFrameMat);
    bezelLeft.position.set(-0.855, 0, 0.048);
    const bezelRight = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.04, 0.052), tvFrameMat);
    bezelRight.position.set(0.855, 0, 0.048);

    // Metallic brushed-titanium chamfer trim rails around outer perimeter
    const trimTop = new THREE.Mesh(new THREE.BoxGeometry(1.795, 0.012, 0.056), tvTrimMat);
    trimTop.position.set(0, 0.526, 0.048);
    const trimBot = new THREE.Mesh(new THREE.BoxGeometry(1.795, 0.012, 0.06), tvTrimMat);
    trimBot.position.set(0, -0.531, 0.048);
    const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.068, 0.056), tvTrimMat);
    trimLeft.position.set(-0.892, 0, 0.048);
    const trimRight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.068, 0.056), tvTrimMat);
    trimRight.position.set(0.892, 0, 0.048);
    tvGroup.add(bezelTop, bezelBot, bezelLeft, bezelRight, trimTop, trimBot, trimLeft, trimRight);

    // Rear electronics housing hump + cooling vents + articulated dual-arm wall mount
    const tvRearHump = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.62, 0.068), tvRearMat);
    tvRearHump.position.set(0, -0.06, -0.036);
    const tvMount = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.09), tvTrimMat);
    tvMount.position.set(0, -0.04, -0.10);
    for (const ax of [-0.14, 0.14]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.13), tvFrameMat);
      arm.position.set(ax, -0.04, -0.09);
      tvGroup.add(arm);
    }
    tvGroup.add(tvRearHump, tvMount);

    // Ambient OLED rear bias glow halo behind TV
    const tvBiasGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.04, 1.26),
      new THREE.MeshBasicMaterial({ color: '#d8ee57', transparent: true, opacity: 0.09 })
    );
    tvBiasGlow.position.set(0, 0, -0.075);
    tvBiasGlow.visible = false;

    // Sleek center IR sensor chin + power LED
    const tvChin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 0.034), tvTrimMat);
    tvChin.position.set(0, -0.548, 0.048);
    const tvLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.0085, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#4ade80' })
    );
    tvLed.position.set(0, -0.548, 0.068);
    tvGroup.add(tvBiasGlow, tvChin, tvLed);

    // Integrated under-TV Dolby Atmos soundbar on twin metal brackets
    const soundbarY = -0.64;
    const soundbar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.085, 0.12), tvFrameMat);
    soundbar.position.set(0, soundbarY, 0.05);
    const soundbarGrille = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.062, 0.008), tvRearMat);
    soundbarGrille.position.set(0, soundbarY, 0.112);
    const sbLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.01), new THREE.MeshBasicMaterial({ color: '#d8ee57' }));
    sbLed.position.set(0, soundbarY + 0.024, 0.114);
    for (const bx of [-0.42, 0.42]) {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.11, 0.035), tvTrimMat);
      brk.position.set(bx, -0.57, 0.01);
      tvGroup.add(brk);
    }
    // Bigger wall-mounted TV (wall_tv.glb, 1.06 MB) — YouTube video spans cleanly inside bezel (2.58 x 1.45)
    const tvHousingSlot = new THREE.Group();
    tvGroup.add(tvHousingSlot);

    // Exact inner LCD glass opening of wall_tv.glb (cleanly inside all 4 bezels, zero overflow!)
    const TV_LCD_W = 2.616;
    const TV_LCD_H = 1.372;
    const TV_LCD_OFFSET_Y = 0.012;
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(TV_LCD_W, TV_LCD_H),
      new THREE.MeshBasicMaterial({ color: '#050608' })
    );
    tvScreen.position.set(0, TV_LCD_OFFSET_Y, 0.002);
    tvGroup.add(tvScreen);
    registerInteractive(tvScreen, 'toggle-tv-play', 'TV Screen (Click to Mute/Unmute · Double-Click to Zoom)');

    loadNormalizedGlb('/models/wall_tv.glb', tvHousingSlot, {
      fitAxis: 'x',
      targetSize: 2.70,
      centerY: true,
      zOffset: -0.02,
      onLoaded: (fitBox) => {
        tvBody.visible = false;
        bezelTop.visible = false;
        bezelBot.visible = false;
        bezelLeft.visible = false;
        bezelRight.visible = false;
        trimTop.visible = false;
        trimBot.visible = false;
        trimLeft.visible = false;
        trimRight.visible = false;
        tvRearHump.visible = false;
        tvMount.visible = false;
        tvChin.visible = false;
        tvLed.visible = false;
        // Seat tvScreen flush INSIDE the recessed LCD opening (just behind outer bezel lip, zero floating overhang!)
        const localMaxZ = fitBox.max.z - tvGroup.position.z;
        tvScreen.position.set(0, TV_LCD_OFFSET_Y, localMaxZ - 0.016);
        tvBiasGlow.position.z = fitBox.min.z - tvGroup.position.z - 0.015;
      },
    });

    // Split Wall-Mounted Air Conditioner shifted right to clear bigger 2.70m wall TV
    const acGroup = new THREE.Group();
    acGroup.position.set(2.95, 3.68, -2.38);
    const acBodyMat = new THREE.MeshStandardMaterial({ color: '#f2f4f7', roughness: 0.28, metalness: 0.08 });
    const acBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.30, 0.22), acBodyMat);
    const acVent = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.045, 0.02),
      new THREE.MeshStandardMaterial({ color: '#1a1d24', roughness: 0.6 })
    );
    acVent.position.set(0, -0.105, 0.105);
    const acLouver = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.028, 0.014),
      new THREE.MeshStandardMaterial({ color: '#d8dde6', roughness: 0.3 })
    );
    acLouver.position.set(0, -0.115, 0.115);

    const acLedCanvas = document.createElement('canvas');
    acLedCanvas.width = 128;
    acLedCanvas.height = 48;
    const acCtx = acLedCanvas.getContext('2d')!;
    acCtx.fillStyle = '#0d1118';
    acCtx.fillRect(0, 0, 128, 48);
    acCtx.fillStyle = '#38bdf8';
    acCtx.font = 'bold 26px monospace';
    acCtx.textAlign = 'center';
    acCtx.textBaseline = 'middle';
    acCtx.fillText('22°C', 64, 25);
    const acLedTex = new THREE.CanvasTexture(acLedCanvas);
    acLedTex.colorSpace = THREE.SRGBColorSpace;
    posterTextures.push(acLedTex);
    const acDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.055),
      new THREE.MeshBasicMaterial({ map: acLedTex })
    );
    acDisplay.position.set(0.36, 0.01, 0.112);
    const acPowerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.01, 10),
      new THREE.MeshBasicMaterial({ color: '#39e658' })
    );
    acPowerDot.position.set(0.47, 0.01, 0.112);
    const acFallbackGroup = new THREE.Group();
    acFallbackGroup.add(acBody, acVent, acLouver, acDisplay, acPowerDot);
    acGroup.add(acFallbackGroup);
    roomGroup.add(acGroup);
    let acMixer: THREE.AnimationMixer | null = null;
    gltfLoader.load(
      '/models/air_conditioner.glb',
      (gltf) => {
        const model = gltf.scene;
        const pivot = new THREE.Group();
        pivot.add(model);
        pivot.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(pivot);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
        if (maxDim > 0.0001) {
          pivot.scale.setScalar(1.24 / maxDim);
        }
        pivot.updateMatrixWorld(true);
        const fitBox = new THREE.Box3().setFromObject(pivot);
        const fitCenter = fitBox.getCenter(new THREE.Vector3());
        pivot.position.x -= fitCenter.x;
        pivot.position.y -= fitCenter.y;
        pivot.position.z -= fitCenter.z - 0.04;
        pivot.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const mesh = c as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            registerInteractive(mesh, 'toggle-ac', 'Air Conditioner (Animated)');
          }
        });
        acFallbackGroup.clear();
        acFallbackGroup.add(pivot);
        if (gltf.animations && gltf.animations.length > 0) {
          acMixer = new THREE.AnimationMixer(model);
          const acAction = acMixer.clipAction(gltf.animations[0]);
          acAction.setLoop(THREE.LoopRepeat, Infinity);
          acAction.play();
        }
      },
      undefined,
      (err) => {
        console.warn('Failed to load animated air_conditioner.glb:', err);
      }
    );

    // =========================================================================
    // 3. MANGA, HIP HOP, WALKMAN, AMP, Y2K PHONE & VIDEO GAMES POSTERS
    // =========================================================================
    const buildWoodenFrame = (w: number, h: number) => {
      const frame = new THREE.Group();
      const t = 0.045;
      const d = 0.032;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + t * 2, t, d), woodFrameMat);
      topBar.position.set(0, h / 2 + t / 2, 0.005);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(w + t * 2, t, d), woodFrameMat);
      botBar.position.set(0, -h / 2 - t / 2, 0.005);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), woodFrameMat);
      leftBar.position.set(-w / 2 - t / 2, 0, 0.005);
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), woodFrameMat);
      rightBar.position.set(w / 2 + t / 2, 0, 0.005);
      frame.add(topBar, botBar, leftBar, rightBar);
      return frame;
    };

    const posterZoomTargets: Record<string, { pos: THREE.Vector3; target: THREE.Vector3; label: string; windowId: string }> = {};
    let posterIdx = 0;

    // All posters, books, vinyl covers, and textures share roomLoadingMgr so nothing renders black!
    const textureLoader = sharedTexLoader;
    const addImagePoster = (
      x: number,
      y: number,
      z: number,
      ry: number,
      w: number,
      h: number,
      url: string,
      actionId?: string,
      label?: string
    ) => {
      const pKey = `focus-poster-${posterIdx++}`;
      const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      const targetVec = new THREE.Vector3(x, y, z);
      const camPosVec = targetVec.clone().addScaledVector(normal, 1.65);
      const windowId = actionId?.startsWith('enter-') ? actionId.replace('enter-', '') : 'work';
      posterZoomTargets[pKey] = { pos: camPosVec, target: targetVec, label: label || 'Framed Poster', windowId };

      const group = new THREE.Group();
      group.position.set(x, y, z);
      group.rotation.y = ry;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62 })
      );
      mesh.position.z = 0.008;
      let frameGroup = buildWoodenFrame(w, h);
      group.add(mesh, frameGroup);
      roomGroup.add(group);
      registerInteractive(mesh, pKey, `${label || 'Poster'} (Click to Zoom)`);

      const tex = textureLoader.load(url, (loadedTex) => {
        const img = loadedTex.image as { width?: number; height?: number } | undefined;
        if (img && img.width && img.height) {
          const exactW = h * (img.width / img.height);
          mesh.geometry.dispose();
          mesh.geometry = new THREE.PlaneGeometry(exactW, h);
          group.remove(frameGroup);
          frameGroup = buildWoodenFrame(exactW, h);
          group.add(frameGroup);
        }
      });
      tex.colorSpace = THREE.SRGBColorSpace;
      posterTextures.push(tex);
      (mesh.material as THREE.MeshStandardMaterial).map = tex;
      (mesh.material as THREE.MeshStandardMaterial).needsUpdate = true;
      return mesh;
    };

    // Framed wall posters — symmetric generous 38cm gaps around bigger 2.70m wall TV ([-1.35, +1.35])
    addImagePoster(-2.18, 2.28, -2.46, 0, 0.90, 1.18, '/posters/bruce-wayne.jpg', 'enter-about', 'Bruce Wayne — About Haris');
    addImagePoster(2.18, 2.26, -2.46, 0, 0.90, 1.18, '/posters/desk-vibes.jpg', 'enter-work', 'Inspiration & Vibes — View Work');
    addImagePoster(-3.42, 2.24, -2.46, 0, 0.88, 1.15, '/posters/f1.jpg', 'enter-experience', 'F1 APXGP — Experience');
    addImagePoster(-4.16, 2.35, 3.65, Math.PI / 2, 0.90, 1.80, '/posters/gengar.jpg', 'enter-skills', 'Gengar — Creative Vibe');
    addImagePoster(-4.16, 2.35, 1.65, Math.PI / 2, 1.05, 1.45, '/posters/spiderverse.jpg', 'enter-work', 'Spider-Verse — Projects');
    addImagePoster(-4.16, 2.2, -0.7, Math.PI / 2, 1.2, 1.55, '/posters/al-pacino.jpg', 'enter-skills', 'Al Pacino — Alfredo James Pacino');
    addImagePoster(4.16, 2.25, -0.6, -Math.PI / 2, 1.2, 1.55, '/posters/benimaru-tarot.jpg', 'enter-contact', 'Benimaru Shinmon — Contact Desk');

    // =========================================================================
    // 3B. 9.1.6 DOLBY ATMOS SURROUND SYSTEM (9 EAR-LEVEL + 1 LFE SUB + 6 CEILING HEIGHTS)
    // =========================================================================
    const speakerCabinetMat = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.45, metalness: 0.2 });
    const speakerConeMat = new THREE.MeshStandardMaterial({ color: '#2b2e35', roughness: 0.5 });
    const speakerRingMat = new THREE.MeshStandardMaterial({ color: '#d8ee57', roughness: 0.35 });
    const speakerLedMat = new THREE.MeshBasicMaterial({ color: '#333333' });
    const wooferCones: THREE.Mesh[] = [];

    const speakerModelSlots: { grp: THREE.Group; procedural: THREE.Object3D[]; scale: number; label: string }[] = [];
    const addSurroundSpeaker = (x: number, y: number, z: number, ry: number, scale = 1, label = '7.1 Surround Speaker') => {
      const spk = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.34 * scale, 0.2 * scale), speakerCabinetMat);
      box.castShadow = false;
      spk.add(box);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.064 * scale, 0.009 * scale, 12, 24), speakerRingMat);
      ring.position.set(0, -0.04 * scale, 0.102 * scale);
      spk.add(ring);

      const woofer = new THREE.Mesh(new THREE.ConeGeometry(0.056 * scale, 0.024 * scale, 22), speakerConeMat);
      woofer.rotation.x = -Math.PI / 2;
      woofer.position.set(0, -0.04 * scale, 0.094 * scale);
      spk.add(woofer);
      wooferCones.push(woofer);

      const dustCap = new THREE.Mesh(new THREE.SphereGeometry(0.018 * scale, 14, 14), speakerRingMat);
      dustCap.scale.set(1, 1, 0.5);
      dustCap.position.set(0, -0.04 * scale, 0.102 * scale);
      spk.add(dustCap);

      const tweeterRing = new THREE.Mesh(new THREE.TorusGeometry(0.026 * scale, 0.005 * scale, 10, 20), speakerCabinetMat);
      tweeterRing.position.set(0, 0.08 * scale, 0.102 * scale);
      const tweeter = new THREE.Mesh(new THREE.SphereGeometry(0.02 * scale, 14, 14), speakerConeMat);
      tweeter.scale.set(1, 1, 0.45);
      tweeter.position.set(0, 0.08 * scale, 0.101 * scale);
      spk.add(tweeterRing, tweeter);

      const led = new THREE.Mesh(new THREE.BoxGeometry(0.016 * scale, 0.008 * scale, 0.01), speakerLedMat);
      led.position.set(0.06 * scale, 0.12 * scale, 0.102 * scale);
      spk.add(led);

      spk.position.set(x, y, z);
      spk.rotation.y = ry;
      roomGroup.add(spk);
      registerInteractive(box, 'toggle-bgm', `${label} (Click for 9.1.6 Dolby Atmos)`);
      speakerModelSlots.push({ grp: spk, procedural: [box, ring, woofer, dustCap, tweeterRing, tweeter, led], scale, label });
    };

    // Use desk_speaker.glb (bookshelf speaker v2) ONLY for the 2 desk monitor speakers flanking the Mac
    gltfLoader.load(
      '/models/desk_speaker.glb',
      (gltf) => {
        speakerModelSlots
          .filter((slot) => slot.label.includes('Front-Left Monitor') || slot.label.includes('Front-Right Monitor'))
          .forEach(({ grp, procedural, scale, label }) => {
            const model = gltf.scene.clone(true);
            // Woofer front (membrane_alu) faces +X natively — rotate -90° around Y to face straight toward viewer (+Z)
            model.rotation.y = -Math.PI / 2;
            const pivot = new THREE.Group();
            pivot.add(model);
            pivot.updateMatrixWorld(true);
            const rawB = new THREE.Box3().setFromObject(pivot);
            const rawSz = rawB.getSize(new THREE.Vector3());
            if (rawSz.y > 0.0001) {
              pivot.scale.setScalar((0.42 * scale) / rawSz.y);
            }
            pivot.updateMatrixWorld(true);
            const fitB = new THREE.Box3().setFromObject(pivot);
            const fitC = fitB.getCenter(new THREE.Vector3());
            // Seat speaker base flush ON top of the desk (grp.y = 0.815) with zero overhang
            pivot.position.set(-fitC.x, -fitB.min.y, -fitC.z);
            pivot.traverse((c) => {
              if ((c as THREE.Mesh).isMesh) {
                const mesh = c as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                registerInteractive(mesh, 'toggle-bgm', `${label} (Click for Bookshelf Speaker)`);
              }
            });
            procedural.forEach((p) => { p.visible = false; });
            grp.add(pivot);
          });
      },
      undefined,
      (err) => {
        console.warn('GLB load failed:', err);
      }
    );

    // Use wall_speaker.glb rotated upright (portrait rectangle) for wall-mounted 9.1.6 Dolby Atmos speakers
    gltfLoader.load(
      '/models/wall_speaker.glb',
      (gltf) => {
        speakerModelSlots
          .filter(
            (slot) =>
              slot.label.includes('Front-Wide') ||
              slot.label.includes('Side-') ||
              slot.label.includes('Rear-')
          )
          .forEach(({ grp, procedural, scale, label }) => {
            const model = gltf.scene.clone(true);
            const pivot = new THREE.Group();
            pivot.add(model);
            pivot.updateMatrixWorld(true);
            const b0 = new THREE.Box3().setFromObject(pivot);
            const sz0 = b0.getSize(new THREE.Vector3());
            // Ensure upright portrait rectangle (tallest dimension along Y)
            if (sz0.x > sz0.y && sz0.x >= sz0.z) {
              model.rotation.z = Math.PI / 2;
            } else if (sz0.z > sz0.y && sz0.z >= sz0.x) {
              model.rotation.x = Math.PI / 2;
            }
            pivot.updateMatrixWorld(true);
            const rawB = new THREE.Box3().setFromObject(pivot);
            const rawSz = rawB.getSize(new THREE.Vector3());
            if (rawSz.y > 0.0001) {
              pivot.scale.setScalar((0.38 * scale) / rawSz.y);
            }
            pivot.updateMatrixWorld(true);
            const fitB = new THREE.Box3().setFromObject(pivot);
            const fitC = fitB.getCenter(new THREE.Vector3());
            pivot.position.sub(fitC);
            pivot.traverse((c) => {
              if ((c as THREE.Mesh).isMesh) {
                const mesh = c as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                registerInteractive(mesh, 'toggle-bgm', `${label} (Click for 9.1.6 Dolby Atmos)`);
              }
            });
            procedural.forEach((p) => { p.visible = false; });
            grp.add(pivot);
          });
      },
      undefined,
      (err) => {
        console.warn('GLB load failed:', err);
      }
    );

    const addCeilingAtmosSpeaker = (x: number, z: number, label: string) => {
      const atmos = new THREE.Group();
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 24), speakerCabinetMat);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.01, 10, 24), speakerRingMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = -0.025;
      const grille = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.022, 20), speakerConeMat);
      grille.position.y = -0.026;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), speakerLedMat);
      led.position.set(0.10, -0.028, 0);
      atmos.add(housing, trim, grille, led);
      atmos.position.set(x, 4.56, z);
      roomGroup.add(atmos);
      registerInteractive(housing, 'toggle-bgm', `${label} (Click for 9.1.6 Dolby Atmos)`);
    };

    // 2 Desk Monitor Speakers (seated flush on tabletop, facing STRAIGHT toward viewer)
    addSurroundSpeaker(-1.04, 0.815, -0.45, 0, 0.92, '9.1.6 Front-Left Monitor');
    addSurroundSpeaker(0.89, 0.815, -0.45, 0, 0.92, '9.1.6 Front-Right Monitor');
    // All 6 Wall-Mounted Atmos Surround Speakers tucked cleanly into the HIGH UPPER CORNER EDGES of the room
    addSurroundSpeaker(-4.02, 4.18, -2.32, Math.PI / 4, 0.9, '9.1.6 Front-Wide Left');
    addSurroundSpeaker(4.02, 4.18, -2.32, -Math.PI / 4, 0.9, '9.1.6 Front-Wide Right');
    addSurroundSpeaker(-4.05, 4.18, 1.5, Math.PI / 2, 0.95, '9.1.6 Side-Left Surround');
    addSurroundSpeaker(4.05, 4.18, 1.5, -Math.PI / 2, 0.95, '9.1.6 Side-Right Surround');
    addSurroundSpeaker(-4.02, 4.18, 5.26, (3 * Math.PI) / 4, 0.9, '9.1.6 Rear-Left Surround');
    addSurroundSpeaker(4.02, 4.18, 5.26, -(3 * Math.PI) / 4, 0.9, '9.1.6 Rear-Right Surround');
    // Extra floor LFE subwoofer in front of Ferrari F40 removed as requested

    // Circular ceiling yellow-ringed Atmos discs removed cleanly per user request (single centered ceiling_light.glb only)

    // =========================================================================
    // 4. ANTI-DESIGN FURNITURE
    // =========================================================================
    const deskGroup = new THREE.Group();
    const deskMat = new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.45, metalness: 0.15 });
    const deskTopMat = new THREE.MeshStandardMaterial({ color: '#26292c', roughness: 0.35, metalness: 0.2 });

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.07, 1.28), deskTopMat);
    deskTop.position.set(0, 0.78, -0.35);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    deskGroup.add(deskTop);

    const deskFront = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.75, 0.06), deskMat);
    deskFront.position.set(0, 0.375, -0.92);
    deskFront.castShadow = true;
    deskGroup.add(deskFront);

    const deskLeftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 1.15), deskMat);
    deskLeftLeg.position.set(-1.19, 0.375, -0.35);
    deskLeftLeg.castShadow = true;
    deskGroup.add(deskLeftLeg);

    const deskRightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 1.15), deskMat);
    deskRightLeg.position.set(1.19, 0.375, -0.35);
    deskRightLeg.castShadow = true;
    deskGroup.add(deskRightLeg);
    roomGroup.add(deskGroup);

    // Replace procedural desk with optimized high-end computer_desk.glb — widened & deepened so full Mac 128K, keyboard, mouse & speakers sit completely inside tabletop!
    const deskModelSlot = new THREE.Group();
    deskModelSlot.position.set(0, 0, -0.35);
    deskGroup.add(deskModelSlot);
    loadNormalizedGlb('/models/computer_desk.glb', deskModelSlot, {
      fitAxis: 'x',
      targetSize: 2.85,
      groundY: true,
      onLoaded: (box) => {
        deskTop.visible = false;
        deskFront.visible = false;
        deskLeftLeg.visible = false;
        deskRightLeg.visible = false;
        // Increase desk depth along Z so back of Macintosh & front of keyboard/mouse sit comfortably inside the tabletop
        deskModelSlot.scale.z = 1.48;
        // Scale vertically if needed so the tabletop matches existing Macintosh workstation height (~0.815)
        if (box.max.y > 0.1) {
          deskModelSlot.scale.y = 0.815 / box.max.y;
        }
      },
    });

    // 3D Rolling Ergonomic Studio Chair centered in front of the desk (double-click to roll in all directions!)
    const chairGroup = new THREE.Group();
    chairGroup.position.set(0, 0, 1.35);
    chairGroup.rotation.y = 0;
    const chairSwivel = new THREE.Group();
    chairGroup.add(chairSwivel);
    let chairSpinVel = 0;
    let chairVelX = 0;
    let chairVelZ = 0;

    const chromeMat = new THREE.MeshStandardMaterial({ color: '#d4d8df', metalness: 0.85, roughness: 0.18 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#141519', roughness: 0.6 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: '#1d2026', roughness: 0.48, metalness: 0.08 });
    const chairAccentMat = new THREE.MeshStandardMaterial({ color: '#d8ee57', roughness: 0.4 });

    // 5-star caster base (stored in chairBase so GLB replacement hides it cleanly — no duplicate 10-leg base!)
    const chairBase = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.28), chromeMat);
      arm.position.set(Math.sin(ang) * 0.14, 0.065, Math.cos(ang) * 0.14);
      arm.rotation.y = ang;
      arm.rotation.x = 0.08;
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 12), wheelMat);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(Math.sin(ang) * 0.27, 0.026, Math.cos(ang) * 0.27);
      chairBase.add(arm, caster);
    }
    const gasCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.36, 14), chromeMat);
    gasCylinder.position.y = 0.25;
    chairBase.add(gasCylinder);
    chairGroup.add(chairBase);

    // Contoured seat, armrests, and curved backrest
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.45), leatherMat);
    seatCushion.position.set(0, 0.45, 0);
    seatCushion.castShadow = true;
    const seatTrim = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.014, 0.46), chairAccentMat);
    seatTrim.position.set(0, 0.42, 0);
    const spineBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.035), chromeMat);
    spineBar.position.set(0, 0.58, 0.22);
    spineBar.rotation.x = -0.14;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.065), leatherMat);
    backrest.position.set(0, 0.78, 0.23);
    backrest.rotation.x = -0.12;
    backrest.castShadow = true;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.055), leatherMat);
    headrest.position.set(0, 1.09, 0.255);
    headrest.rotation.x = -0.08;
    [-1, 1].forEach((s) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.19, 0.028), chromeMat);
      post.position.set(s * 0.245, 0.54, 0.02);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.028, 0.25), leatherMat);
      pad.position.set(s * 0.245, 0.64, 0.01);
      chairSwivel.add(post, pad);
    });
    chairSwivel.add(seatCushion, seatTrim, spineBar, backrest, headrest);
    const oldChairParts = [...chairSwivel.children];
    roomGroup.add(chairGroup);
    registerInteractive(seatCushion, 'spin-chair', 'Red Gaming Chair (Click to Spin!)');
    registerInteractive(backrest, 'spin-chair', 'Red Gaming Chair (Click to Spin!)');
    loadNormalizedGlb('/models/gaming_chair.glb', chairSwivel, {
      fitAxis: 'y',
      targetSize: 1.22,
      rotY: Math.PI,
      groundY: true,
      actionId: 'spin-chair',
      label: 'Red Gaming Chair (Click to Spin!)',
      onLoaded: () => {
        chairBase.visible = false;
        oldChairParts.forEach((p) => { p.visible = false; });
      },
    });

    const signGroup = new THREE.Group();
    const cautionTex = createCautionSignTexture();
    posterTextures.push(cautionTex);
    const yellowPlastic = new THREE.MeshStandardMaterial({ color: '#e8b923', roughness: 0.4 });
    const cautionFaceMat = new THREE.MeshStandardMaterial({ map: cautionTex, roughness: 0.45 });
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 0.025), yellowPlastic);
    legA.position.set(0, 0.24, 0.08);
    legA.rotation.x = -0.22;
    legA.castShadow = true;
    const faceA = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.46), cautionFaceMat);
    faceA.position.set(0, 0, 0.014);
    legA.add(faceA);

    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 0.025), yellowPlastic);
    legB.position.set(0, 0.24, -0.08);
    legB.rotation.x = 0.22;
    legB.castShadow = true;
    const faceB = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.46), cautionFaceMat);
    faceB.position.set(0, 0, -0.014);
    faceB.rotation.y = Math.PI;
    legB.add(faceB);

    signGroup.add(legA, legB);
    signGroup.position.set(-1.42, 0, 0.65);
    signGroup.rotation.y = 0.35;
    roomGroup.add(signGroup);
    registerInteractive(legA, 'enter-disclaimer', 'Parody & Fair-Use Disclaimer');

    // Upgrade caution sign to high-end warning_signboard.glb
    const signModelSlot = new THREE.Group();
    signGroup.add(signModelSlot);
    loadNormalizedGlb('/models/warning_signboard.glb', signModelSlot, {
      fitAxis: 'y',
      targetSize: 0.56,
      groundY: true,
      actionId: 'enter-disclaimer',
      label: 'Parody & Fair-Use Disclaimer',
      onLoaded: () => {
        legA.visible = false;
        legB.visible = false;
      },
    });

    const shelfGroup = new THREE.Group();
    const shelfMetal = new THREE.MeshStandardMaterial({ color: '#d8d6ce', roughness: 0.5 });
    const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.75, 0.05), shelfMetal);
    shelfBack.position.set(0, 0.875, 0);
    shelfBack.castShadow = true;
    shelfGroup.add(shelfBack);
    const shelfPlanks: THREE.Mesh[] = [];
    for (let s = 0; s < 4; s++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.04, 0.42), shelfMetal);
      plank.position.set(0, 0.22 + s * 0.44, 0.19);
      plank.castShadow = true;
      shelfGroup.add(plank);
      shelfPlanks.push(plank);
    }

    // Replace white backing/planks with the 3-row high-end storage_racks.glb
    const rightRackSlot = new THREE.Group();
    shelfGroup.add(rightRackSlot);
    loadNormalizedGlb('/models/storage_racks.glb', rightRackSlot, {
      fitAxis: 'y',
      targetSize: 1.82,
      groundY: true,
      actionId: 'focus-rack',
      label: 'Projects & Collectibles Rack (Click to Zoom)',
      onLoaded: () => {
        shelfBack.visible = false;
        shelfPlanks.forEach((p) => { p.visible = false; });
      },
    });

    // 3 Featured Books seated uniformly flush on the middle shelf plank (measured top Y = 0.891m, book height = 0.35m)
    const shelfBooks: { mesh: THREE.Group; baseY: number }[] = [];
    const booksSpec = [
      { title: 'AMERICAN PSYCHO', author: 'BRET EASTON ELLIS', bg: '#ffffff', accent: '#d93829', coverUrl: '/books/american-psycho.jpg', x: -0.38, y: 1.066, z: 0.20 },
      { title: 'FIGHT CLUB', author: 'CHUCK PALAHNIUK', bg: '#f28ca6', accent: '#ffffff', coverUrl: '/books/fight-club.jpg', x: 0.0, y: 1.066, z: 0.20 },
      { title: 'SLAM DUNK VOL. 1', author: 'TAKEHIKO INOUE', bg: '#f7f4eb', accent: '#e03a3e', coverUrl: '/books/manga.png', x: 0.38, y: 1.066, z: 0.20 },
    ];
    const pagesMat = new THREE.MeshStandardMaterial({ color: '#f3efe4', roughness: 0.7 });
    const bookEntries: { grp: THREE.Group; procedural: THREE.Object3D[]; bk: (typeof booksSpec)[number] }[] = [];
    booksSpec.forEach((bk, idx) => {
      const bookGrp = new THREE.Group();
      const coverTex = textureLoader.load(bk.coverUrl);
      coverTex.colorSpace = THREE.SRGBColorSpace;
      posterTextures.push(coverTex);
      // Real 3D hardcover book fallback (replaced by high-end book.glb with same front cover image)
      const pageBlock = new THREE.Mesh(new THREE.BoxGeometry(0.188, 0.266, 0.033), pagesMat);
      pageBlock.position.set(0.004, 0, 0);
      const coverMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.20, 0.28, 0.006),
        new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.4 })
      );
      coverMesh.position.z = 0.0205;
      coverMesh.castShadow = true;
      const backBoard = new THREE.Mesh(
        new THREE.BoxGeometry(0.20, 0.28, 0.006),
        new THREE.MeshStandardMaterial({ color: bk.bg, roughness: 0.5 })
      );
      backBoard.position.z = -0.0205;
      const spineMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0235, 0.0235, 0.28, 16),
        new THREE.MeshStandardMaterial({ color: bk.accent, roughness: 0.45 })
      );
      spineMesh.position.x = -0.098;
      spineMesh.scale.set(0.55, 1, 1);
      bookGrp.add(pageBlock, coverMesh, backBoard, spineMesh);
      const liftedY = bk.y;
      bookGrp.position.set(bk.x, liftedY, bk.z);
      bookGrp.rotation.y = 0;
      bookGrp.rotation.x = 0;
      shelfGroup.add(bookGrp);
      shelfBooks.push({ mesh: bookGrp, baseY: liftedY });
      registerInteractive(coverMesh, 'focus-rack', `${bk.title} — ${bk.author}`);
      bookEntries.push({ grp: bookGrp, procedural: [pageBlock, coverMesh, backBoard, spineMesh], bk });
    });

    // Upgrade all 6 books to high-end book.glb while keeping each book's existing front cover image
    gltfLoader.load(
      '/models/book.glb',
      (gltf) => {
        bookEntries.forEach(({ grp, procedural, bk }) => {
          const model = gltf.scene.clone(true);
          const pivot = new THREE.Group();
          model.rotation.x = Math.PI / 2;
          pivot.add(model);
          pivot.updateMatrixWorld(true);
          const rawB = new THREE.Box3().setFromObject(pivot);
          const rawSz = rawB.getSize(new THREE.Vector3());
          if (rawSz.y > 0.0001) {
            pivot.scale.setScalar(0.35 / rawSz.y);
          }
          pivot.updateMatrixWorld(true);
          const fitB = new THREE.Box3().setFromObject(pivot);
          const fitC = fitB.getCenter(new THREE.Vector3());
          pivot.position.sub(fitC);

          const glbCoverTex = textureLoader.load(bk.coverUrl);
          glbCoverTex.colorSpace = THREE.SRGBColorSpace;
          glbCoverTex.flipY = true;
          posterTextures.push(glbCoverTex);

          pivot.traverse((c) => {
            if (!(c as THREE.Mesh).isMesh) return;
            const mesh = c as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mat = mesh.material as THREE.MeshStandardMaterial;
            const matName = (mat?.name || '').toLowerCase();
            if (matName.includes('front')) {
              mesh.material = new THREE.MeshStandardMaterial({
                map: glbCoverTex,
                color: '#ffffff',
                roughness: 0.36,
                metalness: 0.05,
              });
              registerInteractive(mesh, 'focus-rack', `${bk.title} — ${bk.author}`);
            } else if (matName.includes('side')) {
              mesh.material = new THREE.MeshStandardMaterial({
                color: bk.accent,
                roughness: 0.45,
                metalness: 0.05,
              });
            } else if (matName.includes('back')) {
              mesh.material = new THREE.MeshStandardMaterial({
                color: bk.bg,
                roughness: 0.5,
                metalness: 0.04,
              });
            } else {
              mesh.material = mat.clone();
            }
          });

          procedural.forEach((p) => { p.visible = false; });
          grp.add(pivot);
        });
      },
      undefined,
      (err) => {
        console.warn('GLB load failed:', err);
      }
    );

    // Top Shelf Vinyl Collection: Bully (Kanye West / Ye), Octane (Don Toliver), Iceman (Drake)
    const vinylSpecs: { id: 'bully' | 'octane' | 'iceman'; coverUrl: string; label: string; color: string; x: number }[] = [
      { id: 'bully', coverUrl: '/vinyls/bully.jpg', label: 'Bully — Kanye West (Vinyl LP)', color: '#d4d4d8', x: -0.44 },
      { id: 'octane', coverUrl: '/vinyls/octane.jpg', label: 'Octane — Don Toliver (Vinyl LP)', color: '#ea580c', x: -0.02 },
      { id: 'iceman', coverUrl: '/vinyls/iceman.jpg', label: 'Iceman — Drake (Vinyl LP)', color: '#38bdf8', x: 0.40 },
    ];
    const vinylDiscMat = new THREE.MeshStandardMaterial({ color: '#0c0d10', roughness: 0.22, metalness: 0.35 });
    const vinylEntries: { grp: THREE.Group; proceduralDisc: THREE.Object3D[]; vn: (typeof vinylSpecs)[number] }[] = [];
    vinylSpecs.forEach((vn, idx) => {
      const vnGrp = new THREE.Group();
      const vTex = textureLoader.load(vn.coverUrl);
      vTex.colorSpace = THREE.SRGBColorSpace;
      posterTextures.push(vTex);
      const sleeve = new THREE.Mesh(
        new THREE.BoxGeometry(0.275, 0.275, 0.012),
        [
          new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6 }),
          new THREE.MeshStandardMaterial({ color: vn.color, roughness: 0.5 }),
          new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6 }),
          new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6 }),
          new THREE.MeshStandardMaterial({ map: vTex, roughness: 0.38 }),
          new THREE.MeshStandardMaterial({ color: '#111216', roughness: 0.6 }),
        ]
      );
      sleeve.castShadow = true;

      // Grooved black 12" vinyl disc peeking out of the right side of the sleeve
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.004, 28), vinylDiscMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0.055, 0, -0.001);
      const discLabel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, 0.005, 20),
        new THREE.MeshStandardMaterial({ color: vn.color, roughness: 0.4 })
      );
      discLabel.rotation.x = Math.PI / 2;
      discLabel.position.set(0.055, 0, -0.001);

      vnGrp.add(sleeve, disc, discLabel);
      // Seated uniformly flush on the top shelf plank (measured top Y = 1.708m, sleeve height = 0.275m)
      vnGrp.position.set(vn.x, 1.846, 0.20);
      vnGrp.rotation.x = 0;
      vnGrp.rotation.y = 0;
      shelfGroup.add(vnGrp);
      shelfBooks.push({ mesh: vnGrp, baseY: 1.846 });
      registerInteractive(sleeve, 'focus-rack', vn.label);
      vinylEntries.push({ grp: vnGrp, proceduralDisc: [disc, discLabel], vn });
    });

    // Upgrade vinyl discs to high-end vinyl_record.glb disc geometry while preserving exact album cover sleeves
    gltfLoader.load(
      '/models/vinyl_record.glb',
      (gltf) => {
        let discTemplate: THREE.Mesh | null = null;
        gltf.scene.traverse((c) => {
          if (discTemplate || !(c as THREE.Mesh).isMesh) return;
          if ((c.name || '').toLowerCase().includes('vinilo')) {
            discTemplate = c as THREE.Mesh;
          }
        });
        if (!discTemplate) return;
        const srcDisc = discTemplate as THREE.Mesh;
        vinylEntries.forEach(({ grp, proceduralDisc, vn }) => {
          const dClone = srcDisc.clone(true);
          const pivot = new THREE.Group();
          pivot.add(dClone);
          pivot.updateMatrixWorld(true);
          const rawB = new THREE.Box3().setFromObject(pivot);
          const rawSz = rawB.getSize(new THREE.Vector3());
          // Align thin axis along Z so the vinyl record stands flat beside the square sleeve
          if (rawSz.x <= rawSz.y && rawSz.x <= rawSz.z) {
            dClone.rotation.y = Math.PI / 2;
          } else if (rawSz.y <= rawSz.x && rawSz.y <= rawSz.z) {
            dClone.rotation.x = Math.PI / 2;
          }
          pivot.updateMatrixWorld(true);
          const rotB = new THREE.Box3().setFromObject(pivot);
          const rotSz = rotB.getSize(new THREE.Vector3());
          const diam = Math.max(rotSz.x, rotSz.y);
          if (diam > 0.0001) {
            const s = 0.252 / diam;
            const zScale = 0.004 / Math.max(0.0001, rotSz.z);
            pivot.scale.set(s, s, zScale);
          }
          pivot.updateMatrixWorld(true);
          const fitB = new THREE.Box3().setFromObject(pivot);
          const fitC = fitB.getCenter(new THREE.Vector3());
          // Place flattened vinyl disc cleanly behind the sleeve, peeking out to the right
          pivot.position.set(0.075 - fitC.x, -fitC.y, -0.012 - fitC.z);
          dClone.material = new THREE.MeshStandardMaterial({
            color: '#0e0f12',
            roughness: 0.18,
            metalness: 0.42,
          });
          dClone.castShadow = true;

          const labelCap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.044, 0.044, 0.006, 24),
            new THREE.MeshStandardMaterial({ color: vn.color, roughness: 0.35 })
          );
          labelCap.rotation.x = Math.PI / 2;
          labelCap.position.set(0.075, 0, -0.012);

          proceduralDisc.forEach((p) => { p.visible = false; });
          grp.add(pivot, labelCap);
        });
      },
      undefined,
      (err) => {
        console.warn('GLB load failed:', err);
      }
    );

    // Bottom Shelf Showpiece: High-End 1:18 Scale Ferrari F40 Diecast centered symmetrically on bottom plank (top Y = 0.068m)
    const f40Group = new THREE.Group();
    f40Group.position.set(0.0, 0.072, 0.20);
    const f40Fallback = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.18, 0.34),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.25 })
    );
    f40Fallback.position.y = 0.09;
    f40Group.add(f40Fallback);
    shelfGroup.add(f40Group);
    loadNormalizedGlb('/models/ferrari_f40.glb', f40Group, {
      fitAxis: 'max',
      targetSize: 1.18,
      rotY: Math.PI / 2,
      groundY: true,
      actionId: 'focus-rack',
      label: 'Ferrari F40 (1:18 Scale Diecast) — Click to Zoom Rack',
      onLoaded: () => {
        f40Fallback.visible = false;
      },
    });
    registerInteractive(f40Fallback, 'focus-rack', 'Ferrari F40 (1:18 Scale Diecast) — Click to Zoom Rack');

    shelfGroup.position.set(2.96, 0, -1.78);
    shelfGroup.rotation.y = -0.32;
    roomGroup.add(shelfGroup);
    registerInteractive(shelfBack, 'focus-rack', 'Projects & Collectibles Rack (Click to Zoom)');

    // Left Studio Storage Rack + 7 Jumping 3D Retro Tech Objects (Walkman, CD Player, IEM, Game Boy, Cassette, Sci-Fi Walkman, VHS Tape)
    const fridgeGroup = new THREE.Group();
    fridgeGroup.position.set(-2.55, 0, -1.85);
    fridgeGroup.rotation.y = 0.25;
    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 0.78),
      new THREE.MeshStandardMaterial({ color: '#d7d5cc', roughness: 0.45 })
    );
    fridge.position.y = 0.475;
    fridge.castShadow = true;
    fridge.receiveShadow = true;
    fridgeGroup.add(fridge);
    roomGroup.add(fridgeGroup);
    registerInteractive(fridge, 'focus-deck', 'Retro Tech Shelf (Click to Zoom)');

    const deckGroup = new THREE.Group();
    deckGroup.position.set(-2.55, 0.95, -1.85);
    deckGroup.rotation.y = 0.25;
    roomGroup.add(deckGroup);
    let deckFocusY = 1.02;

    loadNormalizedGlb('/models/cupboard_desk.glb', fridgeGroup, {
      fitAxis: 'y',
      targetSize: 0.96,
      rotY: -Math.PI / 2,
      groundY: true,
      actionId: 'focus-deck',
      label: 'Retro Tech Cupboard Desk (Click to Zoom)',
      onLoaded: (box) => {
        fridge.visible = false;
        // Seat all retro tech objects flush on top of the waist-high cupboard desk
        deckGroup.position.y = Math.max(0.28, box.max.y);
        deckFocusY = deckGroup.position.y + 0.12;
      },
    });

    const jumpingTech: { mesh: THREE.Group; baseY: number }[] = [];
    const registerTechJump = (
      grp: THREE.Group,
      x: number,
      z: number,
      label: string,
      glbName?: string,
      normalizedSize?: number
    ) => {
      const baseY = normalizedSize ? 0.0 : 0.09;
      grp.position.set(x, baseY, z);
      deckGroup.add(grp);
      jumpingTech.push({ mesh: grp, baseY });
      if (glbName && normalizedSize) {
        loadNormalizedGlb(`/models/${glbName}`, grp, {
          fitAxis: 'max',
          targetSize: normalizedSize,
          groundY: true,
          actionId: 'focus-deck',
          label: `${label} (Click to Zoom Shelf)`,
        });
      } else if (glbName) {
        void tryLoadBlenderGlb(`/models/${glbName}`, grp, 1, 'focus-deck', `${label} (Click to Zoom Shelf)`);
      }
      grp.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          registerInteractive(child, 'focus-deck', `${label} (Click to Zoom Shelf)`);
        }
      });
    };

    const walkmanGrp = new THREE.Group();
    walkmanGrp.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.045), new THREE.MeshStandardMaterial({ color: '#2148a8', roughness: 0.35 })),
      (() => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.047), new THREE.MeshStandardMaterial({ color: '#d5d8de', metalness: 0.5 }));
        trim.position.x = -0.05;
        return trim;
      })(),
      (() => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.008), new THREE.MeshStandardMaterial({ color: '#111318' }));
        win.position.set(0.02, 0.01, 0.024);
        return win;
      })()
    );
    registerTechJump(walkmanGrp, -0.44, -0.05, 'Classic Sony Walkman', 'walkman.glb', 0.23);

    const cdGrp = new THREE.Group();
    const cdBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.032, 24), new THREE.MeshStandardMaterial({ color: '#c4c7ce', metalness: 0.6, roughness: 0.25 }));
    const cdDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.035, 24), new THREE.MeshStandardMaterial({ color: '#7dd3fc', metalness: 0.85, roughness: 0.15 }));
    cdGrp.add(cdBody, cdDisc);
    cdGrp.rotation.x = 0.22;
    registerTechJump(cdGrp, 0.0, -0.14, 'Portable CD Player & Disc', 'cd_player.glb', 0.26);

    // Wired IEM earphones removed as requested

    const gbGrp = new THREE.Group();
    gbGrp.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.20, 0.04), new THREE.MeshStandardMaterial({ color: '#d6d2c4', roughness: 0.45 })),
      (() => {
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.008), new THREE.MeshStandardMaterial({ color: '#7d9b38' }));
        scr.position.set(0, 0.042, 0.02);
        return scr;
      })(),
      (() => {
        const btnA = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12), new THREE.MeshStandardMaterial({ color: '#a81c4b' }));
        btnA.rotation.x = Math.PI / 2;
        btnA.position.set(0.035, -0.04, 0.022);
        return btnA;
      })()
    );
    registerTechJump(gbGrp, 0.44, -0.05, 'Classic Game Boy', 'game_boy.glb', 0.23);

    const cassGrp = new THREE.Group();
    cassGrp.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.022), new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.4 })),
      (() => {
        const lbl = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.024), new THREE.MeshStandardMaterial({ color: '#f5821f' }));
        lbl.position.y = 0.008;
        return lbl;
      })()
    );
    registerTechJump(cassGrp, -0.36, 0.16, 'Retro Cassette Tape', 'cassette_tape.glb', 0.22);

    const memGrp = new THREE.Group();
    memGrp.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.11, 0.018), new THREE.MeshStandardMaterial({ color: '#454852', roughness: 0.45 })),
      (() => {
        const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.02), new THREE.MeshStandardMaterial({ color: '#d8ee57' }));
        sticker.position.y = -0.01;
        return sticker;
      })()
    );
    registerTechJump(memGrp, 0.02, 0.08, 'Concept MP3 Player', 'mp3_player.glb', 0.24);

    const vcrGrp = new THREE.Group();
    vcrGrp.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.032), new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.5 })),
      (() => {
        const lbl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.034), new THREE.MeshStandardMaterial({ color: '#f5f2e8' }));
        lbl.position.y = 0.01;
        return lbl;
      })()
    );
    registerTechJump(vcrGrp, 0.44, 0.10, 'VHS / VCR Tape', 'vcr_tape.glb', 0.26);

    // Black floor mat/rug removed — clean marble tile floor runs uninterrupted under the computer desk

    // =========================================================================
    // 5. PRISTINE 3D APPLE MACINTOSH + ANIMATED KEYBOARD + MOUSE + REMOTE
    // =========================================================================
    const macStation = new THREE.Group();
    macStation.position.set(0, 0.815, -0.42);
    macStation.scale.setScalar(1.0);
    scene.add(macStation);

    const beigeMat = new THREE.MeshStandardMaterial({ color: '#e2dbcc', roughness: 0.42, metalness: 0.04 });
    const beigeBevelMat = new THREE.MeshStandardMaterial({ color: '#d5cdbd', roughness: 0.48, metalness: 0.04 });
    const beigeDarkMat = new THREE.MeshStandardMaterial({ color: '#b4ac9b', roughness: 0.55 });
    const darkPlasticMat = new THREE.MeshStandardMaterial({ color: '#1e2022', roughness: 0.45 });

    const macBodyGroup = new THREE.Group();
    macBodyGroup.position.set(0, 0, -0.02);
    macStation.add(macBodyGroup);

    const macPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.52), beigeDarkMat);
    macPlinth.position.set(0, 0.03, -0.01);
    macPlinth.castShadow = true;

    // Authentic 1984 Macintosh rear/side I/O panel (USB, Serial, Floppy DB-19, Audio Jack, IEC Power Socket + Power Cable)
    const ioPortMat = new THREE.MeshStandardMaterial({ color: '#27292e', roughness: 0.45, metalness: 0.55 });
    const ioMetalMat = new THREE.MeshStandardMaterial({ color: '#b4bac2', roughness: 0.28, metalness: 0.85 });
    const rearIoPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.018), darkPlasticMat);
    rearIoPlate.position.set(0, 0.14, -0.268);
    macBodyGroup.add(rearIoPlate);
    // Serial / Floppy / USB ports
    [-0.22, -0.11, 0.0, 0.10].forEach((px, pi) => {
      const pShell = new THREE.Mesh(
        new THREE.BoxGeometry(pi === 3 ? 0.042 : 0.068, 0.032, 0.022),
        ioMetalMat
      );
      pShell.position.set(px, 0.14, -0.275);
      const pRecess = new THREE.Mesh(
        new THREE.BoxGeometry(pi === 3 ? 0.032 : 0.056, 0.02, 0.025),
        ioPortMat
      );
      pRecess.position.set(px, 0.14, -0.276);
      macBodyGroup.add(pShell, pRecess);
    });
    // 3.5mm Audio jack
    const audioJack = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.024, 12), ioMetalMat);
    audioJack.rotation.x = Math.PI / 2;
    audioJack.position.set(0.18, 0.14, -0.275);
    // IEC Power socket + braided power cord running down back of desk
    const pwrSocket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.044, 0.028), darkPlasticMat);
    pwrSocket.position.set(0.255, 0.14, -0.275);
    const pwrCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.255, 0.14, -0.29),
      new THREE.Vector3(0.28, 0.08, -0.44),
      new THREE.Vector3(0.32, -0.02, -0.58),
      new THREE.Vector3(0.22, -0.22, -0.66),
    ]);
    const pwrCable = new THREE.Mesh(
      new THREE.TubeGeometry(pwrCurve, 16, 0.011, 8, false),
      new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.6 })
    );
    macBodyGroup.add(audioJack, pwrSocket, pwrCable);
    macBodyGroup.add(macPlinth);

    const cabShape = new THREE.Shape();
    const cw = 0.445;
    const ch = 0.375;
    cabShape.moveTo(-cw, -ch);
    cabShape.lineTo(cw, -ch);
    cabShape.lineTo(cw, ch);
    cabShape.lineTo(-cw, ch);
    cabShape.closePath();

    const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    cabGeo.center();
    const macCabinet = new THREE.Mesh(cabGeo, beigeMat);
    // Keep clean matte putty-beige chassis fallback while loading real Macintosh 128K (mac_128k.glb)
    beigeMat.color.set('#e4decf');
    beigeMat.roughness = 0.56;
    macCabinet.position.set(0, 0.445, 0);
    macCabinet.castShadow = true;
    macCabinet.receiveShadow = true;
    macBodyGroup.add(macCabinet);

    // Real 3D Gaming Laptop (2.06 MB optimized meshopt + WebP) — replaces old Macintosh 128K, keyboard, mouse, floppy & cables!
    const mac128kSlot = new THREE.Group();
    macBodyGroup.add(mac128kSlot);
    let activeCrtW = 1.20;
    let activeCrtH = 0.66;
    let floppyEjectZ = 0.36;
    let floppyInsertZ = 0.19;
    const mac128kMouseParts: { mesh: THREE.Object3D; baseX: number }[] = [];
    const laptopRgbLight = new THREE.PointLight('#38bdf8', 0, 2.2);
    laptopRgbLight.position.set(0, 0.08, 0.45);
    macBodyGroup.add(laptopRgbLight);

    // Legacy procedural Mac parts are hidden synchronously below once all groups are created
    macCabinet.visible = false;

    // Vegeta Ultra Ego Action Figure placed cleanly to the RIGHT of the right speaker with generous gap inside desk edge
    const vegetaSlot = new THREE.Group();
    vegetaSlot.position.set(1.24, 0.815, -0.35);
    roomGroup.add(vegetaSlot);
    loadNormalizedGlb('/models/vegeta_ultra_ego.glb', vegetaSlot, {
      fitAxis: 'y',
      targetSize: 0.40,
      groundY: true,
      actionId: 'focus-vegeta',
      label: 'Vegeta Ultra Ego Figure (Click to Zoom · 360°)',
    });

    // ROG Strix G16 Gaming Laptop (3.53 MB) — exact 4-vertex LCD quad (Object_512) tilted -18.00°
    gltfLoader.load(
      '/models/rog_strix_g16.glb',
      (gltf) => {
        const model = gltf.scene;
        // Native keyboard/screen already faces straight toward viewer (+Z)!
        model.traverse((c) => {
          if (!(c as THREE.Mesh).isMesh) return;
          const mesh = c as THREE.Mesh;
          if (mesh.name === 'Object_512') {
            // Hide the baked static wallpaper quad — our live canvas + OS overlay replaces it millimeter-exact!
            mesh.visible = false;
            return;
          }
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          registerInteractive(mesh, 'enter-os', 'Laptop — Click to Enter');
        });

        const pivot = new THREE.Group();
        pivot.add(model);
        pivot.updateMatrixWorld(true);

        const rawB = new THREE.Box3().setFromObject(pivot);
        const rawSz = rawB.getSize(new THREE.Vector3());
        if (rawSz.x > 0.0001) {
          pivot.scale.setScalar(1.30 / rawSz.x);
        }
        pivot.updateMatrixWorld(true);

        const fitB = new THREE.Box3().setFromObject(pivot);
        const fitC = fitB.getCenter(new THREE.Vector3());
        pivot.position.set(-fitC.x, -fitB.min.y, -fitC.z);
        pivot.updateMatrixWorld(true);

        mac128kSlot.add(pivot);
        macBodyGroup.updateMatrixWorld(true);

        // Seat live LCD display plane millimeter-exact onto Object_512 (tilted -18.00° backward, aspect 1.5648)
        activeCrtW = 1.2297;
        activeCrtH = 0.7859;
        crtScreenMesh.geometry.dispose();
        crtScreenMesh.geometry = new THREE.PlaneGeometry(activeCrtW, activeCrtH);
        const lidCenterLocal = new THREE.Vector3(0, 0.5040, -0.4285);
        crtScreenMesh.position.copy(lidCenterLocal);
        crtScreenMesh.rotation.set(-0.31416, 0, 0);
        crtScreenMesh.visible = true;
        crtScreenMesh.updateWorldMatrix(true, false);

        const screenWorld = new THREE.Vector3();
        const screenQuat = new THREE.Quaternion();
        crtScreenMesh.getWorldPosition(screenWorld);
        crtScreenMesh.getWorldQuaternion(screenQuat);
        const screenNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(screenQuat).normalize();
        const initAspect = container.clientWidth / Math.max(1, container.clientHeight);
        const tanV = Math.tan(THREE.MathUtils.degToRad(42) / 2);
        const dist = Math.max((activeCrtH * 0.60) / tanV, (activeCrtW * 0.60) / (tanV * Math.max(0.5, initAspect)));
        macPose = {
          pos: screenWorld.clone().addScaledVector(screenNormal, dist),
          target: screenWorld.clone(),
          fov: 42,
        };
        const osAnchor = hotspotAnchors.find((h) => h.id === 'mac-os');
        if (osAnchor) {
          const topEdge = new THREE.Vector3(0, activeCrtH * 0.64, 0).applyMatrix4(crtScreenMesh.matrixWorld);
          osAnchor.pos.copy(topEdge);
        }
      },
      undefined,
      (err) => {
        console.warn('GLB load failed:', err);
      }
    );

    const lowerChin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.03), beigeBevelMat);
    lowerChin.position.set(0, 0.145, 0.245);
    macBodyGroup.add(lowerChin);

    const handleRecess = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.07), beigeDarkMat);
    handleRecess.position.set(0, 0.835, 0.08);
    macBodyGroup.add(handleRecess);

    for (let i = -5; i <= 5; i++) {
      const topVent = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.28), beigeDarkMat);
      topVent.position.set(i * 0.065, 0.835, -0.10);
      macBodyGroup.add(topVent);
    }

    [-0.465, 0.465].forEach((sx) => {
      for (let v = 0; v < 7; v++) {
        const sVent = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.24), beigeDarkMat);
        sVent.position.set(sx, 0.60 - v * 0.026, -0.02);
        macBodyGroup.add(sVent);
      }
    });

    // Rear Macintosh 128K/Plus Connectivity (Top Louvers, Spec Plate, Power Cord & Bottom I/O Ports)
    const portMetalMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', metalness: 0.75, roughness: 0.3 });
    const macRearCableMat = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.62 });
    const rearLabelMat = new THREE.MeshStandardMaterial({ color: '#e5e5e0', roughness: 0.6 });

    // Rear top shoulder vent louvers (left & right of carrying handle)
    for (const side of [-1, 1]) {
      for (let lv = 0; lv < 5; lv++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.022), beigeDarkMat);
        louver.position.set(side * 0.28, 0.775 - lv * 0.022, -0.262);
        macBodyGroup.add(louver);
      }
    }

    // Rear spec plate + right-side programmer/battery compartment
    const rearSpecPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.006), rearLabelMat);
    rearSpecPlate.position.set(0.06, 0.44, -0.264);
    const batteryDoor = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.012), beigeDarkMat);
    batteryDoor.position.set(0.35, 0.60, -0.262);
    macBodyGroup.add(rearSpecPlate, batteryDoor);

    // Rear AC power switch + IEC socket + power cord dropping behind desk
    const pwrSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.065, 0.018), darkPlasticMat);
    pwrSwitch.position.set(0.35, 0.38, -0.264);
    const iecSocket = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.024), darkPlasticMat);
    iecSocket.position.set(0.35, 0.24, -0.266);
    const pwrCordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.35, 0.24, -0.28),
      new THREE.Vector3(0.35, 0.12, -0.34),
      new THREE.Vector3(0.35, 0.02, -0.39),
      new THREE.Vector3(0.35, -0.18, -0.44),
    ]);
    const pwrCord = new THREE.Mesh(new THREE.TubeGeometry(pwrCordCurve, 16, 0.012, 10, false), macRearCableMat);
    macBodyGroup.add(pwrSwitch, iecSocket, pwrCord);

    // 4 Bottom Rear D-Sub I/O Ports (Mouse, Ext Floppy, Printer, Modem) with silver standoffs
    [-0.25, -0.09, 0.07, 0.23].forEach((px) => {
      const portHousing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.038, 0.014), darkPlasticMat);
      portHousing.position.set(px, 0.095, -0.264);
      const portRim = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.028, 0.018), portMetalMat);
      portRim.position.set(px, 0.095, -0.265);
      macBodyGroup.add(portHousing, portRim);
    });

    const bezelOuter = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.03), beigeBevelMat);
    bezelOuter.position.set(0, 0.535, 0.252);
    macBodyGroup.add(bezelOuter);

    const bezelInner = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.485, 0.02), darkPlasticMat);
    bezelInner.position.set(0, 0.535, 0.260);
    macBodyGroup.add(bezelInner);

    const crtCanvas = document.createElement('canvas');
    // Match exact ROG Strix G16 LCD aspect ratio (1.5648) at crisp high resolution
    crtCanvas.width = isMobileOrTablet ? 960 : 1280;
    crtCanvas.height = isMobileOrTablet ? 614 : 818;
    const crtCtx = crtCanvas.getContext('2d')!;
    const crtTex = new THREE.CanvasTexture(crtCanvas);
    crtTex.colorSpace = THREE.SRGBColorSpace;
    crtTex.generateMipmaps = true;
    crtTex.minFilter = THREE.LinearMipmapLinearFilter;
    crtTex.magFilter = THREE.LinearFilter;
    crtTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const crtMat = new THREE.MeshPhysicalMaterial({
      map: crtTex,
      emissiveMap: crtTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.85,
      roughness: 0.88,
      metalness: 0.0,
      clearcoat: 0.0,
      clearcoatRoughness: 1.0,
    });
    const crtWidth = 0.775;
    const crtHeight = 0.465;
    const crtScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(crtWidth, crtHeight), crtMat);
    crtScreenMesh.position.set(0, 0.535, 0.273);
    macBodyGroup.add(crtScreenMesh);
    registerInteractive(crtScreenMesh, 'enter-os', 'Click Screen to Enter');

    const appleColors = ['#61bb46', '#fdb827', '#f5821f', '#e03a3e', '#963d97', '#009ddc'];
    appleColors.forEach((col, idx) => {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.038, 0.0065, 0.01),
        new THREE.MeshBasicMaterial({ color: col })
      );
      stripe.position.set(-0.36, 0.215 - idx * 0.0065, 0.266);
      macBodyGroup.add(stripe);
    });

    const floppySlot = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.018, 0.02), darkPlasticMat);
    floppySlot.position.set(0.18, 0.21, 0.26);
    macBodyGroup.add(floppySlot);
    registerInteractive(floppySlot, 'toggle-floppy', 'Insert / Eject Floppy');

    const floppyLedMat = new THREE.MeshBasicMaterial({ color: '#224422' });
    const floppyLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.01), floppyLedMat);
    floppyLed.position.set(0.30, 0.21, 0.264);
    macBodyGroup.add(floppyLed);

    const floppyGroup = new THREE.Group();
    const floppyShell = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.012, 0.165),
      new THREE.MeshStandardMaterial({ color: '#2552b8', roughness: 0.35 })
    );
    const floppyShutter = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.014, 0.055),
      new THREE.MeshStandardMaterial({ color: '#cfd3d8', metalness: 0.75, roughness: 0.22 })
    );
    floppyShutter.position.set(0.01, 0, -0.055);
    const floppyLabel = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.014, 0.065),
      new THREE.MeshStandardMaterial({ color: '#f5f2e8', roughness: 0.55 })
    );
    floppyLabel.position.set(0, 0, 0.04);
    floppyGroup.add(floppyShell, floppyShutter, floppyLabel);
    floppyGroup.position.set(0.18, 0.21, 0.36);
    macBodyGroup.add(floppyGroup);
    registerInteractive(floppyShell, 'toggle-floppy', 'Floppy Disk (Click to Insert/Eject)');

    // Floppy disk GLB removed (replaced by modern gaming laptop)
    const floppyModelSlot = new THREE.Group();
    floppyGroup.add(floppyModelSlot);

    const powerHousing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.025), beigeDarkMat);
    powerHousing.position.set(0.37, 0.105, 0.258);
    macBodyGroup.add(powerHousing);

    const powerSwitch = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.036, 0.03),
      new THREE.MeshStandardMaterial({ color: '#d93829', roughness: 0.3 })
    );
    powerSwitch.position.set(0.37, 0.105, 0.268);
    macBodyGroup.add(powerSwitch);
    registerInteractive(powerSwitch, 'toggle-power', 'Power ON / OFF');

    const powerLedMat = new THREE.MeshBasicMaterial({ color: '#39e658' });
    const powerLed = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 12), powerLedMat);
    powerLed.position.set(-0.36, 0.105, 0.266);
    macBodyGroup.add(powerLed);

    // External 1.44MB Drive
    const extDriveGroup = new THREE.Group();
    extDriveGroup.position.set(0.56, 0, -0.10);
    macStation.add(extDriveGroup);

    const extDriveBody = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.115, 0.37), beigeMat);
    extDriveBody.position.set(0, 0.0575, 0);
    extDriveBody.castShadow = true;
    extDriveBody.receiveShadow = true;
    extDriveGroup.add(extDriveBody);

    const extDriveBevel = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.095, 0.02), beigeBevelMat);
    extDriveBevel.position.set(0, 0.0575, 0.18);
    extDriveGroup.add(extDriveBevel);

    const extDriveSlot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.02), darkPlasticMat);
    extDriveSlot.position.set(0, 0.062, 0.186);
    extDriveGroup.add(extDriveSlot);
    registerInteractive(extDriveBody, 'toggle-floppy', 'External 1.44MB Drive');

    // Animated Mechanical Keyboard (tracks real keydown presses!)
    const kbGroup = new THREE.Group();
    kbGroup.position.set(-0.1, 0, 0.29);
    macStation.add(kbGroup);

    const kbBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.042, 0.25), beigeMat);
    kbBase.position.set(0, 0.021, 0);
    kbBase.rotation.x = 0.09;
    kbBase.castShadow = true;
    kbGroup.add(kbBase);

    const alphaKeyMat = new THREE.MeshStandardMaterial({ color: '#f0ece1', roughness: 0.45 });
    const modKeyMat = new THREE.MeshStandardMaterial({ color: '#c4bdb0', roughness: 0.5 });
    const keyMeshes: { mesh: THREE.Mesh; baseY: number }[] = [];
    for (let row = 0; row < 4; row++) {
      const cols = row === 3 ? 8 : 13;
      for (let col = 0; col < cols; col++) {
        const isSpace = row === 3 && col === 3;
        const isMod = col === 0 || col === cols - 1 || row === 3;
        const kw = isSpace ? 0.165 : 0.036;
        const kx = row === 3 ? (col - 3.5) * 0.064 : (col - 6) * 0.045;
        const key = new THREE.Mesh(
          new THREE.BoxGeometry(kw, 0.017, 0.032),
          isMod && !isSpace ? modKeyMat : alphaKeyMat
        );
        const baseY = 0.048 - row * 0.0025;
        key.position.set(kx, baseY, -0.07 + row * 0.045);
        key.rotation.x = 0.09;
        kbGroup.add(key);
        keyMeshes.push({ mesh: key, baseY });
      }
    }

    // Sculpted Macintosh Mouse on Mousepad
    const mousepad = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.006, 0.29),
      new THREE.MeshStandardMaterial({ color: '#181a1d', roughness: 0.85 })
    );
    mousepad.position.set(0.46, 0.003, 0.28);
    mousepad.receiveShadow = true;
    macStation.add(mousepad);

    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(0.54, 0.006, 0.28);
    macStation.add(mouseGroup);

    const mouseBody = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.038, 0.132), beigeMat);
    mouseBody.position.set(0, 0.019, 0);
    mouseBody.castShadow = true;
    mouseGroup.add(mouseBody);

    const mouseButton = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.014, 0.044), beigeDarkMat);
    mouseButton.position.set(0, 0.038, -0.034);
    mouseGroup.add(mouseButton);
    registerInteractive(mouseBody, 'mouse-click', 'Macintosh Mouse (Click!)');

    // Curved Mouse Cable connecting rear-left Mouse D-Sub port to the Macintosh Mouse
    const mouseCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.23, 0.095, -0.34),
      new THREE.Vector3(0.32, 0.024, -0.38),
      new THREE.Vector3(0.54, 0.014, -0.18),
      new THREE.Vector3(0.56, 0.014, 0.08),
      new THREE.Vector3(0.46, 0.022, 0.214),
    ]);
    const mouseCable = new THREE.Mesh(
      new THREE.TubeGeometry(mouseCableCurve, 28, 0.0075, 8, false),
      macRearCableMat
    );
    macStation.add(mouseCable);
    // Synchronously hide ALL legacy procedural Macintosh meshes BEFORE first rendered frame so beige Mac never flashes!
    macBodyGroup.children.forEach((child) => {
      if (child !== mac128kSlot && child !== crtScreenMesh && child !== laptopRgbLight) {
        child.visible = false;
      }
    });
    extDriveGroup.visible = false;
    kbGroup.visible = false;
    mousepad.visible = false;
    mouseGroup.visible = false;
    mouseCable.visible = false;
    floppyGroup.visible = false;
    powerSwitch.visible = false;
    powerLed.visible = false;

    // TV Remote Control Next to the Mac (Left of Macintosh on the Desk!)
    const remoteGroup = new THREE.Group();
    remoteGroup.position.set(-0.88, 0.016, 0.14);
    remoteGroup.rotation.y = 0.2;
    macStation.add(remoteGroup);

    const remoteBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.026, 0.25),
      new THREE.MeshStandardMaterial({ color: '#181a1d', roughness: 0.35 })
    );
    remoteBody.castShadow = true;
    remoteGroup.add(remoteBody);

    const remotePowerBtn = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.01, 0.022),
      new THREE.MeshStandardMaterial({ color: '#e03a3e', roughness: 0.3 })
    );
    remotePowerBtn.position.set(-0.022, 0.015, -0.09);
    remoteGroup.add(remotePowerBtn);

    const remoteChBtn = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.01, 0.038),
      new THREE.MeshStandardMaterial({ color: '#d8ee57', roughness: 0.4 })
    );
    remoteChBtn.position.set(0, 0.015, -0.03);
    remoteGroup.add(remoteChBtn);

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const btn = new THREE.Mesh(
          new THREE.BoxGeometry(0.016, 0.007, 0.016),
          new THREE.MeshStandardMaterial({ color: '#6b7078', roughness: 0.5 })
        );
        btn.position.set((c - 1) * 0.024, 0.014, 0.025 + r * 0.028);
        remoteGroup.add(btn);
      }
    }

    const remoteIrMat = new THREE.MeshBasicMaterial({ color: '#330000' });
    const remoteIrLed = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), remoteIrMat);
    remoteIrLed.position.set(0, 0.006, -0.128);
    remoteGroup.add(remoteIrLed);

    const remoteModelSlot = new THREE.Group();
    remoteGroup.add(remoteModelSlot);
    loadNormalizedGlb('/models/tv_remote.glb', remoteModelSlot, {
      fitAxis: 'max',
      targetSize: 0.28,
      rotX: Math.PI / 2,
      groundY: true,
      actionId: 'next-channel',
      label: 'TV Remote (Click to Switch Channel)',
      onLoaded: () => {
        remoteBody.visible = false;
        remotePowerBtn.visible = false;
        remoteChBtn.visible = false;
        remoteIrLed.visible = false;
      },
    });
    // Generous invisible hit-box so clicking anywhere on or around the 3D remote always works
    const remoteHitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, 0.36),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    remoteHitBox.position.set(0, 0.04, 0);
    remoteGroup.add(remoteHitBox);
    registerInteractive(remoteHitBox, 'next-channel', 'TV Remote (Click to Switch Channel)');
    registerInteractive(remoteBody, 'next-channel', 'TV Remote (Click to Switch Channel)');
    registerInteractive(remoteChBtn, 'next-channel', 'TV Remote CH+');
    registerInteractive(remotePowerBtn, 'next-channel', 'TV Remote');

    // Legacy Macintosh connecting cables removed so nothing floats under the gaming laptop

    // =========================================================================
    // 6. CAMERA ORBIT, KEYBOARD ANIMATION & INTERACTION HANDLERS
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    let isDragging = false;
    let dragDistance = 0;
    let lastX = 0;
    let lastY = 0;
    let orbitYaw = 0;
    let orbitPitch = 0;
    let targetYaw = 0;
    let targetPitch = 0;

    const onKeyDown = () => {
      animStateRef.current.keyPressPulse = 1;
      animStateRef.current.activeKeyIdx = Math.floor(Math.random() * keyMeshes.length);
    };

    // Multi-touch pinch-to-zoom & smooth mouse scroll-wheel zoom state
    let targetUserZoom = 1.0;
    let userZoom = 1.0;
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!propsRef.current.active) return;
      // Trigger 3D mouse click animation when interacting in focused OS mode too!
      animStateRef.current.mouseClickProgress = 1;
      if (propsRef.current.focusedOnMac) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        isDragging = false;
        dragDistance = 999; // Prevent accidental tap after pinch gesture
      } else {
        isDragging = true;
        dragDistance = 0;
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!propsRef.current.active) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(nx, ny);

      animStateRef.current.targetMouseX = THREE.MathUtils.clamp(nx * 0.07, -0.075, 0.075);
      animStateRef.current.targetMouseZ = THREE.MathUtils.clamp(-ny * 0.07, -0.075, 0.075);

      if (propsRef.current.focusedOnMac) return;

      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist > 4 && dist > 4) {
          targetUserZoom = THREE.MathUtils.clamp(
            targetUserZoom * (lastPinchDist / dist),
            0.38,
            1.48
          );
        }
        lastPinchDist = dist;
        dragDistance = 999;
        return;
      }

      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        lastX = e.clientX;
        lastY = e.clientY;
        targetYaw = targetYaw - dx * 0.0055;
        targetPitch = targetPitch + dy * 0.0045; // Unlocked full 360° X & Y dragging!
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        setHoveredPart(hits[0].object.userData.label || null);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredPart(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        lastPinchDist = 0;
      }
      if (activePointers.size === 0) {
        isDragging = false;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasPinching = activePointers.size >= 2 || dragDistance >= 999;
      activePointers.delete(e.pointerId);
      if (activePointers.size === 1) {
        // Re-anchor remaining finger so drag continues smoothly without jumping
        const rem = Array.from(activePointers.values())[0];
        lastX = rem.x;
        lastY = rem.y;
        lastPinchDist = 0;
        isDragging = true;
        return;
      }
      lastPinchDist = 0;
      if (!propsRef.current.active) {
        isDragging = false;
        return;
      }
      const wasTap = !wasPinching && dragDistance < 8;
      isDragging = false;
      if (!wasTap) return;
      // Only raycast 3D hardware if the click landed on the WebGL canvas itself (not inside DOM overlays)
      if (e.target !== renderer.domElement) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);

      if (hits.length > 0) {
        const actionId = hits[0].object.userData.actionId as string;
        if (actionId === 'toggle-power') {
          retroAudio.click();
          propsRef.current.onAction({ type: 'toggle-power' });
        } else if (actionId === 'toggle-floppy') {
          retroAudio.windowOpen();
          propsRef.current.onAction({ type: 'toggle-floppy' });
        } else if (actionId === 'mouse-click') {
          retroAudio.click();
          animStateRef.current.mouseClickProgress = 1;
          propsRef.current.onAction({ type: 'mouse-click' });
        } else if (actionId === 'next-channel') {
          retroAudio.click();
          animStateRef.current.remoteClickProgress = 1;
          propsRef.current.onAction({ type: 'next-channel' });
        } else if (actionId === 'toggle-bgm') {
          retroAudio.click();
          propsRef.current.onAction({ type: 'toggle-bgm' });
        } else if (actionId === 'toggle-tv-play') {
          retroAudio.click();
          propsRef.current.onAction({ type: 'toggle-bgm' });
        } else if (actionId === 'focus-rack') {
          retroAudio.windowOpen();
          setFocusedPoster(null);
          setFocusedOnTv(false);
          setFocusedOnCat(false);
          setFocusedOnBed(false);
          setFocusedOnSofa(false);
          setFocusedOnDeck(false);
          setFocusedOnRack((prev) => !prev);
        } else if (actionId === 'focus-deck') {
          retroAudio.windowOpen();
          setFocusedPoster(null);
          setFocusedOnTv(false);
          setFocusedOnCat(false);
          setFocusedOnBed(false);
          setFocusedOnSofa(false);
          setFocusedOnRack(false);
          setFocusedOnDeck((prev) => !prev);
        } else if (actionId === 'focus-bed') {
          retroAudio.windowOpen();
          setFocusedPoster(null);
          setFocusedOnTv(false);
          setFocusedOnCat(false);
          setFocusedOnSofa(false);
          setFocusedOnRack(false);
          setFocusedOnDeck(false);
          setFocusedOnBed((prev) => !prev);
        } else if (actionId === 'focus-sofa') {
          retroAudio.windowOpen();
          setFocusedPoster(null);
          setFocusedOnTv(false);
          setFocusedOnCat(false);
          setFocusedOnBed(false);
          setFocusedOnVegeta(false);
          setFocusedOnRack(false);
          setFocusedOnDeck(false);
          setFocusedOnSofa((prev) => !prev);
        } else if (actionId === 'focus-vegeta') {
          retroAudio.windowOpen();
          setFocusedPoster(null);
          setFocusedOnTv(false);
          setFocusedOnCat(false);
          setFocusedOnBed(false);
          setFocusedOnSofa(false);
          setFocusedOnRack(false);
          setFocusedOnDeck(false);
          setFocusedOnVegeta((prev) => !prev);
        } else if (actionId.startsWith('focus-poster-')) {
          const pTarget = posterZoomTargets[actionId];
          if (pTarget) {
            retroAudio.windowOpen();
            setFocusedOnRack(false);
            setFocusedOnDeck(false);
            setFocusedOnTv(false);
            setFocusedPoster(pTarget);
          }
        } else if (actionId === 'spin-chair') {
          retroAudio.click();
          chairSpinVel = 9.5;
        } else if (actionId === 'toggle-curtain') {
          retroAudio.click();
          curtainsOpen = !curtainsOpen;
        } else if (actionId === 'pet-felix') {
          retroAudio.windowOpen();
          felixHappyTimer = 2.6;
          felixMoodIdx = (felixMoodIdx + 1) % felixMoods.length;
          felixActionBubbleTimer = 2.8;
          setHoveredPart(felixMoods[felixMoodIdx]);
        } else if (actionId === 'bat-yarn') {
          retroAudio.click();
          const ang = Math.random() * Math.PI * 2;
          yarnVel.set(Math.cos(ang) * 1.6, Math.sin(ang) * 1.6);
          felixHappyTimer = 0;
          felixChaseTimer = 4.5;
          isBattingYarn = false;
          setHoveredPart('🧶 Felix: *Follows the yarn!*');
        } else if (actionId === 'toggle-chandelier') {
          retroAudio.click();
          fanSpinOn = !fanSpinOn;
          setHoveredPart(fanSpinOn ? 'Ceiling Fan: ON (Counterclockwise)' : 'Ceiling Fan: OFF');
        } else if (actionId === 'enter-os') {
          retroAudio.windowOpen();
          propsRef.current.onAction({ type: 'enter-os' });
        } else if (actionId.startsWith('enter-')) {
          retroAudio.windowOpen();
          propsRef.current.onAction({ type: 'enter-os', windowId: actionId.replace('enter-', '') });
        }
      }
    };

    const domEl = renderer.domElement;
    const onDblClickCat = (e: MouseEvent) => {
      if (!propsRef.current.active || propsRef.current.focusedOnMac) return;
      const rect = domEl.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.actionId === 'pet-felix') {
        retroAudio.windowOpen();
        setFocusedPoster(null);
        setFocusedOnRack(false);
        setFocusedOnDeck(false);
        setFocusedOnTv(false);
        setFocusedOnBed(false);
        setFocusedOnSofa(false);
        setFocusedOnCat((prev) => !prev);
      } else if (hits.length > 0 && hits[0].object.userData.actionId === 'spin-chair') {
        retroAudio.click();
        const ang = Math.random() * Math.PI * 2;
        const speed = 2.6 + Math.random() * 1.4;
        chairVelX = Math.cos(ang) * speed;
        chairVelZ = Math.sin(ang) * speed;
        chairSpinVel = (Math.random() > 0.5 ? 1 : -1) * 10.5;
      }
    };
    domEl.addEventListener('dblclick', onDblClickCat);
    const onKeyDownZoomOut = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (focusedOnBedRef.current) {
          retroAudio.click();
          setFocusedOnBed(false);
        } else if (focusedOnSofaRef.current) {
          retroAudio.click();
          setFocusedOnSofa(false);
        } else if (focusedOnVegetaRef.current) {
          retroAudio.click();
          setFocusedOnVegeta(false);
        } else if (focusedOnCatRef.current) {
          retroAudio.click();
          setFocusedOnCat(false);
        } else if (focusedOnTvRef.current) {
          retroAudio.click();
          setFocusedOnTv(false);
        } else if (focusedPosterRef.current) {
          retroAudio.click();
          setFocusedPoster(null);
        } else if (focusedOnRackRef.current) {
          retroAudio.click();
          setFocusedOnRack(false);
        } else if (focusedOnDeckRef.current) {
          retroAudio.click();
          setFocusedOnDeck(false);
        } else if (propsRef.current.focusedOnMac) {
          retroAudio.click();
          propsRef.current.onAction({ type: 'exit-os' });
        }
      }
      onKeyDown();
    };
    const onContextMenuZoomOut = (e: MouseEvent) => {
      e.preventDefault();
      if (focusedOnBedRef.current) {
        retroAudio.click();
        setFocusedOnBed(false);
      } else if (focusedOnSofaRef.current) {
        retroAudio.click();
        setFocusedOnSofa(false);
      } else if (focusedOnVegetaRef.current) {
        retroAudio.click();
        setFocusedOnVegeta(false);
      } else if (focusedOnCatRef.current) {
        retroAudio.click();
        setFocusedOnCat(false);
      } else if (focusedOnTvRef.current) {
        retroAudio.click();
        setFocusedOnTv(false);
      } else if (focusedPosterRef.current) {
        retroAudio.click();
        setFocusedPoster(null);
      } else if (focusedOnRackRef.current) {
        retroAudio.click();
        setFocusedOnRack(false);
      } else if (focusedOnDeckRef.current) {
        retroAudio.click();
        setFocusedOnDeck(false);
      } else if (propsRef.current.focusedOnMac) {
        retroAudio.click();
        propsRef.current.onAction({ type: 'exit-os' });
      }
    };
    const onDblClickRemote = (e: MouseEvent) => {
      if (!propsRef.current.active || propsRef.current.focusedOnMac) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.actionId;
        if (hitId === 'next-channel') {
          retroAudio.click();
          animStateRef.current.remoteClickProgress = 1;
          propsRef.current.onAction({ type: 'prev-channel' });
        } else if (hitId === 'toggle-tv-play') {
          retroAudio.windowOpen();
          setFocusedOnRack(false);
          setFocusedOnDeck(false);
          setFocusedPoster(null);
          setFocusedOnTv(true);
        }
      }
    };
    const onFocusTvEvent = () => {
      if (!propsRef.current.focusedOnMac) {
        setFocusedOnRack(false);
        setFocusedOnDeck(false);
        setFocusedPoster(null);
        setFocusedOnTv(true);
      }
    };
    const onExitTvEvent = () => {
      setFocusedOnTv(false);
    };
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('dblclick', onDblClickRemote);
    domEl.addEventListener('contextmenu', onContextMenuZoomOut);
    let lastRackWheelAt = 0;
    const onRackWheel = (e: WheelEvent) => {
      if (!propsRef.current.active || propsRef.current.focusedOnMac) return;
      e.preventDefault();
      // When zoomed on the 3-row rack, scroll cycles shelves cleanly
      if (focusedOnRackRef.current) {
        const now = performance.now();
        if (now - lastRackWheelAt < 260) return;
        if (Math.abs(e.deltaY) < 8) return;
        lastRackWheelAt = now;
        const dir = e.deltaY > 0 ? 1 : -1;
        setRackTier((prev) => Math.max(0, Math.min(3, prev + dir)));
        retroAudio.click();
        return;
      }
      // Smooth zoom in/out with mouse scroll wheel or trackpad pinch in all other 3D views
      const zoomScale = Math.exp(e.deltaY * 0.0012);
      targetUserZoom = THREE.MathUtils.clamp(targetUserZoom * zoomScale, 0.38, 1.48);
    };
    domEl.addEventListener('wheel', onRackWheel, { passive: false });
    window.addEventListener('haris-focus-tv', onFocusTvEvent);
    window.addEventListener('haris-exit-tv', onExitTvEvent);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('keydown', onKeyDownZoomOut);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      roomPose = getRoomPose(aspect);
      macPose = getFocusedMacPose(aspect);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      const isMobileOrTablet = window.innerWidth <= 1024 || window.matchMedia?.('(pointer: coarse)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileOrTablet ? 1.5 : 2));
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // =========================================================================
    // 7. MAIN 60FPS ANIMATION LOOP
    // =========================================================================
    let rafId = 0;
    const clock = new THREE.Clock();
    const currentCamPos = roomPose.pos.clone();
    const currentLookTarget = roomPose.target.clone();
    const projVec = new THREE.Vector3();
    const crtTopLeftWorld = new THREE.Vector3();
    const crtBotRightWorld = new THREE.Vector3();
    const tvTopLeft = new THREE.Vector3();
    const tvTopRight = new THREE.Vector3();
    const tvBotLeft = new THREE.Vector3();
    const tvBotRight = new THREE.Vector3();
    const tvCamDir = new THREE.Vector3();
    let lastTvTransform = '';
    let lastTvVisible = false;
    let lastFocusKey = 'room';

    const hotspotAnchors = [
      { id: 'mac-os', label: 'Laptop', pos: new THREE.Vector3(0, 1.72, -0.58), accent: true },
      { id: 'remote', label: 'TV Remote', pos: new THREE.Vector3(-0.88, 0.94, -0.18) },
      { id: 'room-tv', label: 'Anime TV', pos: new THREE.Vector3(0, 3.88, -2.28) },
      { id: 'projects-shelf', label: 'Projects', pos: new THREE.Vector3(2.96, 2.18, -1.78) },
      { id: 'hyena', label: 'Hyena', pos: new THREE.Vector3(2.35, 1.05, 1.90) },
    ];

    let frameCount = 0;
    let crtRedrawAccum = 0;
    let shadowAccum = 0;
    let hotspotAccum = 0;
    let lastFocusedCleared = false;
    let fpsFrames = 0;
    let fpsLastSample = performance.now();
    let fpsPeak = 0;
    const tempCamDir = new THREE.Vector3();
    const tempToAnchor = new THREE.Vector3();
    const tempMacCenter = new THREE.Vector3();
    let lastCrtReady = false;
    let lastCrtBounds = { left: -999, top: -999, width: -999, height: -999 };
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!propsRef.current.active) return;

      // Live real FPS tracker (direct DOM refs updated every 250ms — zero React re-render overhead!)
      fpsFrames++;
      const nowPerf = performance.now();
      const fpsElapsedMs = nowPerf - fpsLastSample;
      if (fpsElapsedMs >= 250) {
        const liveFps = Math.round((fpsFrames * 1000) / fpsElapsedMs);
        const frameMs = fpsElapsedMs / Math.max(1, fpsFrames);
        if (liveFps > fpsPeak && liveFps <= 1000) fpsPeak = liveFps;
        if (fpsValRef.current) fpsValRef.current.textContent = `${liveFps}`;
        if (fpsMsRef.current) fpsMsRef.current.textContent = `${frameMs.toFixed(1)}ms`;
        if (fpsPeakRef.current) fpsPeakRef.current.textContent = `${fpsPeak}`;
        if (fpsDotRef.current) {
          fpsDotRef.current.style.backgroundColor =
            liveFps >= 120 ? '#10b981' : liveFps >= 55 ? '#f59e0b' : '#f43f5e';
        }
        if (fpsBadgeRef.current) {
          fpsBadgeRef.current.textContent =
            liveFps >= 144 ? '144Hz+ UNLOCKED' : `NATIVE · ${liveFps}Hz`;
        }
        fpsFrames = 0;
        fpsLastSample = nowPerf;
      }

      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const smoothDt = Math.min(rawDt, 0.033);
      const elapsed = clock.getElapsedTime();
      const anim = animStateRef.current;

      const targetPower = propsRef.current.powerOn ? 1 : 0;
      anim.powerProgress = THREE.MathUtils.lerp(anim.powerProgress, targetPower, dt * 7);
      anim.powerSwitchAngle = THREE.MathUtils.lerp(
        anim.powerSwitchAngle,
        propsRef.current.powerOn ? 0.32 : -0.32,
        dt * 14
      );
      powerSwitch.rotation.x = anim.powerSwitchAngle;
      powerLedMat.color.setHex(propsRef.current.powerOn ? 0x39e658 : 0x263829);
      crtGlowLight.intensity = 0; // Remove harsh bottom-edge glare spot on laptop screen
      crtMat.emissiveIntensity = anim.powerProgress * 0.35;

      const targetFloppy = propsRef.current.floppyInserted ? 1 : 0;
      anim.floppyProgress = THREE.MathUtils.lerp(anim.floppyProgress, targetFloppy, dt * 8);
      floppyGroup.position.z = THREE.MathUtils.lerp(floppyEjectZ, floppyInsertZ, anim.floppyProgress);
      const isFloppyMoving = Math.abs(anim.floppyProgress - targetFloppy) > 0.02;
      floppyLedMat.color.setHex(isFloppyMoving ? 0xffb830 : propsRef.current.floppyInserted ? 0x39e658 : 0x223322);

      // Mouse glide & click animation (drives real mac_128k.glb mouse smoothly left <-> right)
      mouseGroup.position.x = THREE.MathUtils.lerp(mouseGroup.position.x, 0.54 + anim.targetMouseX, dt * 12);
      mouseGroup.position.z = THREE.MathUtils.lerp(mouseGroup.position.z, 0.28 + anim.targetMouseZ, dt * 12);
      if (mac128kMouseParts.length > 0) {
        const glideX = THREE.MathUtils.clamp(
          Math.sin(elapsed * 1.15) * 1.8 + anim.targetMouseX * 42,
          -3.8,
          3.2
        );
        mac128kMouseParts.forEach(({ mesh, baseX }) => {
          mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, baseX + glideX, dt * 8);
        });
      }
      if (anim.mouseClickProgress > 0.01) {
        anim.mouseClickProgress = THREE.MathUtils.lerp(anim.mouseClickProgress, 0, dt * 14);
        mouseButton.position.y = 0.038 - anim.mouseClickProgress * 0.007;
      } else {
        mouseButton.position.y = 0.038;
      }

      // Keyboard keycap depression animation
      if (anim.keyPressPulse > 0.01) {
        anim.keyPressPulse = THREE.MathUtils.lerp(anim.keyPressPulse, 0, dt * 15);
      }
      keyMeshes.forEach((k, idx) => {
        const dip = idx === anim.activeKeyIdx ? anim.keyPressPulse * 0.008 : 0;
        k.mesh.position.y = k.baseY - dip;
      });

      // Smooth counterclockwise ceiling fan rotation viewed from below looking up at the ceiling
      const targetFanSpeed = fanSpinOn ? 3.8 : 0;
      fanCurrentSpeed = THREE.MathUtils.lerp(fanCurrentSpeed, targetFanSpeed, 1 - Math.exp(-2.4 * dt));
      if (ceilingFanBlades && fanCurrentSpeed > 0.005) {
        ceilingFanBlades.rotation.z -= dt * fanCurrentSpeed;
      }

      // Smooth animated royal blue curtains draw in/out on click
      const targetCurtain = curtainsOpen ? 1 : 0;
      curtainsLerp = THREE.MathUtils.lerp(curtainsLerp, targetCurtain, dt * 4.5);
      for (let ci = 0; ci < animCurtains.left.length; ci++) {
        const lm = animCurtains.left[ci];
        lm.scale.x = animCurtains.leftBaseS[ci] * (1 - curtainsLerp * 0.48);
        lm.position.x = animCurtains.leftBaseX[ci] - curtainsLerp * 0.22;
      }
      for (let ci = 0; ci < animCurtains.right.length; ci++) {
        const rm = animCurtains.right[ci];
        rm.scale.x = animCurtains.rightBaseS[ci] * (1 - curtainsLerp * 0.48);
        rm.position.x = animCurtains.rightBaseX[ci] + curtainsLerp * 0.22;
      }

      // Only animate procedural liquid mattress when actually visible (zero wasted CPU/GPU when studio_bed.glb is loaded!)
      if (liquidMattress.visible) {
        for (let i = 0; i < liquidPosAttr.count; i++) {
          const vx = liquidBaseXZ[i * 2];
          const vz = liquidBaseXZ[i * 2 + 1];
          const fade = liquidEdgeFade[i];
          const wave =
            Math.sin(vx * 4.2 + elapsed * 2.1) * 0.024 +
            Math.cos(vz * 3.4 - elapsed * 1.65) * 0.020 +
            Math.sin((vx + vz) * 2.8 + elapsed * 1.35) * 0.012;
          liquidPosAttr.setY(i, wave * fade);
        }
        liquidPosAttr.needsUpdate = true;
        liquidMattressGeo.computeVertexNormals();
        liquidMattressMat.emissiveIntensity = 0.40 + Math.sin(elapsed * 1.7) * 0.09;
      }

      // TV Remote click & IR LED flash
      if (anim.remoteClickProgress > 0.01) {
        anim.remoteClickProgress = THREE.MathUtils.lerp(anim.remoteClickProgress, 0, dt * 10);
        remoteGroup.position.y = 0.015 - anim.remoteClickProgress * 0.005;
        remoteIrMat.color.setHex(anim.remoteClickProgress > 0.2 ? 0xff2222 : 0x330000);
      } else {
        remoteGroup.position.y = 0.015;
        remoteIrMat.color.setHex(0x330000);
      }

      frameCount++;
      // True time-based shadow refresh (30 Hz cap — keeps 144Hz/240Hz GPUs effortless!)
      shadowAccum += rawDt;
      if (shadowAccum >= 0.033) {
        shadowAccum = 0;
        renderer.shadowMap.needsUpdate = true;
      }

      // Throttle Retro Sci-Fi canvas redraw + 4MB GPU texture upload to smooth ~12fps (and skip entirely behind open OS!)
      const osCoveringScreen = propsRef.current.focusedOnMac && lastCrtReady;
      crtRedrawAccum += rawDt;
      const crtInterval = isMobileOrTablet ? 0.12 : 0.08;
      if (osCoveringScreen) {
        if (!lastFocusedCleared) {
          drawCrtScreenCanvas(crtCtx, anim.powerProgress, propsRef.current.floppyInserted, elapsed, propsRef.current.activeWindowTitle || 'Workspace', true);
          crtTex.needsUpdate = true;
          lastFocusedCleared = true;
        }
      } else if (crtRedrawAccum >= crtInterval) {
        crtRedrawAccum = 0;
        lastFocusedCleared = false;
        drawCrtScreenCanvas(
          crtCtx,
          anim.powerProgress,
          propsRef.current.floppyInserted,
          elapsed,
          propsRef.current.activeWindowTitle || 'Workspace',
          false
        );
        crtTex.needsUpdate = true;
      }

      // Smooth outer atmosphere parallax driven by dragging the room (X & Y orbit)
      realNightSkyTex.offset.set(
        orbitYaw * 0.14 + Math.sin(elapsed * 0.12) * 0.012,
        -orbitPitch * 0.08 + Math.cos(elapsed * 0.09) * 0.008
      );

      // 7.1 Surround Speaker Cone Pulse & LEDs when music is playing
      const isPlayingBgm = propsRef.current.bgmPlaying;
      speakerLedMat.color.setHex(isPlayingBgm ? 0x39e658 : 0x333333);
      const bassBeat = isPlayingBgm ? 1 + Math.abs(Math.sin(elapsed * 5.44)) * 0.12 : 1;
      wooferCones.forEach((cone) => {
        cone.scale.set(bassBeat, bassBeat, 1);
      });

      // Gentle upward-only floating wave animation for shelf books & vinyls (starts flush on yellow planks, never dips inside wood!)
      shelfBooks.forEach((sb, idx) => {
        sb.mesh.position.y = sb.baseY + Math.abs(Math.sin(elapsed * 2.5 + idx * 0.85)) * 0.052;
      });
      // Keep laptop screen free of glare orbs
      laptopRgbLight.intensity = 0;

      // Jumping Retro Tech Loop on Left Studio Deck (Walkman, CD, Game Boy, Cassette, Memory Card, VCR)
      jumpingTech.forEach((jt, idx) => {
        jt.mesh.position.y = jt.baseY + Math.abs(Math.sin(elapsed * 3.4 + idx * 0.75)) * 0.095;
      });

      // Frame-rate-independent exponential damping (silky smooth across 30/60/120Hz screens!)
      const damp = (rate: number) => 1 - Math.exp(-rate * dt);

      // Rolling chair swivel spin + multi-directional floor glide bounded inside the room
      if (Math.abs(chairSpinVel) > 0.01) {
        chairSwivel.rotation.y += chairSpinVel * dt;
        chairSpinVel = THREE.MathUtils.lerp(chairSpinVel, 0, damp(2.8));
      }
      if (Math.abs(chairVelX) > 0.01 || Math.abs(chairVelZ) > 0.01) {
        chairGroup.position.x += chairVelX * dt;
        chairGroup.position.z += chairVelZ * dt;
        if (chairGroup.position.x < -2.35 || chairGroup.position.x > 2.05) {
          chairVelX *= -0.7;
          chairGroup.position.x = THREE.MathUtils.clamp(chairGroup.position.x, -2.35, 2.05);
        }
        if (chairGroup.position.z < 1.05 || chairGroup.position.z > 3.25) {
          chairVelZ *= -0.7;
          chairGroup.position.z = THREE.MathUtils.clamp(chairGroup.position.z, 1.05, 3.25);
        }
        const chairDamp = damp(2.1);
        chairVelX = THREE.MathUtils.lerp(chairVelX, 0, chairDamp);
        chairVelZ = THREE.MathUtils.lerp(chairVelZ, 0, chairDamp);
      }

      // Sakura Tree gentle breeze sway (only tree sways; pot stays planted) & drifting falling petals
      sakuraTreeSlot.rotation.z = Math.sin(elapsed * 1.1) * 0.022;
      sakuraTreeSlot.rotation.x = Math.cos(elapsed * 0.85) * 0.014;
      // Auto-hide Sakura tree if user orbits directly into its canopy so pink blossoms never block the camera!
      const sakuraCamDist = currentCamPos.distanceTo(
        new THREE.Vector3(sakuraGroup.position.x, 1.05, sakuraGroup.position.z)
      );
      sakuraGroup.visible = sakuraCamDist > 1.35;
      sakuraPetals.forEach((sp) => {
        sp.mesh.visible = sakuraGroup.visible;
        const ySpan = 1.48;
        const fallY = 1.58 - (((elapsed * sp.speed + sp.phase) % 1) * ySpan);
        sp.mesh.position.set(
          sakuraGroup.position.x + sp.ox + Math.sin(elapsed * 1.8 + sp.phase) * 0.12,
          fallY,
          sakuraGroup.position.z + sp.oz + Math.cos(elapsed * 1.5 + sp.phase) * 0.12
        );
        sp.mesh.rotation.x = elapsed * 1.7 + sp.phase;
        sp.mesh.rotation.y = elapsed * 1.3 + sp.phase;
      });

      // Split AC motorized air deflector oscillation
      acLouver.rotation.x = 0.35 + Math.sin(elapsed * 1.4) * 0.32;

      // ROG Strix G16 laptop screen is always open and visible
      crtScreenMesh.visible = true;

      // Drive animated Hyena skeletal clip smoothly on floor (cat & cat bed permanently hidden)
      catGroup.visible = false;
      catBedGroup.visible = false;
      yarnGroup.visible = false;
      if (felixHappyTimer > 0) felixHappyTimer = Math.max(0, felixHappyTimer - dt);
      if (hyenaMixer) {
        hyenaMixer.update(smoothDt * (felixHappyTimer > 0 ? 1.15 : 1.0));
      }
      if (acMixer) {
        acMixer.update(smoothDt);
      }

      // Track focus transitions so every zoomed object opens straight-on, THEN unlocks full 360° X & Y orbit around it!
      const isFocused = propsRef.current.focusedOnMac;
      const isRackFocused = focusedOnRackRef.current && !isFocused;
      const isDeckFocused = focusedOnDeckRef.current && !isFocused && !isRackFocused;
      const isTvFocused = focusedOnTvRef.current && !isFocused && !isRackFocused && !isDeckFocused;
      const isCatFocused = focusedOnCatRef.current && !isFocused && !isRackFocused && !isDeckFocused && !isTvFocused;
      const isBedFocused = focusedOnBedRef.current && !isFocused && !isRackFocused && !isDeckFocused && !isTvFocused && !isCatFocused;
      const isSofaFocused = focusedOnSofaRef.current && !isFocused && !isRackFocused && !isDeckFocused && !isTvFocused && !isCatFocused && !isBedFocused;
      const isVegetaFocused = focusedOnVegetaRef.current && !isFocused && !isRackFocused && !isDeckFocused && !isTvFocused && !isCatFocused && !isBedFocused && !isSofaFocused;
      const posterFocus = !isFocused && !isRackFocused && !isDeckFocused && !isTvFocused && !isCatFocused && !isBedFocused && !isSofaFocused && !isVegetaFocused ? focusedPosterRef.current : null;
      const currentFocusKey = isFocused
        ? 'mac'
        : isRackFocused
        ? 'rack'
        : isDeckFocused
        ? 'deck'
        : isTvFocused
        ? 'tv'
        : isCatFocused
        ? 'cat'
        : isBedFocused
        ? 'bed'
        : isSofaFocused
        ? 'sofa'
        : isVegetaFocused
        ? 'vegeta'
        : posterFocus
        ? posterFocus.label
        : 'room';
      if (currentFocusKey !== lastFocusKey) {
        lastFocusKey = currentFocusKey;
        targetYaw = 0;
        targetPitch = 0;
        targetUserZoom = 1.0;
      }
      if (isFocused) {
        targetYaw = 0;
        targetPitch = 0;
        targetUserZoom = 1.0;
        const focusDamp = damp(9.0);
        orbitYaw = THREE.MathUtils.lerp(orbitYaw, 0, focusDamp);
        orbitPitch = THREE.MathUtils.lerp(orbitPitch, 0, focusDamp);
        userZoom = THREE.MathUtils.lerp(userZoom, 1.0, focusDamp);
      } else {
        const orbitDamp = damp(8.5);
        orbitYaw = THREE.MathUtils.lerp(orbitYaw, targetYaw, orbitDamp);
        orbitPitch = THREE.MathUtils.lerp(orbitPitch, targetPitch, orbitDamp);
        userZoom = THREE.MathUtils.lerp(userZoom, targetUserZoom, orbitDamp);
      }
      if (isPlayingBgm) {
        kanyeStrongerPlayer.setListenerYaw(orbitYaw);
      }

      const rackPoses = [
        // 0: Full 3-Row Rack Overview (Vinyls + Books + Ferrari F40 centered straight-on at (2.96, 0, -1.78), ry = -0.32)
        { pos: new THREE.Vector3(2.00, 1.02, 1.08), target: new THREE.Vector3(2.96, 0.98, -1.78), fov: 48 },
        // 1: Top Vinyl LPs (Bully, Octane, Iceman) — all 3 uniformly framed with side margins
        { pos: new THREE.Vector3(2.34, 1.88, 0.08), target: new THREE.Vector3(2.96, 1.84, -1.78), fov: 44 },
        // 2: Middle Books (American Psycho, Fight Club, Slam Dunk) — all 3 uniformly framed on plank
        { pos: new THREE.Vector3(2.34, 1.10, 0.08), target: new THREE.Vector3(2.96, 1.07, -1.78), fov: 44 },
        // 3: Bottom Ferrari F40 1:18 Scale Diecast — full car centered cleanly in frame
        { pos: new THREE.Vector3(2.34, 0.44, 0.08), target: new THREE.Vector3(2.96, 0.24, -1.78), fov: 44 },
      ];
      const rackPose = rackPoses[Math.max(0, Math.min(rackPoses.length - 1, rackTierRef.current))];
      const deckPose = {
        pos: new THREE.Vector3(-2.14, deckFocusY + 0.22, -0.25),
        target: new THREE.Vector3(-2.55, deckFocusY, -1.85),
        fov: 42,
      };
      const tvAspect = container.clientWidth / Math.max(1, container.clientHeight);
      const tvPose = {
        pos: new THREE.Vector3(0, 2.92, tvAspect < 1.15 ? 1.85 : 1.05),
        target: new THREE.Vector3(0, 2.92, -2.30),
        fov: tvAspect < 1.15 ? 54 : 46,
      };
      const catPose = {
        pos: new THREE.Vector3(2.95, 1.02, 3.55),
        target: new THREE.Vector3(2.35, 0.42, 1.90),
        fov: 44,
      };
      const liveScreenWorld = new THREE.Vector3();
      const liveScreenQuat = new THREE.Quaternion();
      crtScreenMesh.updateWorldMatrix(true, false);
      crtScreenMesh.getWorldPosition(liveScreenWorld);
      crtScreenMesh.getWorldQuaternion(liveScreenQuat);
      const liveScreenNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(liveScreenQuat).normalize();
      const liveScreenUp = new THREE.Vector3(0, 1, 0).applyQuaternion(liveScreenQuat).normalize();
      const macTanV = Math.tan(THREE.MathUtils.degToRad(42) / 2);
      const macDist = Math.max(
        (activeCrtH * 0.60) / macTanV,
        (activeCrtW * 0.60) / (macTanV * Math.max(0.5, tvAspect))
      );
      const liveMacPose = {
        pos: liveScreenWorld.clone().addScaledVector(liveScreenNormal, macDist),
        target: liveScreenWorld,
        fov: 42,
      };
      const bedPose = {
        pos: new THREE.Vector3(0.05, 1.55, 2.25),
        target: new THREE.Vector3(1.45, 0.52, 4.30),
        fov: 46,
      };
      const sofaPose = {
        pos: new THREE.Vector3(-1.35, 1.25, 2.05),
        target: new THREE.Vector3(-3.58, 0.55, 1.65),
        fov: 46,
      };
      const vegetaWorldCenter = new THREE.Vector3();
      vegetaSlot.getWorldPosition(vegetaWorldCenter);
      vegetaWorldCenter.y += 0.21;
      const vegetaPose = {
        pos: new THREE.Vector3(vegetaWorldCenter.x + 0.08, vegetaWorldCenter.y + 0.08, vegetaWorldCenter.z + 0.88),
        target: vegetaWorldCenter,
        fov: 42,
      };
      const posterPose = posterFocus ? { pos: posterFocus.pos, target: posterFocus.target, fov: 44 } : null;
      const goalPose = isFocused ? liveMacPose : isRackFocused ? rackPose : isDeckFocused ? deckPose : isTvFocused ? tvPose : isCatFocused ? catPose : isBedFocused ? bedPose : isSofaFocused ? sofaPose : isVegetaFocused ? vegetaPose : posterPose ? posterPose : roomPose;
      const isFreeRoomOrbit = !isFocused;
      const isRoomOverview = !isFocused && !isRackFocused && !isDeckFocused && !isTvFocused && !isCatFocused && !isBedFocused && !isSofaFocused && !isVegetaFocused && !posterPose;
      const offset = goalPose.pos.clone().sub(goalPose.target);
      const dynamicTarget = goalPose.target.clone();
      const desiredUp = isFocused ? liveScreenUp : new THREE.Vector3(0, 1, 0);

      if (isFreeRoomOrbit) {
        // Full 360° X & Y sphere orbit + smooth pinch/scroll zoom around the active room OR any zoomed object!
        const orbitQuat = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(orbitPitch, orbitYaw, 0, 'YXZ')
        );
        offset.multiplyScalar(userZoom);
        offset.applyQuaternion(orbitQuat);
        desiredUp.applyQuaternion(orbitQuat);
        if (isRoomOverview) {
          const pitchUpAmt = Math.max(0, -Math.sin(orbitPitch));
          dynamicTarget.lerp(new THREE.Vector3(0, 2.35, 1.35), pitchUpAmt * 0.65);
        }
      }

      const desiredCamPos = dynamicTarget.clone().add(offset);
      if (isFreeRoomOrbit) {
        desiredCamPos.x = THREE.MathUtils.clamp(desiredCamPos.x, -3.75, 3.75);
        desiredCamPos.y = THREE.MathUtils.clamp(desiredCamPos.y, 0.45, 4.32);
        desiredCamPos.z = THREE.MathUtils.clamp(desiredCamPos.z, -2.15, 5.05);
      }

      const camDamp = damp(isFocused ? 6.2 : 5.6);
      currentCamPos.lerp(desiredCamPos, camDamp);
      currentLookTarget.lerp(dynamicTarget, camDamp);
      camera.up.lerp(desiredUp, damp(isFocused ? 8.2 : 7.5)).normalize();
      camera.fov = THREE.MathUtils.lerp(camera.fov, goalPose.fov, camDamp);
      camera.updateProjectionMatrix();
      camera.position.copy(currentCamPos);
      camera.lookAt(currentLookTarget);

      renderer.render(scene, camera);

      // Update laptop OS bounds & readiness EVERY frame for butter-smooth zero-jitter transition!
      if (container) {
        if (isFocused) {
          const cw = container.clientWidth;
          const ch = Math.max(1, container.clientHeight);
          crtScreenMesh.updateWorldMatrix(true, false);
          const safeW = activeCrtW * 1.00;
          const safeH = activeCrtH * 1.00;
          crtTopLeftWorld.set(-safeW / 2, safeH / 2, 0).applyMatrix4(crtScreenMesh.matrixWorld).project(camera);
          crtBotRightWorld.set(safeW / 2, -safeH / 2, 0).applyMatrix4(crtScreenMesh.matrixWorld).project(camera);

          const nextLeft = Math.max(0, (crtTopLeftWorld.x * 0.5 + 0.5) * cw);
          const nextTop = Math.max(0, (-crtTopLeftWorld.y * 0.5 + 0.5) * ch);
          const nextWidth = Math.max(240, (crtBotRightWorld.x * 0.5 + 0.5) * cw - nextLeft);
          const nextHeight = Math.max(180, (-crtBotRightWorld.y * 0.5 + 0.5) * ch - nextTop);

          if (
            propsRef.current.onCrtBoundsChange &&
            (Math.abs(nextLeft - lastCrtBounds.left) >= 0.25 ||
              Math.abs(nextTop - lastCrtBounds.top) >= 0.25 ||
              Math.abs(nextWidth - lastCrtBounds.width) >= 0.25 ||
              Math.abs(nextHeight - lastCrtBounds.height) >= 0.25)
          ) {
            lastCrtBounds = { left: nextLeft, top: nextTop, width: nextWidth, height: nextHeight };
            propsRef.current.onCrtBoundsChange(lastCrtBounds);
          }

          const camGap = currentCamPos.distanceTo(desiredCamPos);
          const upAligned = camera.up.dot(desiredUp) > 0.992;
          if (!lastCrtReady && camGap < 0.42 && upAligned) {
            lastCrtReady = true;
            propsRef.current.onCrtReadyChange?.(true);
          }
        } else if (lastCrtReady) {
          lastCrtReady = false;
          propsRef.current.onCrtReadyChange?.(false);
        }
      }

      // Project CRT Screen bounds when focused so HarisOS sits INSIDE the 3D Macintosh bezel!
      // Synchronously update TV overlay transform in the exact same RAF frame as WebGL render (0-frame lag!)
      // Check whether the 3D Macintosh chassis physically blocks the line of sight from camera to the wall TV
      const tvCenterWorld = new THREE.Vector3();
      const tvWorldRay = new THREE.Raycaster();
      tvScreen.updateWorldMatrix(true, false);
      tvScreen.getWorldPosition(tvCenterWorld);
      const tvDist = currentCamPos.distanceTo(tvCenterWorld);
      const tvDir = tvCenterWorld.clone().sub(currentCamPos).normalize();
      tvWorldRay.set(currentCamPos, tvDir);
      const tvOccludedByMac = (() => {
        const testPts = [
          tvCenterWorld,
          new THREE.Vector3(-TV_LCD_W / 2, TV_LCD_H / 2, 0).applyMatrix4(tvScreen.matrixWorld),
          new THREE.Vector3(TV_LCD_W / 2, TV_LCD_H / 2, 0).applyMatrix4(tvScreen.matrixWorld),
          new THREE.Vector3(-TV_LCD_W / 2, -TV_LCD_H / 2, 0).applyMatrix4(tvScreen.matrixWorld),
          new THREE.Vector3(TV_LCD_W / 2, -TV_LCD_H / 2, 0).applyMatrix4(tvScreen.matrixWorld),
        ];
        for (const pt of testPts) {
          const d = currentCamPos.distanceTo(pt);
          tvWorldRay.set(currentCamPos, pt.clone().sub(currentCamPos).normalize());
          const hits = tvWorldRay.intersectObject(macCabinet, false);
          if (hits.length > 0 && hits[0].distance < d - 0.12) return true;
        }
        return false;
      })();

      const tvEl = propsRef.current.tvOverlayRef?.current;
      if (container && tvEl) {
        if (isFocused || tvOccludedByMac) {
          if (lastTvVisible) {
            tvEl.style.opacity = '0';
            tvEl.style.pointerEvents = 'none';
            tvEl.style.visibility = 'hidden';
            lastTvVisible = false;
          }
        } else {
          const cw = container.clientWidth;
          const ch = Math.max(1, container.clientHeight);
          // Exact millimeter-accurate viewport matching wall_tv.glb's 4-vertex inner LCD opening (2.6436 x 1.3881)
          tvTopLeft.set(-TV_LCD_W / 2, TV_LCD_H / 2, 0).applyMatrix4(tvScreen.matrixWorld).project(camera);
          tvTopRight.set(TV_LCD_W / 2, TV_LCD_H / 2, 0).applyMatrix4(tvScreen.matrixWorld).project(camera);
          tvBotLeft.set(-TV_LCD_W / 2, -TV_LCD_H / 2, 0).applyMatrix4(tvScreen.matrixWorld).project(camera);
          tvBotRight.set(TV_LCD_W / 2, -TV_LCD_H / 2, 0).applyMatrix4(tvScreen.matrixWorld).project(camera);

          const toPx = (v: THREE.Vector3): [number, number] => [
            Math.round((v.x * 0.5 + 0.5) * cw * 10) / 10,
            Math.round((-v.y * 0.5 + 0.5) * ch * 10) / 10,
          ];
          const p0 = toPx(tvTopLeft);
          const p1 = toPx(tvTopRight);
          const p2 = toPx(tvBotLeft);
          const p3 = toPx(tvBotRight);

          camera.getWorldDirection(tvCamDir);
          const allCornersInFront =
            tvTopLeft.z > -1 && tvTopLeft.z < 1 &&
            tvTopRight.z > -1 && tvTopRight.z < 1 &&
            tvBotLeft.z > -1 && tvBotLeft.z < 1 &&
            tvBotRight.z > -1 && tvBotRight.z < 1;
          // Also hide if projected TV corners collide heavily with the 3D Mac screen when zoomed close to desk
          macCabinet.getWorldPosition(tempMacCenter);
          const nearMacCloseUp =
            currentCamPos.distanceTo(tempMacCenter) < 2.25 && !isTvFocused;
          // Hide TV overlay at steep grazing side angles so video never floats past bezel edge
          if (!isRackFocused && !isDeckFocused && !isCatFocused && !isBedFocused && !isSofaFocused && !isVegetaFocused && !posterFocus && !nearMacCloseUp && tvCamDir.z < -0.35 && allCornersInFront && (p1[0] - p0[0]) > 40 && (p2[1] - p0[1]) > 20) {
            const nextTransform = computeMatrix3d(640, 336, p0, p1, p2, p3);
            if (!lastTvVisible) {
              tvEl.style.visibility = 'visible';
              tvEl.style.opacity = '1';
              tvEl.style.pointerEvents = 'auto';
              lastTvVisible = true;
            }
            if (nextTransform !== lastTvTransform) {
              tvEl.style.transform = nextTransform;
              lastTvTransform = nextTransform;
            }
          } else if (lastTvVisible) {
            tvEl.style.opacity = '0';
            tvEl.style.pointerEvents = 'none';
            tvEl.style.visibility = 'hidden';
            lastTvVisible = false;
          }
        }
      }

      hotspotAccum += rawDt;
      if (hotspotAccum >= 0.05 && container) {
        hotspotAccum = 0;
        const cw = container.clientWidth;
        const ch = Math.max(1, container.clientHeight);

        if (!isFocused) {
          camera.getWorldDirection(tempCamDir);
          const behindDesk = currentCamPos.z < -0.35;
          const rawHotspots: HotspotScreenPos[] = hotspotAnchors.map((h) => {
            tempToAnchor.copy(h.pos).sub(currentCamPos).normalize();
            const inFront = tempToAnchor.dot(tempCamDir) > 0.15;
            const occludedByMac =
              (behindDesk && (h.id === 'floppy' || h.id === 'power' || h.id === 'remote' || h.id === 'mac-os')) ||
              (tvOccludedByMac && h.id === 'room-tv');
            projVec.copy(h.pos).project(camera);
            const visible =
              inFront &&
              !occludedByMac &&
              projVec.z < 1 &&
              projVec.x > -0.92 &&
              projVec.x < 0.92 &&
              projVec.y > -0.88 &&
              projVec.y < 0.88;
            return {
              id: h.id,
              label: h.label,
              x: (projVec.x * 0.5 + 0.5) * cw,
              y: (-projVec.y * 0.5 + 0.5) * ch,
              visible,
              accent: h.accent,
            };
          });

          // Screen-space pill de-overlap pass (priority pills keep exact anchor; colliding pills nudge cleanly vertically)
          const placed: { x1: number; y1: number; x2: number; y2: number }[] = [];
          const ordered = rawHotspots.slice().sort((a, b) => (a.accent ? -1 : b.accent ? 1 : 0));
          for (const h of ordered) {
            if (!h.visible) continue;
            const halfW = (h.label.length * 6.8 + 30) / 2;
            const halfH = 15;
            const overlapsAny = (py: number) =>
              placed.some(
                (r) =>
                  !(h.x + halfW < r.x1 || h.x - halfW > r.x2 || py + halfH < r.y1 || py - halfH > r.y2)
              );
            let finalY = h.y;
            if (overlapsAny(finalY)) {
              const offsets = [-34, 34, -68, 68];
              let placedClean = false;
              for (const dy of offsets) {
                const candidate = finalY + dy;
                if (candidate > 54 && candidate < ch - 76 && !overlapsAny(candidate)) {
                  finalY = candidate;
                  placedClean = true;
                  break;
                }
              }
              if (!placedClean) {
                h.visible = false;
                continue;
              }
            }
            h.y = finalY;
            placed.push({
              x1: h.x - halfW - 4,
              y1: finalY - halfH - 3,
              x2: h.x + halfW + 4,
              y2: finalY + halfH + 3,
            });
          }
          setHotspots(rawHotspots);
        }
      }
    };

    // All GLBs and textures are now dispatched — unlock completion gate!
    setupComplete = true;
    if (lastTotal > 0 && lastLoaded >= lastTotal) {
      tryFinishLoading();
    }
    animate();

    return () => {
      disposed = true;
      retryTimers.forEach((tid) => window.clearTimeout(tid));
      retryTimers.clear();
      if (gpuReadyTimer !== null) window.clearTimeout(gpuReadyTimer);
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('dblclick', onDblClickRemote);
      domEl.removeEventListener('contextmenu', onContextMenuZoomOut);
      domEl.removeEventListener('wheel', onRackWheel);
      window.removeEventListener('haris-focus-tv', onFocusTvEvent);
      window.removeEventListener('haris-exit-tv', onExitTvEvent);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      domEl.removeEventListener('dblclick', onDblClickCat);
      window.removeEventListener('keydown', onKeyDownZoomOut);
      posterTextures.forEach((t) => t.dispose());
      floorTex.dispose();
      crtTex.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  const handleHotspotClick = (id: string) => {
    if (id === 'mac-os') {
      retroAudio.windowOpen();
      onAction({ type: 'enter-os' });
    } else if (id === 'floppy') {
      retroAudio.windowOpen();
      onAction({ type: 'toggle-floppy' });
    } else if (id === 'power') {
      retroAudio.click();
      onAction({ type: 'toggle-power' });
    } else if (id === 'remote') {
      retroAudio.click();
      animStateRef.current.remoteClickProgress = 1;
      onAction({ type: 'next-channel' });
    } else if (id === 'room-tv') {
      retroAudio.click();
      onAction({ type: 'toggle-tv-play' });
    } else if (id === 'projects-shelf') {
      retroAudio.windowOpen();
      setFocusedOnRack(true);
    } else if (id === 'hyena') {
      retroAudio.windowOpen();
      setFocusedPoster(null);
      setFocusedOnRack(false);
      setFocusedOnDeck(false);
      setFocusedOnTv(false);
      setFocusedOnBed(false);
      setFocusedOnSofa(false);
      setFocusedOnCat((prev) => !prev);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0c101b] select-none">
      <div ref={containerRef} className="h-full w-full touch-none" />

      {!focusedOnMac && focusedOnRack && (
        <div className="absolute bottom-[112px] sm:bottom-[104px] lg:bottom-[76px] left-1/2 z-35 flex w-fit max-w-[94vw] -translate-x-1/2 flex-col items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-full border-2 border-black bg-white/95 px-1.5 py-1 font-mono text-[10px] sm:text-[11px] font-bold text-black shadow-[3px_3px_0px_#000000]">
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                setRackTier((prev) => Math.max(0, prev - 1));
              }}
              disabled={rackTier === 0}
              title="Scroll Up / Previous Rack Shelf"
              className="flex h-6 w-6 items-center justify-center rounded-full border border-black bg-[#f4f4f0] hover:bg-[#d8ee57] disabled:opacity-35 cursor-pointer"
            >
              ▲
            </button>
            <span className="px-2 whitespace-nowrap">
              {rackTier}/{rackTierLabels.length - 1} · {rackTierLabels[rackTier]}
            </span>
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                setRackTier((prev) => Math.min(rackTierLabels.length - 1, prev + 1));
              }}
              disabled={rackTier === rackTierLabels.length - 1}
              title="Scroll Down / Next Rack Shelf"
              className="flex h-6 w-6 items-center justify-center rounded-full border border-black bg-[#f4f4f0] hover:bg-[#d8ee57] disabled:opacity-35 cursor-pointer"
            >
              ▼
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                setFocusedOnRack(false);
              }}
              className="rounded-full border-2 border-black bg-white px-3.5 py-1.5 font-mono text-[11px] sm:text-xs font-bold text-black shadow-[3px_3px_0px_#000000] hover:bg-[#d8ee57] cursor-pointer whitespace-nowrap"
            >
              ← Back to 360° Room
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.windowOpen();
                setFocusedOnRack(false);
                onAction({ type: 'enter-os', windowId: 'work' });
              }}
              className="rounded-full border-2 border-black bg-[#d8ee57] px-3.5 py-1.5 font-mono text-[11px] sm:text-xs font-bold text-black shadow-[3px_3px_0px_#000000] hover:bg-black hover:text-[#d8ee57] cursor-pointer whitespace-nowrap"
            >
              Open Projects OS →
            </button>
          </div>
        </div>
      )}

      {!focusedOnMac && focusedOnDeck && (
        <div className="absolute bottom-[112px] sm:bottom-[104px] lg:bottom-[76px] left-1/2 z-35 flex w-fit max-w-[94vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setFocusedOnDeck(false);
            }}
            className="rounded-full border-2 border-black bg-white px-3.5 py-1.5 font-mono text-[11px] sm:text-xs font-bold text-black shadow-[3px_3px_0px_#000000] hover:bg-[#d8ee57] cursor-pointer whitespace-nowrap"
          >
            ← Back to 360° Room
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.windowOpen();
              setFocusedOnDeck(false);
              onAction({ type: 'enter-os', windowId: 'skills' });
            }}
            className="rounded-full border-2 border-black bg-[#d8ee57] px-3.5 py-1.5 font-mono text-[11px] sm:text-xs font-bold text-black shadow-[3px_3px_0px_#000000] hover:bg-black hover:text-[#d8ee57] cursor-pointer whitespace-nowrap"
          >
            Open Toolkit &amp; Skills →
          </button>
        </div>
      )}

      {!focusedOnMac && focusedPoster && (
        <div className="absolute bottom-[112px] sm:bottom-[104px] lg:bottom-[76px] left-1/2 z-35 flex w-fit max-w-[94vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setFocusedPoster(null);
            }}
            className="rounded-full border-2 border-black bg-white px-3.5 py-1.5 font-mono text-[11px] sm:text-xs font-bold text-black shadow-[3px_3px_0px_#000000] hover:bg-[#d8ee57] cursor-pointer whitespace-nowrap"
          >
            ← Back to 360° Room
          </button>
          <button
            type="button"
            onClick={() => {
              const wid = focusedPoster.windowId;
              retroAudio.windowOpen();
              setFocusedPoster(null);
              onAction({ type: 'enter-os', windowId: wid });
            }}
            className="rounded-full border border-white/80 bg-white/75 px-4 py-2 text-[11px] sm:text-xs font-semibold text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-slate-900 hover:text-white hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap"
          >
            Open →
          </button>
        </div>
      )}

      {!focusedOnMac && focusedOnTv && (
        <div className="absolute bottom-[96px] sm:bottom-[86px] left-1/2 z-35 flex w-fit max-w-[94vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setFocusedOnTv(false);
            }}
            className="rounded-full border border-white/80 bg-white/75 px-4 py-2 text-[11px] sm:text-xs font-semibold text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-slate-900 hover:text-white hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap"
          >
            ← Back to 360° Room
          </button>
        </div>
      )}

      {!focusedOnMac && focusedOnCat && (
        <div className="absolute bottom-[96px] sm:bottom-[86px] left-1/2 z-35 flex w-fit max-w-[94vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setFocusedOnCat(false);
            }}
            className="rounded-full border border-white/80 bg-white/75 px-4 py-2 text-[11px] sm:text-xs font-semibold text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-slate-900 hover:text-white hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap"
          >
            ← Back to 360° Room
          </button>
        </div>
      )}

      {!focusedOnMac && (
        <div className="pointer-events-auto absolute bottom-[84px] left-3 sm:bottom-5 sm:left-5 z-35 select-none">
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setFpsExpanded((v) => !v);
            }}
            title="Live 3D Frame Rate & Frame Time (tracks your display's actual refresh rate)"
            className="flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-slate-900 shadow-[0_8px_24px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/90 cursor-pointer whitespace-nowrap tabular-nums"
          >
            <span
              ref={fpsDotRef}
              className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
            />
            <span>
              <span ref={fpsValRef} className="font-bold">60</span> FPS
            </span>
            {fpsExpanded && (
              <>
                <span className="text-slate-400">·</span>
                <span ref={fpsMsRef} className="text-slate-600 font-medium">16.7ms</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-600 font-medium">
                  Peak <span ref={fpsPeakRef} className="font-bold text-slate-900">60</span>
                </span>
                <span className="text-slate-400 hidden sm:inline">·</span>
                <span ref={fpsBadgeRef} className="hidden sm:inline text-[10px] font-semibold text-emerald-700">
                  TARGET 144Hz+
                </span>
              </>
            )}
          </button>
        </div>
      )}

      {failedGlbCount >= 2 && (
        <div className="pointer-events-auto absolute top-[62px] left-1/2 z-40 -translate-x-1/2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full border border-white/80 bg-white/85 px-4 py-1.5 text-[11px] font-semibold text-slate-900 shadow-[0_8px_24px_rgba(15,23,42,0.2)] backdrop-blur-2xl hover:bg-slate-900 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            ↻ Reload 3D Models ({failedGlbCount} paused)
          </button>
        </div>
      )}

      {!focusedOnMac && (focusedOnBed || focusedOnSofa || focusedOnVegeta) && (
        <div className="absolute bottom-[96px] sm:bottom-[86px] left-1/2 z-35 flex w-fit max-w-[94vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setFocusedOnBed(false);
              setFocusedOnSofa(false);
              setFocusedOnVegeta(false);
            }}
            className="rounded-full border border-white/80 bg-white/75 px-4 py-2 text-[11px] sm:text-xs font-semibold text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-slate-900 hover:text-white hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap"
          >
            ← Back to 360° Room
          </button>
        </div>
      )}

      {!focusedOnMac && !focusedOnRack && !focusedOnDeck && !focusedPoster && !focusedOnTv && !focusedOnCat && !focusedOnBed && !focusedOnSofa && !focusedOnVegeta && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {hotspots.map(
            (h) =>
              h.visible && (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleHotspotClick(h.id)}
                  style={{
                    transform: `translate3d(${h.x}px, ${h.y}px, 0) translate(-50%, -50%)`,
                  }}
                  className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] sm:text-[11px] font-semibold tracking-wide shadow-[0_10px_26px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 active:scale-95 cursor-pointer ${
                    h.accent
                      ? 'border-white/90 bg-white/85 text-slate-950 hover:bg-slate-900 hover:text-white'
                      : 'border-white/80 bg-white/74 text-slate-800 hover:bg-white/95 hover:text-slate-950'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      h.accent ? 'bg-blue-500 shadow-[0_0_6px_rgba(59,130,246,0.75)]' : 'bg-emerald-500'
                    }`}
                  />
                  <span>{h.label}</span>
                </button>
              )
          )}
        </div>
      )}

      {!focusedOnMac && !focusedOnRack && !focusedOnDeck && !focusedPoster && !focusedOnTv && hoveredPart && (
        <div className="pointer-events-none absolute bottom-[112px] sm:bottom-[104px] lg:bottom-[76px] left-1/2 z-20 -translate-x-1/2 max-w-[90vw] truncate rounded-full border border-white/80 bg-white/78 px-3.5 py-1 text-[11px] font-semibold text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-2xl whitespace-nowrap">
          {hoveredPart}
        </div>
      )}
    </div>
  );
}
