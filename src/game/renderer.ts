import { getKnifeSpec } from './knives';
import type { KnifeId, TargetTheme } from './types';

export interface TargetPalette {
  outerBark: string;
  innerBark: string;
  faceLight: string;
  faceMid: string;
  faceDark: string;
  ring: string;
  crack: string;
  splinter: string;
}

export function getTargetPalette(theme: TargetTheme): TargetPalette {
  switch (theme) {
    case 'birch':
      return {
        outerBark: '#7f786d',
        innerBark: '#cfc6b8',
        faceLight: '#f3ebd8',
        faceMid: '#e1d3b5',
        faceDark: '#cbb895',
        ring: '#b8a07a',
        crack: '#7c6545',
        splinter: '#e7dac0',
      };
    case 'cedar':
      return {
        outerBark: '#5c3322',
        innerBark: '#945236',
        faceLight: '#d88e60',
        faceMid: '#bc6f44',
        faceDark: '#96512e',
        ring: '#7d3e21',
        crack: '#4f2411',
        splinter: '#d98c5c',
      };
    case 'mahogany':
      return {
        outerBark: '#381e1a',
        innerBark: '#69342d',
        faceLight: '#9e5346',
        faceMid: '#7d3d33',
        faceDark: '#5b2922',
        ring: '#4d201a',
        crack: '#2c110d',
        splinter: '#9e5548',
      };
    case 'lemon':
      return {
        outerBark: '#d9a404',
        innerBark: '#f7d83b',
        faceLight: '#fff8d4',
        faceMid: '#ffe866',
        faceDark: '#f2c822',
        ring: '#f0b814',
        crack: '#cf9800',
        splinter: '#ffe75c',
      };
    case 'cheese':
      return {
        outerBark: '#c48617',
        innerBark: '#e5a92a',
        faceLight: '#ffe17d',
        faceMid: '#f7c948',
        faceDark: '#e3ac26',
        ring: '#d19819',
        crack: '#b57b10',
        splinter: '#fad154',
      };
    case 'shield':
      return {
        outerBark: '#394652',
        innerBark: '#738594',
        faceLight: '#9c2d2d',
        faceMid: '#7c2020',
        faceDark: '#561515',
        ring: '#c9a14e',
        crack: '#2c1b1b',
        splinter: '#d9c282',
      };
    case 'compass':
      return {
        outerBark: '#7a5824',
        innerBark: '#c89b44',
        faceLight: '#f4ecd6',
        faceMid: '#e6d8b8',
        faceDark: '#cdb98e',
        ring: '#9b7130',
        crack: '#3e2d15',
        splinter: '#d9b566',
      };
    case 'donut':
      return {
        outerBark: '#8f5932',
        innerBark: '#d4945c',
        faceLight: '#ff96ba',
        faceMid: '#f26b9c',
        faceDark: '#d64c80',
        ring: '#b83265',
        crack: '#752344',
        splinter: '#ff9ec2',
      };
    case 'crown':
      return {
        outerBark: '#6b4710',
        innerBark: '#d9a441',
        faceLight: '#9e2632',
        faceMid: '#781924',
        faceDark: '#4f0e16',
        ring: '#f5c451',
        crack: '#38090f',
        splinter: '#f5c451',
      };
    case 'oak':
    default:
      return {
        outerBark: '#4f321e',
        innerBark: '#7e5232',
        faceLight: '#e3be88',
        faceMid: '#cb9a60',
        faceDark: '#a97740',
        ring: '#8c5e31',
        crack: '#573619',
        splinter: '#dba96b',
      };
  }
}

/**
 * Draws a bespoke throwing knife centered at (0, 0), pointing UP:
 *   blade tip at y = -scale * 62
 *   handle pommel at y = +scale * 54
 *   impact anchor (where blade sticks into log) is around y = -scale * 22
 */
