const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const hash = (x: number, y: number) => { const n = Math.sin(x*127.1+y*311.7)*43758.5453; return n-Math.floor(n); };
const glyphs = " .,:-+=x*#%@";
const CYCLE_SECONDS = 46;
const SEGMENTS = 136;
// Angles are measured from vertical. Each motion travels along a connected spine.
const arms = [
  {x:.10,h:.55,w:.102,delay:1.4,rise:11,fall:31,z:.79,
    angle:(u: number,t: number)=>-.23+.64*u*Math.sin(.94*t-4*u)**3},
  {x:.24,h:.70,w:.122,delay:3.0,rise:12,fall:32,z:.92,
    angle:(u: number,t: number)=>.24+ .68*Math.sin(6*u-.56*t)*(.3+.7*u)},
  {x:.36,h:.41,w:.089,delay:5.1,rise:10,fall:28,z:.58,
    angle:(u: number,t: number)=>-.43+.35*Math.sin(4*u)+.48*u**6*Math.sin(t*1.17)},
  {x:.49,h:.67,w:.116,delay:0,rise:13,fall:34,z:.88,
    angle:(u: number,t: number)=>.09-.25*Math.sin(Math.PI*u)
      + .43*Math.sin(t*.48)*smooth(0,1,u)},
  {x:.64,h:.44,w:.097,delay:6.5,rise:10,fall:29,z:.62,
    angle:(u: number,t: number)=>.43-.75*u*Math.max(0,Math.sin(.61*t-u))**4},
  {x:.76,h:.69,w:.118,delay:2.1,rise:12,fall:32.5,z:.88,
    angle:(u: number,t: number)=>-.38+.58*Math.sin(u*4.8+.6)*(1-.67*Math.sin(t*.42))},
  {x:.90,h:.58,w:.104,delay:4.2,rise:11,fall:30,z:.73,
    angle:(u: number,t: number)=>-.32+u**5*(2.5+.95*Math.sin(.43*t))}
].sort((a,b) => a.z-b.z);
type Arm = (typeof arms)[number];

