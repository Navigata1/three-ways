/**
 * Draws wool, stitches and loose thread in one WebGL2 canvas that covers the window.
 * All positions are CSS pixels on the page; the loom subtracts the scroll.
 */
const HEAD = `#version 300 es
precision highp float;
uniform vec2 uView; uniform float uScroll; uniform vec3 uLight;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 srgb(vec3 c){return 1.055*pow(max(c,0.),vec3(.4167))-.055;}
/* One thread, lit. dir: its direction on the cloth. s: -1..1 from end to end. v: -1..1 across. u: pixels along. arch: how far it bows up off the cloth. */
vec3 thread(vec3 c,vec2 dir,float s,float v,float u,float r,float arch,float sheen){
  vec2 side=vec2(-dir.y,dir.x); float h=sqrt(max(0.,1.-v*v));
  float ply=abs(fract(u/(r*4.2)+v*.45)-.5)*2., groove=smoothstep(0.,.4,ply);
  vec3 L=normalize(uLight),H=normalize(L+vec3(0.,0.,1.)),T=normalize(vec3(dir+side*.25,-s*arch));
  vec3 n=normalize(vec3(side*v*1.1+dir*((ply-.5)*.5+s*arch*.5),h*.85+.2));
  float k=dot(T,H),spec=pow(max(0.,1.-k*k),22.),fibre=.86+.28*hash(floor(vec2(v*4.+u*.3,u*.8)));
  vec3 col=c*(.26+.98*max(dot(n,L),0.))*mix(.66,1.,groove)*fibre;
  return (col+(c*.8+.12)*spec*sheen*h*mix(.55,1.,groove))*mix(.6,1.,h);
}`

const CLOTH = { vs: `${HEAD}
in vec2 corner; out vec2 vP; void main(){vP=(corner*.5+.5)*uView;vP.y=uView.y-vP.y;gl_Position=vec4(corner,0.,1.);}`, fs: `${HEAD}
uniform vec4 uBand[8]; uniform vec3 uYarn[8]; uniform int uBands; uniform vec3 uBase; uniform vec4 uTug; uniform float uRib; in vec2 vP; out vec4 o;
/* Knitted wool: columns of V-shaped stitches. Returns the height of the yarn. */
float knit(vec2 q){float x=fract(q.x)-.5,y=fract(q.y-abs(x)*1.7)-.5,e=(abs(x)-.25)*4.;return sqrt(max(0.,1.-y*y*3.4-e*e*.85));}
void main(){
  vec2 p=vP+vec2(0.,uScroll); vec2 away=p-uTug.xy; float near=exp(-dot(away,away)/uTug.z); p-=away*near*uTug.w;
  vec2 warp=vec2(noise(p*.007),noise(p.yx*.006+9.))-.5; vec2 cell=vec2(7.6,6.2),q=(p+warp*vec2(12.,16.))/cell;
  float h=knit(q),row=(floor(q.y-abs(fract(q.x)-.5)*1.7)+.5)*cell.y;
  vec3 c=uBase; for(int i=0;i<uBands;i++) if(row>uBand[i].x&&row<=uBand[i].y) c=uYarn[i];
  vec3 n=normalize(vec3(h-knit(q+vec2(.12,0.)),h-knit(q+vec2(0.,.14)),.62));
  float fold=noise(p*vec2(.0021,.0013)+3.)*.6+noise(p*vec2(.006,.0035))*.4, lit=max(dot(n,normalize(uLight)),0.);
  float fuzz=noise(p*1.7)*.16+noise(p*.55)*.12+.86;
  vec3 col=c*(.24+1.12*lit)*mix(.36,1.,smoothstep(0.,.72,h))*fuzz*(.8+.42*fold);
  if(p.y>uRib){float s=sin(p.x*.36);col*=.8+.34*s;col*=smoothstep(0.,14.,p.y-uRib)*.35+.65;}
  float g=vP.x/uView.x-.5; col*=1.-g*g*.3;
  o=vec4(srgb(col),1.);
}` }

/** A woven cotton label. `uPink` cuts its short ends with pinking shears. */
const LABEL = { vs: `${HEAD}
in vec2 corner; uniform vec4 uBox; uniform float uShadow; out vec2 vQ;
void main(){vQ=(corner*.5+.5)*(uBox.zw+28.)-14.;vec2 p=uBox.xy+vQ+uShadow*vec2(3.,5.);p.y-=uScroll;gl_Position=vec4(p/uView*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`, fs: `${HEAD}
uniform vec4 uBox; uniform vec3 uInk; uniform float uPink,uShadow; in vec2 vQ; out vec4 o;
void main(){
  vec2 q=vQ,s=uBox.zw; float ex=min(q.x,s.x-q.x),ey=min(q.y,s.y-q.y),d=min(ex-uPink*abs(fract(q.y/8.)-.5)*9.,ey);
  if(uShadow>0.){float a=.5*smoothstep(-7.,7.,d);o=vec4(vec3(.03,0.,.02)*a,a);return;}
  float a=smoothstep(-.3,.7,d); if(a<=0.)discard;
  vec2 g=q/2.4; float over=mod(floor(g.x)+floor(g.y),2.),r=fract(over>.5?g.x:g.y)*2.-1.,h=sqrt(max(0.,1.-r*r*.9));
  float puff=smoothstep(0.,9.,ey)*smoothstep(0.,7.,ex),hem=smoothstep(1.2,.2,abs(ey-4.5));
  vec3 col=uInk*(.74+.24*h)*(.93+.14*noise(q*.9))*(.9+.13*noise(q*vec2(.02,.05)+uBox.xy))*mix(.82,1.,puff)*(1.-hem*.13);
  o=vec4(srgb(col)*a,a);
}` }