export function drawKnife(
  ctx: CanvasRenderingContext2D,
  knifeId: KnifeId,
  scale = 1,
  options?: { shadow?: boolean; flash?: number },
): void {
  const spec = getKnifeSpec(knifeId);
  ctx.save();
  ctx.scale(scale, scale);

  if (options?.shadow) {
    // Fast, crisp drop shadow (zero shadowBlur overhead for rock-solid 60fps everywhere).
    ctx.save();
    ctx.translate(4, 6);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.moveTo(0, -61);
    ctx.quadraticCurveTo(9, -28, 8.5, 4);
    ctx.lineTo(10.5, 5);
    ctx.lineTo(10.5, 8);
    ctx.lineTo(6.5, 8);
    ctx.lineTo(7.5, 48);
    ctx.quadraticCurveTo(0, 56, -7.5, 48);
    ctx.lineTo(-6.5, 8);
    ctx.lineTo(-10.5, 8);
    ctx.lineTo(-10.5, 5);
    ctx.lineTo(-8.5, 4);
    ctx.quadraticCurveTo(-9, -28, 0, -61);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Handle silhouette (y = 8 to 52).
  if (spec.style === 'kunai') {
    // Cord-wrapped grip + ring pommel.
    ctx.fillStyle = spec.handleColor;
    ctx.beginPath();
    ctx.roundRect(-5, 6, 10, 34, 3);
    ctx.fill();
    ctx.strokeStyle = spec.handleAccent;
    ctx.lineWidth = 2;
    for (let y = 11; y <= 35; y += 6) {
      ctx.beginPath();
      ctx.moveTo(-5, y);
      ctx.lineTo(5, y + 3);
      ctx.stroke();
    }
    ctx.strokeStyle = spec.handleAccent;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 48, 7.5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = spec.handleColor;
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(6, 6);
    ctx.quadraticCurveTo(8, 28, 7.5, 48);
    ctx.quadraticCurveTo(0, 56, -7.5, 48);
    ctx.quadraticCurveTo(-8, 28, -6, 6);
    ctx.closePath();
    ctx.fill();

    // Subtle handle outline.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Grip detail.
    if (spec.style === 'tanto') {
      ctx.strokeStyle = spec.handleAccent;
      ctx.lineWidth = 2.2;
      for (let y = 13; y <= 41; y += 7) {
        ctx.beginPath();
        ctx.moveTo(-6.2, y - 2);
        ctx.lineTo(0, y + 2);
        ctx.lineTo(6.2, y - 2);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = spec.handleAccent;
      ctx.beginPath();
      ctx.arc(0, 19, 2.2, 0, Math.PI * 2);
      ctx.arc(0, 33, 2.2, 0, Math.PI * 2);
      ctx.arc(0, 44, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crossguard / bolster.
  ctx.fillStyle = spec.guardColor;
  if (spec.style === 'royal') {
    ctx.beginPath();
    ctx.moveTo(-16, 6);
    ctx.quadraticCurveTo(0, 12, 16, 6);
    ctx.lineTo(14, 1);
    ctx.quadraticCurveTo(0, 5, -14, 1);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.roundRect(-10.5, 2, 21, 5.5, 2.5);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Blade geometry (tip at y = -62).
  if (spec.style === 'cleaver') {
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.lineTo(-14, -44);
    ctx.lineTo(0, -61);
    ctx.lineTo(12, -48);
    ctx.lineTo(10, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeColor;
    ctx.fill();

    // Bevel highlight.
    ctx.beginPath();
    ctx.moveTo(0, -61);
    ctx.lineTo(12, -48);
    ctx.lineTo(10, 2);
    ctx.lineTo(2, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeEdge;
    ctx.fill();

    // Cleaver hanging hole.
    ctx.fillStyle = '#18242e';
    ctx.beginPath();
    ctx.arc(-6, -42, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.style === 'tanto') {
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-8, -42);
    ctx.lineTo(0, -62);
    ctx.lineTo(8.5, -46);
    ctx.lineTo(7, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeColor;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.lineTo(8.5, -46);
    ctx.lineTo(7, 2);
    ctx.lineTo(1, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeEdge;
    ctx.fill();
  } else if (spec.style === 'kunai') {
    ctx.beginPath();
    ctx.moveTo(-2.5, 2);
    ctx.lineTo(-11.5, -24);
    ctx.lineTo(0, -62);
    ctx.lineTo(11.5, -24);
    ctx.lineTo(2.5, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeColor;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.lineTo(11.5, -24);
    ctx.lineTo(2.5, 2);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeEdge;
    ctx.fill();
  } else {
    // Classic chef / Damascus / Royal spear blade.
    ctx.beginPath();
    ctx.moveTo(-8.5, 2);
    ctx.quadraticCurveTo(-9.5, -28, 0, -62);
    ctx.quadraticCurveTo(9.5, -28, 8.5, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeColor;
    ctx.fill();

    // Right edge specular highlight.
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.quadraticCurveTo(9.5, -28, 8.5, 2);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeEdge;
    ctx.fill();

    // Left shadow bevel.
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.quadraticCurveTo(-9.5, -28, -8.5, 2);
    ctx.lineTo(-2, 2);
    ctx.closePath();
    ctx.fillStyle = spec.bladeShadow;
    ctx.globalAlpha = 0.45;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (spec.style === 'damascus') {
      ctx.strokeStyle = 'rgba(30, 40, 48, 0.42)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 4; i += 1) {
        const y0 = -6 - i * 11;
        ctx.beginPath();
        ctx.moveTo(-5.5, y0);
        ctx.quadraticCurveTo(0, y0 - 6, 5.5, y0 - 2);
        ctx.stroke();
      }
    } else if (spec.style === 'royal') {
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(0, -4);
      ctx.stroke();
    }
  }

  // Crisp steel outline.
  ctx.strokeStyle = 'rgba(15, 22, 28, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (options?.flash && options.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.9, options.flash)})`;
    ctx.beginPath();
    ctx.roundRect(-14, -64, 28, 120, 6);
    ctx.fill();
  }

  ctx.restore();
}

/** Draws a glossy red apple anchored at (0, 0) standing vertically outward along +Y. */
export function drawApple(ctx: CanvasRenderingContext2D, scale = 1): void {
  ctx.save();
  ctx.scale(scale, scale);

  // Soft shadow on rim.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 17, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stem pointing inward toward the log.
  ctx.strokeStyle = '#5c341d';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.quadraticCurveTo(2, -18, 6, -20);
  ctx.stroke();

  // Crisp green leaf.
  ctx.fillStyle = '#4fb348';
  ctx.beginPath();
  ctx.moveTo(2, -14);
  ctx.quadraticCurveTo(13, -19, 13, -8);
  ctx.quadraticCurveTo(5, -7, 2, -14);
  ctx.fill();

  // Apple body (double-lobe silhouette).
  const grad = ctx.createRadialGradient(-5, -3, 2, 0, 2, 17);
  grad.addColorStop(0, '#ff6154');
  grad.addColorStop(0.55, '#d92626');
  grad.addColorStop(1, '#8c1118');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.bezierCurveTo(-9, -15, -18, -7, -14, 7);
  ctx.bezierCurveTo(-11, 16, -3, 18, 0, 15);
  ctx.bezierCurveTo(3, 18, 11, 16, 14, 7);
  ctx.bezierCurveTo(18, -7, 9, -15, 0, -10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(65, 6, 10, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Glossy specular crescent.
  ctx.fillStyle = 'rgba(255, 240, 235, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-6.5, -2.5, 3, 5.2, 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the full spinning target face centered at (0, 0) with radius `r`.
 * Also handles boss target artwork (Lemon, Cheese, Shield, Compass) and impact flash.
 */
export function drawTargetFace(
  ctx: CanvasRenderingContext2D,
  theme: TargetTheme,
  r: number,
  hitFlash = 0,
): void {
  const pal = getTargetPalette(theme);

  // Outer ambient drop shadow (fast radial gradient instead of heavy shadowBlur).
  const shadowGrad = ctx.createRadialGradient(0, 14, r * 0.65, 0, 14, r * 1.26);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
  shadowGrad.addColorStop(0.62, 'rgba(0, 0, 0, 0.24)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.arc(0, 14, r * 1.26, 0, Math.PI * 2);
  ctx.fill();

  // Bark / rim band.
  ctx.fillStyle = pal.outerBark;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner bark chamfer.
  ctx.fillStyle = pal.innerBark;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.915, 0, Math.PI * 2);
  ctx.fill();

  // Face radial gradient.
  const faceR = r * 0.865;
  const grad = ctx.createRadialGradient(-r * 0.16, -r * 0.2, r * 0.08, 0, 0, faceR);
  grad.addColorStop(0, pal.faceLight);
  grad.addColorStop(0.62, pal.faceMid);
  grad.addColorStop(1, pal.faceDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, faceR, 0, Math.PI * 2);
  ctx.fill();

  if (theme === 'lemon') {
    // Bright white pith ring.
    ctx.strokeStyle = '#fffde8';
    ctx.lineWidth = r * 0.065;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.81, 0, Math.PI * 2);
    ctx.stroke();

    // 8 citrus segments.
    ctx.fillStyle = '#ffdf38';
    for (let i = 0; i < 8; i += 1) {
      const a0 = (i * Math.PI * 2) / 8 + 0.05;
      const a1 = ((i + 1) * Math.PI * 2) / 8 - 0.05;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 0.76, a0, a1);
      ctx.closePath();
      ctx.fill();

      // Inner juicy sheen wedge.
      ctx.fillStyle = 'rgba(255, 250, 200, 0.35)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 0.56, a0 + 0.08, a1 - 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffdf38';
    }
    // Center pith dot.
    ctx.fillStyle = '#fffde8';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'cheese') {
    // Classic Swiss cheese wheel craters.
    const holes = [
      { x: -0.34, y: -0.26, hr: 0.16 },
      { x: 0.32, y: -0.32, hr: 0.11 },
      { x: 0.28, y: 0.26, hr: 0.19 },
      { x: -0.26, y: 0.36, hr: 0.12 },
      { x: -0.02, y: 0.02, hr: 0.09 },
      { x: 0.48, y: -0.04, hr: 0.075 },
      { x: -0.5, y: 0.05, hr: 0.08 },
    ];
    for (const h of holes) {
      ctx.fillStyle = '#c98816';
      ctx.beginPath();
      ctx.arc(h.x * r, h.y * r, h.hr * r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e5a92a';
      ctx.beginPath();
      ctx.arc((h.x + 0.018) * r, (h.y + 0.022) * r, h.hr * r * 0.86, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'shield') {
    // Quartered heraldic buckler.
    ctx.fillStyle = '#1f2d38';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, faceR, 0, Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, faceR, Math.PI, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();

    // Brass cross bands.
    ctx.strokeStyle = '#d4aa52';
    ctx.lineWidth = r * 0.055;
    ctx.beginPath();
    ctx.moveTo(-faceR, 0);
    ctx.lineTo(faceR, 0);
    ctx.moveTo(0, -faceR);
    ctx.lineTo(0, faceR);
    ctx.stroke();

    // Rivets around outer iron ring.
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI * 2) / 12;
      ctx.fillStyle = '#d5dfe6';
      ctx.beginPath();
      ctx.arc(Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9, r * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center steel boss.
    const bossGrad = ctx.createRadialGradient(-r * 0.06, -r * 0.06, 2, 0, 0, r * 0.24);
    bossGrad.addColorStop(0, '#eef4f8');
    bossGrad.addColorStop(0.55, '#99a8b5');
    bossGrad.addColorStop(1, '#3b4854');
    ctx.fillStyle = bossGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.23, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4aa52';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (theme === 'compass') {
    // Antique brass degree ticks.
    for (let i = 0; i < 36; i += 1) {
      const a = (i * Math.PI * 2) / 36;
      const major = i % 3 === 0;
      const r0 = major ? r * 0.7 : r * 0.77;
      const r1 = r * 0.84;
      ctx.strokeStyle = major ? '#3b2b14' : 'rgba(59,43,20,0.45)';
      ctx.lineWidth = major ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * r0, Math.cos(a) * r0);
      ctx.lineTo(Math.sin(a) * r1, Math.cos(a) * r1);
      ctx.stroke();
    }
    // 4-point compass rose.
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i === 0 ? '#a82c2c' : '#2d3a45';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(r * 0.12, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d9b566';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(-r * 0.12, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'donut') {
    // Warm golden-brown dough edge ring.
    ctx.strokeStyle = '#d99a5b';
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.87, 0, Math.PI * 2);
    ctx.stroke();

    // Wavy pink icing sheen.
    ctx.strokeStyle = 'rgba(255, 224, 236, 0.52)';
    ctx.lineWidth = r * 0.07;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, Math.PI * 1.15, Math.PI * 1.78);
    ctx.stroke();

    // Colorful sprinkles.
    const sprinkleColors = ['#fff59d', '#7dd3fc', '#ffffff', '#fde047', '#a7f3d0'];
    for (let i = 0; i < 18; i += 1) {
      const a = (i * Math.PI * 2) / 18 + (i % 2) * 0.15;
      const dist = r * (0.46 + (i % 3) * 0.13);
      ctx.save();
      ctx.translate(Math.sin(a) * dist, Math.cos(a) * dist);
      ctx.rotate(a + i * 0.9);
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.beginPath();
      ctx.roundRect(-r * 0.055, -r * 0.018, r * 0.11, r * 0.036, r * 0.018);
      ctx.fill();
      ctx.restore();
    }

    // Donut center hole matching dark workshop backdrop.
    ctx.fillStyle = '#a86b3a';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#142029';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.21, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'crown') {
    // Royal velvet quilted spokes & gilded filigree.
    ctx.strokeStyle = '#f5c451';
    ctx.lineWidth = r * 0.035;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI * 2) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * r * 0.24, Math.cos(a) * r * 0.24);
      ctx.lineTo(Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82);
      ctx.stroke();
    }

    // Alternating sapphire & emerald jewels around the brass bezel.
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#34d399';
      ctx.beginPath();
      ctx.arc(Math.sin(a) * r * 0.895, Math.cos(a) * r * 0.895, r * 0.048, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff5d6';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Center gold crown medallion.
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7d572';
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, r * 0.1);
    ctx.lineTo(-r * 0.14, -r * 0.1);
    ctx.lineTo(-r * 0.05, 0);
    ctx.lineTo(0, -r * 0.14);
    ctx.lineTo(r * 0.05, 0);
    ctx.lineTo(r * 0.14, -r * 0.1);
    ctx.lineTo(r * 0.16, r * 0.1);
    ctx.closePath();
    ctx.fill();
  } else {
    // Organic wood-grain rings.
    ctx.strokeStyle = pal.ring;
    ctx.lineCap = 'round';
    const ringScales = [0.73, 0.59, 0.44, 0.3, 0.16];
    ringScales.forEach((s, i) => {
      ctx.globalAlpha = i % 2 === 0 ? 0.5 : 0.32;
      ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.ellipse(
        (i % 2 === 0 ? 1 : -1) * r * 0.015,
        (i % 3 === 0 ? -1 : 1) * r * 0.01,
        r * s,
        r * (s - 0.012),
        i * 0.4,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Subtle radial drying cracks.
    ctx.strokeStyle = pal.crack;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.45;
    const cracks = [0.4, 2.35, 4.4];
    for (const ca of cracks) {
      ctx.beginPath();
      ctx.moveTo(Math.sin(ca) * r * 0.25, Math.cos(ca) * r * 0.25);
      ctx.lineTo(Math.sin(ca + 0.05) * r * 0.56, Math.cos(ca + 0.05) * r * 0.56);
      ctx.lineTo(Math.sin(ca - 0.02) * r * 0.78, Math.cos(ca - 0.02) * r * 0.78);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Bark notch marks on outer rim so spin speed & reversals read crystal-clear!
    ctx.fillStyle = pal.faceDark;
    for (let i = 0; i < 10; i += 1) {
      const a = (i * Math.PI * 2) / 10 + (i % 2) * 0.12;
      ctx.beginPath();
      ctx.arc(Math.sin(a) * r * 0.96, Math.cos(a) * r * 0.96, r * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center wood knot.
    ctx.fillStyle = pal.ring;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Rim highlight bevel.
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 1.5, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Hit impact flash overlay.
  if (hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 246, 220, ${Math.min(0.55, hitFlash * 0.6)})`;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