export function mountAbyss(canvas: HTMLCanvasElement, { color, animated }: { color: string; animated: boolean }) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  let width = 0, height = 0, cols = 0, rows = 0, advance = 0, line = 0;
  let field: Float32Array, surface: Float32Array;
  let time = animated ? 4 : 19;
  const palette = Array.from({length:64}, (_,index) => index / 63);

  function size() {
    const box = canvas.parentElement?.getBoundingClientRect();
    if (!box || !box.width || !box.height) return;
    const dpi = Math.min(devicePixelRatio || 1, 2);
    width = Math.max(1,box.width); height = Math.max(1,box.height);
    canvas.width = Math.round(width*dpi); canvas.height = Math.round(height*dpi);
    ctx.setTransform(dpi,0,0,dpi,0,0);
    const font = clamp(width/151,6,12);
    ctx.font = font+"px Consolas, monospace";
    ctx.textBaseline = "top";
    advance = ctx.measureText("M").width;
    line = font*1.12;
    cols = Math.ceil(width/advance); rows = Math.ceil(height/line);
    field = new Float32Array(cols*rows);
    surface = new Float32Array(cols*rows);
    paint();
  }
  function armSpine(arm: Arm, t: number) {
    const exposed = smooth(arm.delay,arm.delay+arm.rise,t)
      * (1-smooth(arm.fall,arm.fall+9,t));
    const length = height*arm.h;
    const stride = length/SEGMENTS;
    const emergence = smooth(.02,.35,exposed);
    let x = arm.x*width;
    let y = height*1.055 + (1-exposed)*length*1.24;
    const spine = [];
    for (let step=0; step<=SEGMENTS; step++) {
      const u = step/SEGMENTS;
      const angle = arm.angle(u,t)*smooth(.08,.72,exposed);
      const taper = Math.pow(1-u,.82);
      const radius = Math.max(advance*.52,width*arm.w*.50*taper);
      spine.push({x:x/advance,y:y/line,radius:radius/advance,
        radiusY:radius/line,emergence});
      x += Math.sin(angle)*stride;
      y -= Math.cos(angle)*stride;
    }
    return spine;
  }
  function drawArm(arm: Arm, t: number) {
    if (t <= arm.delay || t >= arm.fall+9) return;
    const spine = armSpine(arm,t);
    surface.fill(0);
    for (let step=0; step<=SEGMENTS; step++) {
      const u = step/SEGMENTS;
      const {x,y,radius,radiusY,emergence} = spine[step];
      const squash = radiusY/radius;
      const beyond = Math.ceil(radius);
      for(let cy=Math.max(0,Math.floor(y-beyond*squash)); cy<Math.min(rows,Math.ceil(y+beyond*squash)); cy++){
        for(let cx=Math.max(0,Math.floor(x-beyond)); cx<Math.min(cols,Math.ceil(x+beyond)); cx++){
          const side = (cx+.5-x)/radius;
          const cross = (cy+.5-y)/(radius*squash);
          const radial = side*side+cross*cross;
          if(radial>=1) continue;
          const volume = Math.sqrt(1-radial);
          const index = cy*cols+cx;
          const sheen = Math.cos(u*12 + side*2.7 + t*.36 + arm.x*5);
          const rim = Math.exp(-Math.pow((side+.44)*3.2,2));
          const light = (.11 + volume*.49 + rim*.27 + sheen*.045)*arm.z*emergence;
          surface[index] = Math.max(surface[index],light);
        }
      }
    }
    for (let i=0; i<surface.length; i++) {
      if (surface[i] > 0) {
        field[i] = surface[i];
      }
    }
  }
  function paint() {
    if (!field) return;
    ctx.globalAlpha = 1;
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle = color;
    const t = time%CYCLE_SECONDS;
    field.fill(0);
    for(const arm of arms) drawArm(arm,t);
    for(let y=0;y<rows;y++){
      const v=y/rows;
      for(let x=0;x<cols;x++){
        const u=x/cols;
        const light=field[y*cols+x];
        const grain=hash(x,y);
        let symbol, intensity;
        if(light>0) {
          const texture = (grain-.5)*.16;
          intensity=clamp(light+texture)*.86;
          symbol=glyphs[Math.max(2,Math.round(clamp(light+texture)*11))];
        } else {
          const edge=.885+.029*Math.sin(u*17)+.019*Math.cos(u*36);
          const rim=Math.max(0,1-Math.abs(v-edge)*31);
          const hollow=v>edge && u>.17 && u<.83;
          const fog=(.5+.5*Math.sin(u*11+v*16+time*.19))*(.36+v*.45);
          if(hollow ? grain<.93 : grain<.73-fog*.12-rim*.23) continue;
          symbol=grain>.94 ? (rim>.6 ? ":" : "+") : grain>.87 ? "." : "·";
          intensity=(hollow ? .026 : .055+fog*.075+rim*.10)*( .84+.16*Math.sin(time*.7+grain*17));
        }
        ctx.globalAlpha = palette[Math.round(clamp(intensity)*63)];
        ctx.fillText(symbol,x*advance,y*line);
      }
    }
  }

  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  size();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer: number | undefined;
  function updatePlayback() {
    window.clearInterval(timer);
    time = motion.matches || !animated ? 19 : time;
    paint();
    if (!animated || motion.matches || document.hidden) return;
    let last = performance.now();
    timer = window.setInterval(() => {
      const now = performance.now();
      time += Math.min(.12, (now-last)/1000);
      last = now;
      paint();
    }, 50);
  }
  motion.addEventListener("change", updatePlayback);
  document.addEventListener("visibilitychange", updatePlayback);
  updatePlayback();
  return () => {
    observer.disconnect();
    window.clearInterval(timer);
    motion.removeEventListener("change", updatePlayback);
    document.removeEventListener("visibilitychange", updatePlayback);
  };
}
