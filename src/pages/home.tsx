import { useEffect, useRef } from 'preact/hooks';
import { L, T, num } from '../app/i18n';
import { settings } from '../app/bank';
import { YARDS, url } from '../app/yards';
import { SIM } from '../ui/bits';
import { reduced } from '../ui/canvas';
import './home.css';

const PAINT = ['#dc4327', '#14694c', '#2550c8', '#75308a', '#96203f', '#0b7482', '#e8a11d'];
const HEIGHT = [0.62, 0.5, 0.56, 0.86, 0.6, 0.46, 0.68];

/** Nupiešia gatvę su septyniais namais ir jų vartais; šlapias grindinys ir atspindžiai – šešėliuoklėje. */
function paintStreet(c: CanvasRenderingContext2D, w: number, h: number, night: boolean) {
  const g = c.createLinearGradient(0, 0, 0, h);
  if (night) { g.addColorStop(0, '#0a1c24'); g.addColorStop(0.7, '#1c4351'); g.addColorStop(1, '#6b5b52'); }
  else { g.addColorStop(0, '#8fc3c4'); g.addColorStop(0.62, '#d5e6dc'); g.addColorStop(1, '#f7cfa6'); }
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // Saulė arba mėnulis
  c.fillStyle = night ? '#f3ead0' : '#fff3d9'; c.beginPath(); c.arc(w * 0.83, h * (night ? 0.2 : 0.3), Math.min(w, h) * (night ? 0.045 : 0.085), 0, 7); c.fill();
  // Tolimi stogai
  c.fillStyle = night ? '#143440' : '#a9c9c0'; c.beginPath(); c.moveTo(0, h);
  for (let x = 0, k = 0; x <= w + 90; k++) { const s = 46 + ((k * 37) % 50), y = h * (0.52 + ((k * 53) % 17) / 100); c.lineTo(x, y); c.lineTo(x + s / 2, y - s * 0.42); c.lineTo(x + s, y); x += s; }
  c.lineTo(w, h); c.fill();
  const m = w < 640 ? 8 : w * 0.03, gap = w < 640 ? 4 : 10, bw = (w - 2 * m - gap * 6) / 7, base = h - Math.max(14, h * 0.05), H = Math.min(h * 0.72, bw * 2.5);
  const lit = night ? '#ffd98a' : '#0f2a30', ink = '#0f2a30';
  PAINT.forEach((col, i) => {
    const x = m + i * (bw + gap), bh = H * HEIGHT[i], y = base - bh, r = bw * 0.36;
    c.fillStyle = col;
    if (i === 0) { c.beginPath(); c.moveTo(x, base); c.lineTo(x, y); c.lineTo(x + bw / 2, y - r); c.lineTo(x + bw, y); c.lineTo(x + bw, base); c.fill(); // aitvaras
      const kx = x + bw * 0.9, ky = y - r - H * 0.2, s = bw * 0.13; c.strokeStyle = night ? '#fff' : ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + bw / 2, y - r); c.quadraticCurveTo(x + bw * 0.6, ky + 10, kx, ky); c.stroke();
      c.save(); c.translate(kx, ky); c.rotate(0.5); c.fillStyle = col; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.8, 0); c.lineTo(0, s * 1.3); c.lineTo(-s * 0.8, 0); c.fill(); c.restore(); }
    if (i === 1) { c.fillRect(x, y, bw, bh); c.fillStyle = ink; c.fillRect(x - 3, y - 7, bw + 6, 9); c.fillStyle = col; c.beginPath(); c.moveTo(x + bw * 0.2, y - 6); c.lineTo(x + bw / 2, y - r * 0.9); c.lineTo(x + bw * 0.8, y - 6); c.fill(); }
    if (i === 2) { const n = 3, s = bw / n; c.beginPath(); c.moveTo(x, base); for (let k = 0; k < n; k++) { c.lineTo(x + k * s, y - r * 0.6); c.lineTo(x + (k + 1) * s, y); } c.lineTo(x + bw, base); c.fill(); }
    if (i === 3) { const a = bw * 0.1; c.beginPath(); c.moveTo(x + a * 0.4, base); c.lineTo(x + a * 1.8, y); c.lineTo(x + bw - a * 1.8, y); c.lineTo(x + bw - a * 0.4, base); c.fill(); c.fillStyle = '#fff'; c.fillRect(x + a * 1.35, y + bh * 0.14, bw - a * 2.7, bh * 0.1); // bokštas
      c.fillStyle = ink; c.fillRect(x + a * 1.3, y - 4, bw - a * 2.6, 6); c.fillStyle = night ? '#ffe7a8' : '#fff3d9'; c.fillRect(x + bw * 0.32, y - r * 0.6, bw * 0.36, r * 0.6 - 3); c.fillStyle = ink; c.beginPath(); c.arc(x + bw / 2, y - r * 0.6, bw * 0.22, Math.PI, 0); c.fill();
      if (night) { const b = c.createLinearGradient(x + bw / 2, 0, x + bw / 2 - w * 0.4, 0); b.addColorStop(0, 'rgba(255,231,168,.4)'); b.addColorStop(1, 'rgba(255,231,168,0)'); c.fillStyle = b; c.beginPath(); c.moveTo(x + bw / 2, y - r * 0.35); c.lineTo(x - w * 0.4, y - r * 0.35 - H * 0.16); c.lineTo(x - w * 0.4, y + H * 0.05); c.fill(); } }
    if (i === 4) { c.fillRect(x, y, bw, bh); c.beginPath(); c.ellipse(x + bw / 2, y + 1, bw * 0.46, r * 0.95, 0, Math.PI, 0); c.fill(); c.fillStyle = ink; c.fillRect(x - 3, y - 2, bw + 6, 6); c.fillRect(x + bw / 2 - 1.5, y - r * 1.3, 3, r * 0.4); }
    if (i === 5) { c.beginPath(); c.moveTo(x, base); c.lineTo(x, y + bh * 0.24); c.quadraticCurveTo(x + bw / 2, y - bh * 0.24, x + bw, y + bh * 0.24); c.lineTo(x + bw, base); c.fill(); for (const k of [0.12, 0.88]) { c.fillStyle = ink; c.fillRect(x + bw * k - 1.5, y - r * 0.7, 3, r * 1.3); c.fillStyle = k < 0.5 ? '#e8a11d' : '#dc4327'; c.beginPath(); c.moveTo(x + bw * k + 1, y - r * 0.7); c.lineTo(x + bw * k + bw * 0.2, y - r * 0.5); c.lineTo(x + bw * k + 1, y - r * 0.3); c.fill(); } }
    if (i === 6) { c.fillRect(x, y + bh * 0.2, bw, bh * 0.8); c.beginPath(); c.moveTo(x - 4, y + bh * 0.24); c.quadraticCurveTo(x + bw * 0.38, y + bh * 0.1, x + bw / 2, y - r * 0.9); c.quadraticCurveTo(x + bw * 0.62, y + bh * 0.1, x + bw + 4, y + bh * 0.24); c.fill(); for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#fff' : ink; c.beginPath(); c.arc(x + (bw * (k + 0.5)) / 5, y + bh * 0.23, bw / 10, 0, Math.PI); c.fill(); } }
    // Vartai į kiemą ir numeris
    c.fillStyle = lit; const dw = bw * 0.4, dh = Math.min(bh * 0.4, bw * 0.52);
    c.beginPath(); c.roundRect(x + bw / 2 - dw / 2, base - dh, dw, dh, [dw / 2, dw / 2, 0, 0]); c.fill();
    c.fillStyle = i === 6 ? '#1f1a08' : '#fff'; c.font = `900 ${bw * 0.5}px "Big Shoulders Stencil Variable"`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('' + (i + 1), x + bw / 2, i === 3 ? y + bh * 0.52 : base - dh - (bh - dh) * (i === 6 ? 0.36 : 0.5));
  });
  c.fillStyle = ink; c.fillRect(0, base, w, h - base);
  c.fillStyle = 'rgba(255,255,255,.14)'; for (let x = 0, k = 0; x < w; x += 58, k++) c.fillRect(x, base, 2, h - base);
}