const STITCH = { vs: `${HEAD}
in vec2 corner; in vec4 ab; in vec4 how; in vec4 ink;
uniform vec2 uOrigin; uniform float uScale,uShadow,uPx; uniform float uLaid[16];
out vec2 vAt; out vec4 vC; flat out vec2 vDir; flat out vec3 vL; 
void main(){
  float laid=uLaid[int(how.z)]; vC=ink;
  if(how.y>=laid){gl_Position=vec4(2.);return;}
  vec2 a=uOrigin+ab.xy*uScale,b=uOrigin+ab.zw*uScale,d=b-a; float len=max(length(d),.01),r=how.x*uScale*.5; d/=len; vec2 n=vec2(-d.y,d.x);
  float grow=uShadow>0.?r*1.6+1.5:uPx; vAt=vec2(mix(-r-grow,len+r+grow,corner.x*.5+.5),corner.y*(r+grow));
  vec2 p=a+d*vAt.x+n*vAt.y+uShadow*vec2(.9,1.5)*(1.+r*.5); p.y-=uScroll; vDir=d; vL=vec3(len,r,how.w);
  gl_Position=vec4(p/uView*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`, fs: `${HEAD}
uniform float uShadow; in vec2 vAt; in vec4 vC; flat in vec2 vDir; flat in vec3 vL; out vec4 o;
void main(){
  float len=vL.x,r=vL.y,beyond=max(0.,max(-vAt.x,vAt.x-len)),d=length(vec2(beyond,vAt.y));
  if(uShadow>0.){float a=.42*(1.-smoothstep(r*.3,r*2.6+1.5,d))*step(vC.a,.5);o=vec4(vec3(.03,.0,.02)*a,a);return;}
  float w=fwidth(d),a=1.-smoothstep(r-w*.6,r+w*.6,d); if(a<=0.)discard;
  if(vC.a>.5){a*=.78*smoothstep(.12,.6,noise(gl_FragCoord.xy*.5+vL.z*40.));o=vec4(srgb(vC.rgb)*a,a);return;}
  float s=clamp(vAt.x/len*2.-1.,-1.,1.); vec3 col=thread(vC.rgb*(.93+.14*vL.z),vDir,s,vAt.y/r,vAt.x+vL.z*30.,r,.75,.9);
  col*=mix(.5,1.,smoothstep(0.,r*2.2,min(vAt.x,len-vAt.x)+r*.6));
  o=vec4(srgb(col)*a,a);
}` }

const ROPE = { vs: `${HEAD}
in vec4 at; in vec4 way; in vec4 ink; uniform float uShadow; out vec4 vAt; out vec3 vC; out vec2 vDir;
void main(){vAt=way;vC=ink.rgb;vDir=vec2(at.w,-at.z);vec2 p=at.xy+uShadow*vec2(3.,5.)*ink.a;p.y-=uScroll;gl_Position=vec4(p/uView*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`, fs: `${HEAD}
uniform float uShadow; in vec4 vAt; in vec3 vC; in vec2 vDir; out vec4 o;
void main(){
  float v=vAt.y,r=vAt.z; if(uShadow>0.){float a=.34*smoothstep(1.,.2,abs(v));o=vec4(vec3(.03,0.,.02)*a,a);return;}
  float k=r+1.,x=abs(v)*k,a=1.-smoothstep(r-.5,r+.5,x);
  if(vAt.w>.5){vec3 n=normalize(vec3(normalize(vec2(-vDir.y,vDir.x))*v*1.3,sqrt(max(0.,1.-v*v))+.1));float g=dot(n,normalize(uLight+vec3(0.,0.,1.)));o=vec4(srgb(mix(vec3(.16,.17,.2),vec3(1.),pow(max(g,0.),14.))+vC*.3)*a,a);return;}
  o=vec4(srgb(thread(vC,normalize(vDir),0.,clamp(v*k/r,-1.,1.),vAt.x,r,0.,.8))*a,a);
}` }

