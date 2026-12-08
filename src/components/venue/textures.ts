import * as THREE from "three";

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** 105x68 m pitch at 10 px/m with mowing stripes and markings. */
export function pitchTexture() {
  return canvasTex(1050, 680, (g) => {
    for (let i = 0; i < 14; i++) {
      g.fillStyle = i % 2 ? "#3f7a3a" : "#468742";
      g.fillRect(i * 75, 0, 75, 680);
    }
    g.strokeStyle = "rgba(255,255,255,0.92)";
    g.lineWidth = 3;
    g.strokeRect(2, 2, 1046, 676);
    g.beginPath();
    g.moveTo(525, 0);
    g.lineTo(525, 680);
    g.stroke();
    g.beginPath();
    g.arc(525, 340, 91.5, 0, Math.PI * 2);
    g.stroke();
    for (const x of [0, 1050]) {
      const s = x === 0 ? 1 : -1;
      g.strokeRect(x === 0 ? 2 : 1050 - 165, 340 - 201.6, 165 * s * s - 2, 403.2);
      g.strokeRect(x === 0 ? 2 : 1050 - 55, 340 - 91.6, 53, 183.2);
      g.beginPath();
      g.arc(x === 0 ? 110 : 940, 340, 91.5, x === 0 ? -0.93 : Math.PI - 0.93, x === 0 ? 0.93 : Math.PI + 0.93);
      g.stroke();
    }
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(525, 340, 4, 0, Math.PI * 2);
    g.fill();
  });
}

/** 28x15 m basketball court at 20 px/m. */
export function courtTexture() {
  return canvasTex(1120, 600, (g) => {
    for (let i = 0; i < 40; i++) {
      g.fillStyle = i % 2 ? "#c9955c" : "#c08a51";
      g.fillRect(i * 28, 0, 28, 600);
    }
    g.fillStyle = "#1f3a5f";
    g.fillRect(0, 0, 1120, 600);
    g.fillStyle = "#c48e55";
    g.fillRect(20, 20, 1080, 560);
    for (let i = 0; i < 38; i++) {
      g.fillStyle = `rgba(80,40,10,${0.04 + (i % 3) * 0.03})`;
      g.fillRect(20 + i * 28.4, 20, 2, 560);
    }
    g.strokeStyle = "#fff";
    g.lineWidth = 4;
    g.strokeRect(20, 20, 1080, 560);
    g.beginPath();
    g.moveTo(560, 20);
    g.lineTo(560, 580);
    g.stroke();
    g.beginPath();
    g.arc(560, 300, 36, 0, Math.PI * 2);
    g.stroke();
    for (const side of [0, 1]) {
      const x = side ? 1100 : 20;
      const d = side ? -1 : 1;
      g.fillStyle = "rgba(31,58,95,0.85)";
      g.fillRect(side ? x - 116 : x, 300 - 49, 116, 98);
      g.strokeRect(side ? x - 116 : x, 300 - 49, 116, 98);
      g.beginPath();
      g.arc(x + d * 31, 300, 135, side ? Math.PI / 2 + 0.2 : -Math.PI / 2 + 0.2, side ? (3 * Math.PI) / 2 - 0.2 : Math.PI / 2 - 0.2, false);
      g.stroke();
    }
  });
}

export function noiseTexture(base: string, spot: string, repeat: number) {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = spot;
      g.globalAlpha = 0.04 + ((i * 37) % 10) / 120;
      const x = (i * 97) % 256;
      const y = (i * 61 + ((i * 13) % 7) * 17) % 256;
      g.fillRect(x, y, 2 + (i % 3), 2 + (i % 2));
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  return t;
}