/** Viršuje – nupiešta gatvė, apačioje – jos atspindys šlapiame grindinyje su perspektyviai mažėjančiais akmenimis. */
const FRAG = `precision highp float;uniform sampler2D s;uniform float t,ph;uniform vec2 r;uniform vec3 deep;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/r;u.y=1.-u.y;
if(u.y<ph){gl_FragColor=texture2D(s,vec2(u.x,u.y/ph));return;}
float d=(u.y-ph)/(1.-ph),z=1./(d*.9+.16);
vec2 g=vec2((u.x-.5)*z*(r.x/r.y)*6.,z*7.);float row=floor(g.y);g.x+=mod(row,2.)*.5+hash(vec2(row,3.))*.2;
vec2 id=vec2(floor(g.x),row),f=fract(g)-.5;
float edge=max(abs(f.x)*1.02,abs(f.y)*1.04),stone=1.-smoothstep(.36,.5,edge);
float k=hash(id),drip=sin(length((u-vec2(.3+.4*hash(vec2(floor(t*.7),1.)),ph+.5*(1.-ph)))*vec2(r.x/r.y,3.))*90.-t*9.)*exp(-fract(t*.7)*4.)*.004;
vec2 q=vec2(u.x+f.x*.010*(.4+d)+(k-.5)*.012+drip,1.-d*(1.-ph)/ph*1.15-f.y*.02*d+drip);
vec3 c=texture2D(s,clamp(q,0.,1.)).rgb;
float wet=.34+.4*k*stone;
vec3 base=deep*(.75+.5*k)*(.55+.45*stone);
c=mix(base,c,wet*(1.-.45*d)*(.45+.55*stone));
c+=stone*smoothstep(.12,-.4,f.y)*.05;
gl_FragColor=vec4(c,1.);}`;