export const STRIDE = 12
export function createLoom(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })
  if (!gl) return null
  const program = ({ vs, fs }) => {
    const p = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s))
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p))
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = gl.getActiveUniform(p, i); u[name.replace("[0]", "")] = gl.getUniformLocation(p, name) }
    return { p, u, a: (n) => gl.getAttribLocation(p, n) }
  }
  const cloth = program(CLOTH), label = program(LABEL), stitch = program(STITCH), rope = program(ROPE)
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const strips = gl.createBuffer()
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const attr = (loc, size, stride, offset, each = 0) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset); gl.vertexAttribDivisor(loc, each) }
  let w = 0, h = 0, px = 1
  const common = (q, f) => { gl.useProgram(q.p); gl.uniform2f(q.u.uView, w, h); gl.uniform1f(q.u.uScroll, f.scroll); gl.uniform3fv(q.u.uLight, f.light) }
  return {
    gl,
    resize(width, height, ratio) { w = width; h = height; px = 1 / ratio; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); gl.viewport(0, 0, canvas.width, canvas.height) },
    /** A piece of embroidery. `art` is `{ data, layers }` from art.js; `laid` holds how much of each thread is sewn, 0 to 1. */
    piece() { const buffer = gl.createBuffer(); return { buffer, layers: [], origin: [0, 0], scale: 1, laid: new Float32Array(16).fill(2), hidden: false, load(art) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, art.data, gl.DYNAMIC_DRAW); this.layers = art.layers } } },
    cloth(f) {
      common(cloth, f); gl.uniform3fv(cloth.u.uBase, f.base); gl.uniform1i(cloth.u.uBands, f.bands.length); gl.uniform4fv(cloth.u.uTug, f.tug); gl.uniform1f(cloth.u.uRib, f.rib)
      const at = new Float32Array(32), c = new Float32Array(24); f.bands.forEach((b, i) => { at[i * 4] = b.from; at[i * 4 + 1] = b.to; c.set(b.color, i * 3) }); gl.uniform4fv(cloth.u.uBand, at); gl.uniform3fv(cloth.u.uYarn, c)
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(cloth.a("corner"), 2, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    /** Woven labels: `{ x, y, w, h, color, pinked }`. */
    labels(list, f) {
      common(label, f); gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(label.a("corner"), 2, 0, 0)
      for (const s of [1, 0]) for (const l of list) { gl.uniform1f(label.u.uShadow, s); gl.uniform4f(label.u.uBox, l.x, l.y, l.w, l.h); gl.uniform3fv(label.u.uInk, l.color); gl.uniform1f(label.u.uPink, l.pinked ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    },
    stitches(piece, f) {
      if (piece.hidden) return
      common(stitch, f); gl.uniform2fv(stitch.u.uOrigin, piece.origin); gl.uniform1f(stitch.u.uScale, piece.scale); gl.uniform1fv(stitch.u.uLaid, piece.laid); gl.uniform1f(stitch.u.uPx, px)
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(stitch.a("corner"), 2, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, piece.buffer)
      for (const [from, count] of piece.layers) {
        const o = from * STRIDE * 4; attr(stitch.a("ab"), 4, STRIDE * 4, o, 1); attr(stitch.a("how"), 4, STRIDE * 4, o + 16, 1); attr(stitch.a("ink"), 4, STRIDE * 4, o + 32, 1)
        for (const s of [1, 0]) { gl.uniform1f(stitch.u.uShadow, s); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count) }
      }
      for (const n of ["ab", "how", "ink"]) gl.vertexAttribDivisor(stitch.a(n), 0)
    },
    /** Loose thread. Each is `{ points: [x, y, ...], radius, color, lift, metal }`. */
    ropes(list, f) {
      const v = [], runs = []
      for (const { points: p, radius: r, color: c, lift = 1, metal = 0, taper } of list) {
        const n = p.length / 2, start = v.length / 12; let along = 0; if (n < 2) continue
        for (let i = 0; i < n; i++) {
          const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let tx = p[b * 2] - p[a * 2], ty = p[b * 2 + 1] - p[a * 2 + 1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l
          if (i) along += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1])
          const k = taper ? taper(i / (n - 1)) : 1, half = r * k + 1
          for (const s of [-1, 1]) v.push(p[i * 2] - ty * s * half, p[i * 2 + 1] + tx * s * half, -ty, tx, along, s, r * k, metal, c[0], c[1], c[2], lift)
        }
        runs.push([start, n * 2])
      }
      if (!runs.length) return
      common(rope, f); gl.bindBuffer(gl.ARRAY_BUFFER, strips); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW)
      attr(rope.a("at"), 4, 48, 0); attr(rope.a("way"), 4, 48, 16); attr(rope.a("ink"), 4, 48, 32)
      for (const s of [1, 0]) { gl.uniform1f(rope.u.uShadow, s); for (const [a, n] of runs) gl.drawArrays(gl.TRIANGLE_STRIP, a, n) }
    },
  }
}