function Street() {
  const ref = useRef<HTMLCanvasElement>(null);
  const night = settings.value.theme === 'night';
  useEffect(() => {
    const el = ref.current!, src = document.createElement('canvas'), c2 = src.getContext('2d')!;
    const gl = el.getContext('webgl', { antialias: false, alpha: false });
    let raf = 0, dead = false, seen = true;
    const PH = 0.72;
    const size = () => { const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); el.width = Math.round(r.width * d); el.height = Math.round(r.height * d);
      src.width = el.width; src.height = Math.round(el.height * PH); c2.setTransform(d, 0, 0, d, 0, 0); paintStreet(c2, r.width, r.height * PH, night); };
    if (!gl) { size(); const c = el.getContext('2d')!; c.fillStyle = '#0f2a30'; c.fillRect(0, 0, el.width, el.height); c.drawImage(src, 0, 0); return; }
    const sh = (type: number, code: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(p, n), ut = U('t');
    gl.uniform1f(U('ph'), PH); gl.uniform3fv(U('deep'), night ? [0.05, 0.1, 0.12] : [0.24, 0.33, 0.34]);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const still = reduced();
    const frame = (t: number) => { raf = 0; if (dead) return; gl.uniform1f(ut, still ? 3 : t / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!still && seen) raf = requestAnimationFrame(frame); };
    const load = () => { size(); gl.viewport(0, 0, el.width, el.height); gl.uniform2f(U('r'), el.width, el.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); if (!raf) frame(performance.now()); };
    const ro = new ResizeObserver(load); ro.observe(el);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(frame); }); io.observe(el);
    void document.fonts.load('900 40px "Big Shoulders Stencil Variable"').then(() => !dead && load());
    return () => { dead = true; ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); };
  }, [night]);
  return <canvas ref={ref} aria-hidden="true" />;
}

export default function Home() {
  const rounds = Object.values(SIM).flatMap((g) => Object.values(g)).reduce((s, r) => s + r.rounds, 0);
  return (
    <div class="home">
      <section class="hero">
        <Street key={settings.value.theme} />
        <h1 class="sr">Septyni kiemai</h1>
        <div class="doors">{YARDS.filter((p) => !p.soon).map((p) => <a key={p.n} href={url(p.id)} aria-label={`${p.n}. ${T(p.name)}`} />)}</div>
      </section>
      <section class="index">
        {YARDS.map((p) => <a key={p.n} href={p.soon ? undefined : url(p.id)} aria-disabled={p.soon} class={p.soon && 'soon'} data-c={p.n}><i>{p.n}</i><span><b>{T(p.name)}{p.soon && L(' – netrukus', ' – coming soon')}</b>{T(p.about)}</span></a>)}
        <a href="#/tikrinti" class="plain"><i>#</i><span><b>{L('Patikrink pats', 'Check it yourself')}</b>{L(`Kiekvienas raundas atkuriamas iš sėklų. RTP sutikrintas ${num(rounds / 1e6)} mln. simuliuotų raundų.`, `Every round can be rebuilt from its seeds. RTP checked over ${num(rounds / 1e6)}M simulated rounds.`)}</span></a>
      </section>
      <p class="soft home-note">{L('Žaidžiama tik nemokamais žaidimo kreditais. Jų negalima nusipirkti, išsiimti ar į ką nors iškeisti, o visi varžovai yra botai.', 'You play only with free play credits. They cannot be bought, withdrawn or exchanged, and all opponents are bots.')}</p>
    </div>
  );
}
