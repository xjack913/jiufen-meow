import srcs from './textures.json'
import * as T from 'three'
const $ = (s) => document.querySelector(s),
  pi = Math.PI,
  { cos, sin, sqrt, abs, min, max, floor, pow } = Math,
  clamp = (x, l = 0, h = 1) => max(l, min(h, x)),
  mix = (a, b, t) => a + (b - a) * t,
  V = (...a) => new T.Vector3(...a)
let seed = 764130
function r(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return mix(a, b, seed / 4294967296)
}
const pick = (a) => a[floor(r(0, a.length))],
  rgb = (c) => new T.Color(c),
  ice = 0xb5dcff,
  gold = 0xffb969,
  paper = 0xffe1ad,
  white = 0xffffff,
  iron = 0x353737,
  umber = 0x502b20,
  black = 0x1c1a19,
  bronze = 0x916442
const handset = matchMedia('(pointer: coarse)').matches || innerWidth <= 860
const cv = $('canvas'),
  ren = new T.WebGLRenderer({
    canvas: cv,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  }),
  cam = new T.PerspectiveCamera(61, 1, 0.043, 1800),
  scene = new T.Scene(),
  loader = new T.TextureLoader(),
  textures = {},
  time = { value: 1 },
  rain = { value: 1 },
  skyPower = { value: 1 }
async function load() {
  await Promise.all(
    Object.keys(srcs).map(async (k) => {
      let t = (textures[k] = await loader.loadAsync(srcs[k]))
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = 4
    }),
  )
}
const M = () => new T.Matrix4(),
  cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  sphere = new T.SphereGeometry(0.5, handset ? 12 : 18, handset ? 9 : 14),
  pinHead = new T.OctahedronGeometry(0.5),
  leafGeo = makeLeaf(),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  pipeGeo = new T.CylinderGeometry(0.5, 0.5, 1, handset ? 4 : 6, 1, handset),
  cone = new T.CylinderGeometry(0.5, 0.35, 1, 12)
let world = M(),
  buckets = new Map(),
  lights = [],
  signs = new Map(),
  nTex = 20
function group(x, y, z, ang, fn, rx = 0, rz = 0) {
  let orig = world
  world = world.clone().multiply(
    M()
      .makeRotationFromEuler(new T.Euler(rx, ang, rz, 'YXZ'))
      .setPosition(x, y, z),
  )
  fn()
  world = orig
}
const tm = M(),
  nm = new T.Matrix3(),
  ve = V(),
  no = V(),
  qu = new T.Quaternion(),
  eu = new T.Euler(),
  uY = V(0, 1, 0),
  cc = new T.Color()
const sun = { value: 0 },
  vol = new Uint8Array(256 * 192 * 384),
  voxel = new T.Data3DTexture(vol, 256, 192, 384),
  inv = M()
voxel.format = T.RedFormat
voxel.type = T.UnsignedByteType
voxel.magFilter = voxel.minFilter = T.LinearFilter
voxel.unpackAlignment = 1
voxel.needsUpdate = true
// Coarse static occluders in a 20 cm world-space volume.
function stamp(mat, w, h, d) {
  let e = mat.elements,
    x = e[12],
    y = e[13],
    z = e[14]
  if (x < -24 || x > 37 || y < -6 || y > 39 || z < -9 || z > 78) return
  let l = inv.copy(mat).invert().elements
  let X = 0.51 + 0.045 / w,
    Y = 0.51 + 0.045 / h,
    Z = 0.51 + 0.045 / d
  let [a, b, c] = [0, 1, 2].map((i) => (abs(e[i]) + abs(e[i + 4]) + abs(e[i + 8])) * 0.5 + 0.09)
  let mx = min(256, (x + 18 + a) * 5),
    my = min(192, (y + 3 + b) * 5),
    mz = min(384, (z + 4 + c) * 5)
  for (let k = max(0, floor((z + 4 - c) * 5)); k < mz; k++) {
    let K = k / 5 - 3.9
    for (let j = max(0, floor((y + 3 - b) * 5)); j < my; j++) {
      let J = j / 5 - 2.9
      for (let i = max(0, floor((x + 18 - a) * 5)); i < mx; i++) {
        let I = i / 5 - 17.9
        if (
          abs(l[0] * I + l[4] * J + l[8] * K + l[12]) < X &&
          abs(l[1] * I + l[5] * J + l[9] * K + l[13]) < Y &&
          abs(l[2] * I + l[6] * J + l[10] * K + l[14]) < Z
        )
          vol[(k * 192 + j) * 256 + i] = 255
      }
    }
  }
}
function emit(g, x, y, z, w, h, d, c, k = 0, shine = 0, glow = 0, rot = null, uv = 1, shade = 0) {
  if (g === sphere && w < 0.095) g = pinHead
  if (g === pipeGeo && w < 0.007) return
  let a = buckets.get(k)
  if (!a) {
    a = { pos: [], norm: [], uv: [], col: [], idx: [], par: [] }
    buckets.set(k, a)
  }
  let A = g.attributes,
    P = A.position,
    N = A.normal,
    U = A.uv,
    b = a.pos.length / 3,
    I = g.index
  tm.compose(ve.set(x, y, z), rot || qu.identity(), no.set(w, h, d)).premultiply(world)
  nm.getNormalMatrix(tm)
  if (g === cube && w * h * d > 0.021 && glow < 0.08) stamp(tm, w, h, d)
  cc.set(c)
  let nx = tm.elements[12],
    ny = tm.elements[13],
    nz = tm.elements[14],
    ofs = k > 0 && k < 12 ? (nx * 13.316 + ny * 0.713 + nz * 0.23) % 7 : 0
  for (let i = 0; i < P.count; i++) {
    ve.fromBufferAttribute(P, i).applyMatrix4(tm)
    no.fromBufferAttribute(N, i).applyMatrix3(nm).normalize()
    a.pos.push(ve.x, ve.y, ve.z)
    a.norm.push(no.x, no.y, no.z)
    let u = U.getX(i),
      v = U.getY(i)
    if (k > 0 && k < 12) {
      let axis = g === cube ? floor(i / 8) : 2
      u = (u * (axis === 0 ? d : w)) / uv + ofs
      v = (v * (axis === 1 ? d : h)) / uv + ofs * 0.17
    }
    a.uv.push(u, v)
    let ao = shade ? 1 - shade * clamp(0.5 - P.getY(i)) : 1
    a.col.push(cc.r * ao, cc.g * ao, cc.b * ao)
    a.par.push(shine, glow)
  }
  if (I) for (let i = 0; i < I.count; i++) a.idx.push(b + I.array[i])
  else for (let i = 0; i < P.count; i++) a.idx.push(b + i)
  if (a.pos.length > 137000) flush(k)
}
function flush(k) {
  const a = buckets.get(k)
  if (!a) return
  let geo = new T.BufferGeometry()
  for (let [nm, key, size] of [
    ['position', 'pos', 3],
    ['normal', 'norm', 3],
    ['uv', 'uv', 2],
    ['colorV', 'col', 3],
    ['params', 'par', 2],
  ])
    geo.setAttribute(nm, new T.Float32BufferAttribute(a[key], size))
  geo.setIndex(a.idx)
  let obj = new T.Mesh(geo, getMat(k))
  obj.matrixAutoUpdate = false
  scene.add(obj)
  buckets.delete(k)
}
const box = (x, y, z, w, h, d, c, k = 0, shine = 0, glow = 0, uv = 2, sh = 0) =>
  emit(cube, x, y, z, w, h, d, c, k, shine, glow, null, uv, sh)
const pole = (x, y, z, d, h, c, k = 0, s = 0.18, e = 0) => emit(cyl, x, y, z, d, h, d, c, k, s, e)
const ball = (x, y, z, w, h, d, c, k = 0, s = 0.1, e = 0) => emit(sphere, x, y, z, w, h, d, c, k, s, e)
const turn = (x, y, z) => qu.setFromEuler(eu.set(x, y, z, 'YXZ'))
function rod(a, b, d, c = iron, s = 0.25, e = 0, square = false) {
  let dir = V(...b).sub(V(...a)),
    len = dir.length()
  if (len < 0.00001) return
  emit(
    square ? cube : pipeGeo,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
    d,
    len,
    d,
    c,
    0,
    s,
    e,
    qu.setFromUnitVectors(uY, dir.normalize()),
  )
}
function cable(a, b, sag, d = 0.018, c = black, n = 12) {
  let prev = a
  for (let j = 1; j <= n; j++) {
    let t = j / n,
      pt = a.map((v, i) => mix(v, b[i], t) - (i === 1 ? 4 * t * (1 - t) * sag : 0))
    rod(prev, pt, d, c)
    prev = pt
  }
}
function light(x, y, z, c, str, rad = 7) {
  let p = V(x, y, z).applyMatrix4(world),
    co = rgb(c).multiplyScalar(str)
  lights.push([p.x, p.y, p.z, rad, co.r, co.g, co.b, str])
}
const lut = { value: null },
  lightData = { value: null }
function lighting() {
  let f = new Float32Array(8 * (lights.length + 1))
  lights.forEach((l, i) => f.set(l, (i + 1) * 8))
  let tex = new T.DataTexture(f, 2, lights.length + 1, T.RGBAFormat, T.FloatType)
  tex.needsUpdate = true
  lightData.value = tex
  const sz = 128,
    arr = new Float32Array(sz * sz * 12)
  for (let iz = 0; iz < sz; iz++)
    for (let ix = 0; ix < sz; ix++) {
      let x = ix - 54 + 0.5,
        z = iz - 25 + 0.5,
        idx = (iz * sz + ix) * 12,
        rank = []
      for (let j = 0; j < lights.length; j++) {
        let l = lights[j],
          d = (l[0] - x) ** 2 + (l[2] - z) ** 2
        if (d < (l[3] + 1) ** 2) rank.push([j + 1, l[7] / (2 + d)])
      }
      rank.sort((a, b) => b[1] - a[1])
      for (let j = 0; j < min(rank.length, 12); j++) arr[idx + j] = rank[j][0]
    }
  tex = new T.DataTexture(arr, sz * 3, sz, T.RGBAFormat, T.FloatType)
  tex.needsUpdate = true
  lut.value = tex
}

function makeLeaf() {
  const g = new T.BufferGeometry()
  let p = [
    0, -0.31, -0.5, -0.39, 0.25, -0.18, 0, -0.13, -0.19, 0.39, 0.27, -0.18, -0.49, 0.39, 0.13, 0, 0, 0.17,
    0.49, 0.38, 0.13, 0, -0.48, 0.5,
  ]
  let ix = [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 6, 4, 7, 5, 5, 7, 6]
  let uv = []
  for (let i = 0; i < p.length; i += 3) uv.push(p[i] + 0.5, p[i + 2] + 0.5)
  g.setAttribute('position', new T.Float32BufferAttribute(p.concat(p), 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv.concat(uv), 2))
  g.setIndex(ix.concat(ix.map((x) => x + 8).reverse()))
  g.computeVertexNormals()
  return g
}

const mats = new Map()
const vtx = `attribute vec3 colorV;attribute vec2 params;varying vec3 P,N,C;varying vec2 U,B;
void main(){C=colorV;P=position;N=normal;U=uv;B=params;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`
const frag = `
varying vec3 P,N,C;varying vec2 U,B;
uniform sampler2D albedo,bump,ll,lights;uniform float t,rain,blue,sun;
uniform highp sampler3D blocks;
float voxel(vec3 p){return texture(blocks,(p+vec3(18.,3.,4.))/vec3(51.2,38.4,76.8)).r;}
float visibility(vec3 pos,vec3 toward,float dist){
 vec3 d=toward*(dist-.29)/8.;
 float v=0.;
 for(int k=1;k<8;k++)v+=voxel(pos+d*float(k));
 return .084+.916*exp(-1.86*v);
}
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);p=floor(p);return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+vec2(1,1)),f.x),f.y);}
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P),diff=C;float wet=B.x*rain,em=B.y,viewZ=length(cameraPosition-P);
 float puddle=0.;
 float speck=hash(floor(P.xz*153.+P.y*137.));
 vec2 wall=vec2(P.x-P.z,P.y+.52*P.z+.51*P.x);
 float oxide=noise(wall*vec2(24.,.74))*.3+noise(wall*vec2(4.,.997))*.41+noise(wall*58.)*.29;
 vec3 offset=P+normalize(n)*.194;
 float cover=.28*voxel(offset+vec3(0,.36,0))+.22*voxel(offset+vec3(.04,1.04,0))+.19*voxel(offset+vec3(.1,2.12,0))+.18*voxel(offset+vec3(.2,4.22,.1))+.13*voxel(offset+vec3(0.,6.14,0.));
 float opening=pow(1.-.96*cover,2.);
 opening=mix(opening,.46,.314); float nearAO=1.-.5*voxel(offset);
 wet*=.38+.62*opening;

 #ifdef STONE
 vec3 col=texture2D(albedo,U).rgb;
 diff*=pow(col,vec3(1.97))*1.67;
 float grunge=smoothstep(.35,.79,oxide);
 diff*=mix(vec3(1.073,1.06,1.04),vec3(.81,.794,.773),grunge)*(speck*.145+.93);
 vec3 perturb=texture2D(bump,U).xyz*2.-1.;
 vec3 a=dFdx(P),b=dFdy(P);vec2 u=dFdx(U),w=dFdy(U);
 vec3 q=cross(b,n),r=cross(n,a),S=q*u.x+r*w.x,D=q*u.y+r*w.y;
 float norm=inversesqrt(max(max(dot(S,S),dot(D,D)),.00000000000000000001));
 #ifdef PAVING
 float pool=noise(P.xz*2.)*.65+.35*noise(P.xz*7.);
 puddle=smoothstep(.45,.68,pool)*max(n.y,0.)*rain;
 wet*=.65+pool*.74;diff*=1.-.33*rain*pool;
 diff=mix(diff,vec3(dot(diff,vec3(.22,.66,.12))),.55)*vec3(.86,.941,1.04);diff*=.82+.26*noise(P.xz*14.)+.09*noise(P.xy*13.);
 diff*=mix(vec3(.68,.74,.59),vec3(1.),smoothstep(.01,.159,noise(P.xy*2.45)*noise(P.zx*1.49)+.62*max(n.y,0.)));
 if(n.y>.8 && viewZ<15.){
 vec2 cell=P.xz*3.;vec2 id=floor(cell);vec2 o=fract(cell)-.5;float ph=fract(t*1.6+hash(id)*71.);o+=.35*(vec2(hash(id*7.),hash(id*2.))-.5);
 float dist=length(o);float ring=(dist-ph*.46)*67.;
 perturb.xy+=normalize(o)*sin(ring)*exp(-abs(ring)*.24)*.149*(1.-ph)*rain;
 }
 #endif
 n=normalize(n+(S*perturb.x+D*perturb.y)*norm*(.78-.52*puddle));
 #endif
 #ifdef INK
 vec4 tx=texture2D(albedo,U);if(tx.a<.38)discard;diff*=pow(tx.rgb,vec3(2.2));
 #endif
 #ifdef LAMP
 float lattice=.93-.73*pow(abs(cos(U.y*95.)),8.)-.22*pow(abs(sin(U.x*37.7)),18.);
 lattice*=.63+.26*noise(U*130.)+.19*noise(U*19.);
 lattice=mix(lattice,.56,smoothstep(5.,17.,viewZ));
 float belly=pow(max(0.,sin(U.y*3.14159)),1.5);
 diff*=lattice*mix(vec3(.3,.08,.01),vec3(1.,1.,.65),belly);
 em*=.14+1.59*belly*pow(max(0.,dot(v,n)),1.53);
 diff+=vec3(.0,.151,.019)*pow(max(0.,dot(v,n)),9.)*lattice;
 #endif
 #ifdef LAMP
 diff*=vec3(.97,.49,.41);
 em*=mix(.98,.009,sun);
 #endif
 #ifdef VINYL
 float wave=noise(vec2(P.z*51.+P.x*42.,P.y*3.));
 float b1=pow(1.-abs(dot(n,v)),2.);
 diff=vec3(.12,.16,.206)*(.47+wave+2.*b1);
 em=.41;
 #endif
 vec3 refl=reflect(-v,n);
 float sky=clamp(n.y*.5+.5,0.,1.);
 vec3 amb=mix(vec3(.014,.019,.033),vec3(.189,.306,.492),pow(sky,2.1))*blue;
 amb+=max(0.,dot(n,normalize(vec3(.1,.55,-1.))))*vec3(.064,.092,.134)*blue;
 amb*=.34+.63*opening;
 amb=mix(amb,vec3(1.32,1.36,1.45)*(.35+sky*.78)*(.13+opening*.92),sun);
 amb*=nearAO;
 vec3 spec=vec3(.0);float facing=clamp(dot(n,v),0.,1.);
 float fres=.042+.76*pow(1.-facing,4.);
 float shine=clamp(wet*(1.-sun*.87),0.,1.);
 spec+=pow(max(0.,refl.y*.6+.4),3.)*vec3(.19,.31,.52)*fres*shine*blue;
 float sharp=mix(10.,106.,shine)+puddle*155.;
 ivec2 tile=ivec2(floor(P.xz+vec2(54,25)));
 if(tile.x>=0 && tile.x<128 && tile.y>=0 && tile.y<128 && em<1.){
 for(int h=0;h<3;h++){
 ivec4 id=ivec4(texelFetch(ll,ivec2(tile.x*3+h,tile.y),0));
 for(int j=0;j<4;j++){
 int i=id[j];if(i==0)break;
 vec4 lp=texelFetch(lights,ivec2(0,i),0);
 vec3 L=lp.xyz-P;float d2=dot(L,L);
 float s=max(0.,1.-d2/(lp.w*lp.w));
 vec3 radiance=texelFetch(lights,ivec2(1,i),0).xyz*s*s/(.52+d2);
 L=normalize(L);float nl=max(dot(n,L),0.);
 if(nl>.0&&d2>.43&&viewZ<33.)radiance*=visibility(P+normalize(N)*.134,L,sqrt(d2));
 radiance*=mix(1.13,.122,sun);
 amb+=radiance*(nl*.93+.07);
 float lobe=pow(max(dot(refl,L),.0),sharp);
 #ifdef PAVING
 vec2 ns=normalize(v.xz+.0001),dl=normalize(L.xz+.0001);
 float spread=pow(max(.0,-dot(ns,dl)),95.+puddle*200.);
 float scatter=pow(.5+.5*dot(refl,L),8.);
 float grain=texture2D(bump,U*2.3).r;
 spec+=radiance*spread*scatter*max(n.y,0.)*wet*(.92+1.76*puddle)*smoothstep(.27,.64,grain)*.95;
 lobe*=1.16;
 #endif
 spec+=radiance*lobe*(.03+shine*.54)*(fres+.045)*(sharp*.35)*smoothstep(-.1,.2,nl);
 }}
 }
 float powered=em*mix(1.,.205,sun);

#ifdef ROCK
float stone=hash(floor(wall*450.));diff*=.81+.27*stone+.138*noise(wall*24.);
#endif
 vec3 outc=diff*(amb+powered)+spec;
 #ifdef LAMP
 outc=diff*(.122+em+sun*(.11+.631*opening+.28*max(n.y,0.)))+spec*.34;
 #endif
 #ifdef VINYL
 outc+=vec3(.21,.18,.156)*pow(noise(vec2(P.x*77.+P.z*7.,P.y*3.)),4.);
 #endif
 float fog=1.-exp(-viewZ*(.0016+rain*.00053)-max(0.,viewZ-22.)*.011);
 vec3 mist=mix(vec3(.046,.062,.094)*blue,vec3(.57,.61,.68),sun);
 gl_FragColor=vec4(mix(outc,mist,fog),clamp((.46+.54*puddle)*shine*max(N.y,0.),0.,1.));
}`
function getMat(k) {
  if (mats.has(k)) return mats.get(k)
  let def = {}
  if (k > 0 && k < 12) def.STONE = 1
  if ([1, 10].includes(k)) def.PAVING = 1
  if (k === 15) def.ROCK = 1
  if (k === 14) def.VINYL = 1
  if (k === 13) def.LAMP = 1
  if (k >= 20) def.INK = 1
  let m = new T.ShaderMaterial({
    defines: def,
    vertexShader: vtx,
    fragmentShader: frag,
    uniforms: {
      sun,
      blocks: { value: voxel },
      albedo: { value: textures[k] },
      bump: { value: textures[k + 'n'] },
      ll: lut,
      lights: lightData,
      t: time,
      rain,
      blue: skyPower,
    },
  })
  if (k === 14) {
    m.transparent = true
    m.depthWrite = false
    m.blending = T.CustomBlending
    m.blendSrc = T.OneFactor
    m.blendDst = T.OneMinusSrcAlphaFactor
    m.side = T.DoubleSide
    m.fragmentShader = m.fragmentShader.replace(
      'gl_FragColor=vec4(mix(outc,mist,fog),clamp((.46+.54*puddle)*shine*max(N.y,0.),0.,1.));',
      'gl_FragColor=vec4(outc*.38,.21+.23*wave);',
    )
  }
  mats.set(k, m)
  return m
}
const fullv = `varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
const target = (w, h, extra = {}) =>
  new T.WebGLRenderTarget(w, h, {
    type:
      ren.extensions.has('EXT_color_buffer_float') || ren.extensions.has('EXT_color_buffer_half_float')
        ? T.HalfFloatType
        : T.UnsignedByteType,
    depthBuffer: false,
    ...extra,
  })
const rt = target(1, 1, { depthBuffer: true, depthTexture: new T.DepthTexture(1, 1) }),
  flat = target(1, 1),
  quads = new T.Scene(),
  ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  mesh = new T.Mesh(new T.PlaneGeometry(2, 2))
quads.add(mesh)
let common = {
  sun,
  dep: { value: rt.depthTexture },
  col: { value: rt.texture },
  sz: { value: new T.Vector2() },
  time,
  rain,
}
function post(f, u = {}) {
  return new T.ShaderMaterial({
    vertexShader: fullv,
    fragmentShader:
      'varying vec2 uv0;uniform vec2 sz;uniform sampler2D col,dep;uniform float time,rain,sun;\n' + f,
    uniforms: { ...common, ...u },
    depthTest: false,
    depthWrite: false,
  })
}
const shadeScreen = post(
  `
uniform mat4 projV;uniform vec3 up;
float Z(vec2 p){return .043/(1.-texture2D(dep,p).r*.99997611);}
void main(){
 vec2 v=uv0;vec4 c=texture2D(col,v);float z=Z(v);
 float occ=0.;
 if(z<48.){
 float theta=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;
 vec2 d=vec2(cos(theta),sin(theta));
 for(int i=1;i<=9;i++){
 float reach=float(i)*min(.027/z,.006);
 vec2 dx=d*vec2(sz.y/sz.x,1.)*reach;
 float a=z-Z(v+dx),b=z-Z(v-dx);
 float k=min(.55,z*reach*3.);
 occ+=max(0.,smoothstep(.0,k,a)+smoothstep(.0,k,b)-.84)*max(0.,1.-min(abs(a),abs(b))*1.2);
 occ+=max(0.,1.-abs(a)*1.5)*smoothstep(.01,k+.01,a)*.7;
 d=mat2(-.737,.675,-.675,-.737)*d;
 }
 c.rgb*=exp(-.32*occ);
 if(c.a>.19&&z<21.&&rain>.01){
 vec2 xy=vec2(projV[0][0],projV[1][1]);
 vec3 start=vec3((v*2.-1.)/xy,-1.)*z;
 vec2 br=texture2D(col,v+vec2(.003,0.)).ra-c.ra;
 vec3 reflected=reflect(normalize(start),normalize(up+vec3(.004*theta-.012,.004*theta,.032*br.y)));
 vec3 pos=start;float interval=.057+.009*theta;
 for(int j=0;j<30;j++){
  pos+=reflected*interval;interval*=1.137;
  vec2 co=.5-.5*pos.xy/pos.z*xy;
  if(min(co.x,co.y)<.0||max(co.x,co.y)>1.||pos.z>-.05)break;
  float dz=-Z(co)-pos.z;
  if(dz>0.&&dz<interval*2.+.15&&j>1){
   float edge=smoothstep(.0,.12,min(min(co.x,co.y),min(1.-co.x,1.-co.y)));
   vec3 reflectedColor=min(vec3(3.3),texture2D(col,co).rgb);
   c.rgb+=reflectedColor*edge*pow(1.-abs(dot(up,normalize(start)))*.86,2.)*c.a*.29;
   break;
  }
 }
 }
 }
 gl_FragColor=vec4(c.rgb,c.a);
}`,
  { projV: { value: cam.projectionMatrix }, up: { value: V() } },
)
const mips = Array.from({ length: 6 }, () => target(1, 1)),
  bloom = post(
    `
uniform vec2 dt;uniform float first;
void main(){
 vec2 q=uv0;vec3 c=vec3(0.);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
  vec3 a=texture2D(col,q+vec2(float(x),float(y))*dt).rgb;
  a=min(a,vec3(18.));c+=a*(x==0?2.:1.)*(y==0?2.:1.);
 }
 c/=16.;if(first>.5)c=max(vec3(0.),c-.43);
 gl_FragColor=vec4(c,1.);
}`,
    { dt: { value: new T.Vector2() }, first: { value: 1 }, col: { value: null } },
  )
const compose = post(
  `
uniform sampler2D b0,b1,b2,b3,b4,b5;
uniform float exposure;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 q=uv0;vec4 base=texture2D(col,q);
 vec2 px=.65/sz;
 vec3 sa=texture2D(col,q+px).rgb,sb=texture2D(col,q-px).rgb,sc=texture2D(col,q+px*vec2(1.,-1.)).rgb,sd=texture2D(col,q+px*vec2(-1.,1.)).rgb;
 float lap=length((sa+sb+sc+sd)*.25-base.rgb);
 base.rgb=mix(base.rgb,(sa+sb+sc+sd)*.25,.19+.45*smoothstep(.01,.46,lap));
 vec3 hi=texture2D(b0,q).rgb,mid=texture2D(b1,q).rgb;
 vec3 glow=hi*.043+mid*.063+texture2D(b2,q).rgb*.093+texture2D(b3,q).rgb*.128+texture2D(b4,q).rgb*.16+texture2D(b5,q).rgb*.15;
 vec3 c=base.rgb+glow*mix(1.26,.32,sun);
 float noise=fract(sin(dot(gl_FragCoord.xy,vec2(33.73,127.33)))*15837.541);
 c*=exposure*(1.-.31*dot(q-.5,q-.5)*1.65);
 c=aces(c*vec3(.926,.932,.927));
 c=mix(c,vec3(dot(c,vec3(.28,.60,.12))),.105);
 c=pow(c,vec3(1.022,1.025,1.02));
 c=pow(c,vec3(.48));
 c=mix(vec3(dot(c,vec3(.21,.72,.07))),c,.978);
 gl_FragColor=vec4(c+(noise-.5)*.013,1.);
}`,
  {
    col: { value: flat.texture },
    exposure: { value: 0.91 },
    ...Object.fromEntries(mips.map((m, i) => ['b' + i, { value: m.texture }])),
  },
)
function resize(w = innerWidth, h = innerHeight, ratio = pixelBudget()) {
  cam.aspect = w / h
  cam.updateProjectionMatrix()
  w = floor(w * ratio)
  h = floor(h * ratio)
  ren.setSize(w, h, false)
  rt.setSize(w, h)
  flat.setSize(w, h)
  common.sz.value.set(w, h)
  mips.forEach((m, i) => m.setSize(max(1, w >> (i + 1)), max(1, h >> (i + 1))))
}
function pass(m, dest) {
  mesh.material = m
  ren.setRenderTarget(dest)
  ren.render(quads, ortho)
}
function render() {
  ren.setRenderTarget(rt)
  ren.render(scene, cam)
  shadeScreen.uniforms.up.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse)
  pass(shadeScreen, flat)
  for (let i = 0; i < mips.length; i++) {
    let t = i ? mips[i - 1] : flat
    bloom.uniforms.col.value = t.texture
    bloom.uniforms.dt.value.set(1 / t.width, 1 / t.height)
    bloom.uniforms.first.value = i === 0 ? 1 : 0
    pass(bloom, mips[i])
  }
  pass(compose, null)
}

// Metric path in a local east/south frame from Shuqi Road OSM way 217815406.
const coords = [
  [0, 0],
  [0.93, 2.42],
  [6.17, 16],
  [6.46, 16.73],
  [10.39, 29.94],
  [14.93, 40.21],
  [17.38, 43.22],
  [20.73, 52.77],
  [22.01, 69.92],
]
let lengths = [0],
  steps = []
for (let i = 1; i < coords.length; i++)
  lengths.push(lengths[i - 1] + Math.hypot(...coords[i].map((v, j) => v - coords[i - 1][j])))
const end = lengths.at(-1)
function path(d) {
  let i = 1
  while (i < lengths.length - 1 && lengths[i] < d) i++
  return coords[i].map((v, j) =>
    mix(coords[i - 1][j], v, (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1])),
  )
}
function angle(d, delta = 2) {
  let a = path(d - delta),
    b = path(d + delta)
  return Math.atan2(b[0] - a[0], b[1] - a[1])
}
function pos(d, x = 0, y = 0) {
  let [X, Z] = path(d),
    a = angle(d)
  return [X + x * cos(a), elevation(d) + y, Z - x * sin(a)]
}
let count = 0
for (let [start, finish, n] of [
  [3.2, 10.4, 17],
  [12.2, 17, 11],
  [18.7, 24.9, 15],
  [28.6, 32, 8],
  [34.1, 38.6, 11],
  [39.7, 43.8, 10],
  [45.6, 50.7, 13],
  [51.9, 57.4, 13],
  [59, 64.7, 13],
  [65.7, 72.4, 15],
]) {
  for (let j = 0; j < n; j++) steps.push({ d: mix(start, finish, j / n), y: (21.737 * ++count) / 126 })
}
function elevation(d, smooth = true) {
  let last = 0
  for (let pt of steps) {
    if (d < pt.d - 0.2) return last
    if (d < pt.d + 0.2 && smooth) return mix(last, pt.y, (d - pt.d + 0.2) / 0.4)
    if (d < pt.d) return last
    last = pt.y
  }
  return last
}
function local(d, offset, y, fn, ang = 0) {
  let p = pos(d, offset, y)
  group(...p, angle(d) + ang, fn)
}
function frontage(d, side, setback, fn, extra = 0) {
  local(d, side * setback, 0, fn, (-pi / 2) * side + extra)
}
function sign(x, y, z, w, h, str, fg = '#ffdb94', bg = '#261a17', e = 1, vert = true, sub = '', style = 0) {
  let key = [str, fg, bg, vert, sub, style, (w / h).toFixed(2)].join('|')
  if (!signs.has(key)) {
    let id = nTex++,
      can = document.createElement('canvas')
    can.height = handset ? (vert ? 384 : 144) : vert ? 1024 : 384
    can.width = min(handset ? 768 : 2048, Math.round((can.height * w) / h))
    const a = can.getContext('2d'),
      W = can.width,
      H = can.height
    a.fillStyle = bg
    a.fillRect(0, 0, W, H)
    a.strokeStyle = fg
    a.lineWidth = max(2, min(W, H) * 0.015)
    let v = min(W, H) * 0.04
    if (style !== 2) {
      a.strokeRect(v, v, W - 2 * v, H - 2 * v)
      a.lineWidth *= 0.32
      a.strokeRect(v * 1.65, v * 1.65, W - 3.3 * v, H - 3.3 * v)
    }
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillStyle = fg
    let n = str.length,
      sz = vert ? min(W * (sub ? 0.71 : 0.94), (H * 0.88) / n) : min(H * (sub ? 0.53 : 0.76), (W * 0.91) / n)
    a.font = 'bold ' + sz + 'px DFKai-SB,"BiauKai","Noto Serif TC",serif'
    for (let i = 0; i < n; i++) {
      let X = vert ? (sub ? 0.407 : 0.5) * W : W * (0.5 + ((i - (n - 1) / 2) * 0.83) / n),
        Y = vert ? H * (0.5 + ((i - (n - 1) / 2) * 0.84) / n) : H * (sub ? 0.396 : 0.54)
      if (style === 1 && i < 2) a.fillStyle = '#e7422b'
      else a.fillStyle = fg
      a.fillText(str[i], X, Y)
    }
    if (sub) {
      a.fillStyle = fg
      if (vert) {
        a.font = 'bold ' + min(W * 0.13, (0.8 * H) / sub.length) + 'px serif'
        ;[...sub].forEach((c, i) => a.fillText(c, W * 0.827, H * 0.82 - (sub.length - 1 - i) * W * 0.17))
      } else {
        a.font = 'bold ' + H * 0.113 + 'px Georgia'
        a.fillText(sub, W * 0.5, H * 0.802, W * 0.86)
      }
    }
    for (let i = 0; i < 2600; i++) {
      a.fillStyle = bg === 'transparent' ? 'transparent' : 'rgba(50,30,18,.076)'
      a.fillRect(r(0, W), r(0, H), r(1, 6), r(2, 20))
    }
    let tx = new T.CanvasTexture(can)
    tx.anisotropy = 8
    textures[id] = tx
    signs.set(key, id)
  }
  emit(
    bg === 'transparent' && e === 0.025 ? stampArc() : plane,
    x,
    y,
    z,
    w,
    h,
    bg === 'transparent' && e === 0.025 ? w / 0.352 : 1,
    white,
    signs.get(key),
    0.06,
    e,
  )
}
function board(x, y, z, w, h, name, fg, bg, e = 0.88, sub = '', style = 0) {
  group(x, y, z, 0, () => {
    box(0, 0, 0, w + 0.05, h + 0.05, 0.12, iron, 0, 0.4)
    sign(0, 0, 0.063, w, h, name, fg, bg, e, h > w, sub, style)
    group(0, 0, 0, pi, () => sign(0, 0, 0.063, w, h, name, fg, bg, e, h > w, sub, style))
  })
}
function lantern(x, y, z, s = 0.37, power = 0, word = '', glow = 1) {
  let c = pick([0xff240b, 0xff1805, 0xff3211, 0xff1704])
  ball(x, y, z, s, s * 0.91, s, c, 13, 0.05, r(1.55, 2.57) * glow)
  for (let t of [-1, 1])
    pole(x, y + t * s * 0.438, z, s * 0.396, s * 0.119, t > 0 ? black : 0xbd7c21, 0, 0.5, 0.22 * glow)
  pole(x, y - 0.55 * s, z, s * 0.115, 0.13 * s, 0xffb217, 0, 0.1, 0.8 * glow)
  emit(cone, x, y - 0.755 * s, z, s * 0.093, s * 0.297, s * 0.093, 0xf4860c, 0, 0.05, 0.26 * glow)
  if (word)
    for (let t of [1, -1])
      group(x, y, z, t > 0 ? 0 : pi, () =>
        sign(0, 0, s * 0.506, s * 0.352, s * 0.57, word, '#0b0604', 'transparent', 0.025, true, '', 2),
      )
  if (s > 0.31)
    for (let j = 0; j < 8; j++) {
      let aa = (2 * pi * j) / 8
      rod(
        [x + 0.032 * s * cos(aa), y - 0.67 * s, z + 0.032 * s * sin(aa)],
        [x + 0.067 * s * cos(aa), y - 0.97 * s, z + 0.067 * s * sin(aa)],
        0.006,
        0x8d2012,
        0.1,
        0.19,
      )
    }
  if (power) light(x, y - 0.03, z, 0xff7239, power, 5.6)
}
function brickTrim(y, z, w, c = 0x947962) {
  box(0, y, z, w, 0.14, 0.18, c, 2, 0.7)
}
function plant(x, y, z, s = 1, hang = false) {
  if (!hang) {
    emit(
      cone,
      x,
      y + 0.181 * s,
      z,
      0.46 * s,
      0.36 * s,
      0.46 * s,
      pick([0xa75d3b, 0x596657, 0x92513b, 0x6c716e]),
      2,
      0.4,
    )
    pole(x, y + 0.34 * s, z, 0.48 * s, 0.074 * s, 0x87533b)
    pole(x, y + 0.382 * s, z, 0.41 * s, 0.018 * s, black)
  }
  for (let i = 0; i < 39; i++) {
    let a = r(0, pi * 2),
      h = r(0.21, 0.82) * s,
      u = s * r(0.05, 0.34),
      v = y + (hang ? -h : 0.31 * s + h)
    let X = x + cos(a) * u,
      Z = z + sin(a) * u
    if (i % 3 === 0) rod([x, y + (hang ? 0 : 0.35 * s), z], [X, v, Z], s * 0.011, 0x435128)
    rod([x, y + (hang ? 0 : 0.351 * s), z], [X, v, Z], s * 0.005, 0x334124)
    emit(
      leafGeo,
      X,
      v,
      Z,
      s * r(0.045, 0.141),
      s * 0.021,
      s * r(0.135, 0.34),
      pick([0x5a8239, 0x266443, 0x738d34, 0x245736, 0x1f3e21, 0x879942]),
      0,
      0.53,
      0,
      turn(r(-1, 1), a, r(-1, 1)),
    )
  }
}
function rail(x, y, z, w, h = 1.03, paint = iron, glass = false) {
  box(x, y + h, z, w, 0.07, 0.094, paint, 0, 0.45)
  box(x, y + 0.12, z, w, 0.068, 0.075, paint, 0, 0.3)
  let n = Math.ceil(w / (glass ? 0.42 : 0.157))
  for (let i = 0; i <= n; i++) box(x + (i / n - 0.5) * w, y + h * 0.5, z, 0.028, h, 0.028, paint, 0, 0.44)
}
function ac(x, y, z, w = 1) {
  group(x, y, z, 0, () => {
    box(0, 0, 0, 0.89, 0.59, 0.45, 0xd5cfbb, 8, 0.25)
    for (let i = -1; i <= 1; i += 2) box(i * 0.34, -0.33, -0.01, 0.045, 0.06, 0.59, iron)
    group(-0.123, 0, 0.242, 0, () => {
      emit(cyl, 0, 0, 0, 0.485, 0.015, 0.485, 0x252729, 0, 0.13, 0, turn(pi * 0.5, 0, 0))
      for (let i = -5; i <= 5; i++)
        box(0, i * 0.04, 0.017, 2 * sqrt(0.058 - i * i * 0.0016), 0.011, 0.016, 0x918e7f)
    })
    box(0.277, 0.127, 0.236, 0.171, 0.049, 0.01, 0x195783)
    for (let i = 0; i < 6; i++) box(0.29, -i * 0.024, 0.234, 0.146, 0.011, 0.01, iron)
    cable([0.38, -0.2, 0], [0.63, -0.3, -0.27], 0.3, 0.042, 0xbeb7a1)
  })
}
function gable(w, y, z, d = 0.82, tiles = true) {
  group(
    0,
    y,
    z,
    0,
    () => {
      box(0, 0, 0, w, 0.125, d, 0x655957, tiles ? 5 : 7, 0.51, 0, 1.32)
      if (tiles)
        for (let j = -w / 2; j < w / 2; j += 0.178) {
          rod([j, 0.068, -d * 0.5], [j, 0.068, d * 0.51], 0.077, 0x555150, 0.6)
        }
      box(0, -0.087, d * 0.5, w, 0.135, 0.071, 0x493d36, 3, 0.51)
      rod([-w / 2, -0.095, d * 0.535], [w / 2, -0.095, d * 0.535], 0.072, iron, 0.52)
    },
    0.255,
  )
}
function room(x, y, z, w, h, on = 1, fancy = false) {
  group(x, y, z, 0, () => {
    let cols = max(2, Math.round(w / 0.53)),
      l = pick([0xffad52, 0xffcf80, 0xffbd70, 0xffdd9f])
    box(0, h * 0.5, -0.85, w, h, 0.06, on ? l : 0x427289, 8, 0.21, on ? r(0.073, 0.43) : 0.049)
    box(0, h * 0.47, -0.43, w, 0.061, 0.89, umber)
    box(0, h * 0.87, -0.34, w, 0.05, 0.64, 0x684839, 9, 0.21)
    if (on) {
      for (let i = 0; i < cols; i++) {
        let a = w * ((i + 0.5) / cols - 0.5)
        if (r() < 0.57) {
          rod([a, h, -0.37], [a, h * 0.8, -0.37], 0.014)
          ball(a, h * 0.786, -0.37, 0.157, 0.203, 0.157, 0xffdd98, 0, 0, 4)
        }
        for (let j = 0; j < 3; j++) {
          let s = r(0.06, 0.34)
          pole(a + 0.107 * j - 0.1, h * 0.48 + s * 0.5, -0.37, 0.09, s, pick([umber, iron, 0x76724a]))
        }
        if (r() < 0.24)
          box(a, h * 0.55, -0.261, (w / cols) * 0.83, h * 0.92, 0.012, 0xffd68e, 8, 0, r(0.12, 0.47))
      }
    }
    for (let i = 0; i <= cols; i++) box((i / cols - 0.5) * w, h / 2, 0, 0.047, h, 0.08, umber, 3, 0.31)
    for (let b of [0, 0.165, 0.76, 1]) box(0, h * b, 0.01, w, 0.049, 0.086, umber, 3, 0.32)
    if (fancy)
      for (let i = 0; i < cols; i++) {
        let a = w * ((i + 0.5) / cols - 0.5)
        box(a, h * 0.878, 0.023, 0.029, h * 0.22, 0.061, umber)
        box(a, h * 0.088, 0.023, 0.028, h * 0.15, 0.063, umber)
      }
    for (let t of [-1, 1]) box(t * w * 0.5, h * 0.5, 0.025, 0.11, h + 0.25, 0.14, 0x351914, 3, 0.38)
  })
}

let arcInk
function stampArc() {
  if (!arcInk) {
    let g = new T.PlaneGeometry(1, 1, 6, 8),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) * 0.352,
        y = (p.getY(i) * 0.57) / 0.91
      p.setZ(i, Math.sqrt(0.25 - x * x - y * y) - 0.494)
    }
    g.computeVertexNormals()
    arcInk = g
  }
  return arcInk
}

function width(d) {
  return d < 3.2 ? 2.3 : d < 17 ? 1.24 : d < 36 ? 1.54 : d < 46 ? 1.25 : d < 62 ? 1.08 : 1.32
}
function stairs() {
  const arr = [{ d: -4, y: 0 }, ...steps, { d: end + 2, y: 21.737 }]
  for (let i = 0; i < arr.length - 1; i++) {
    let { d, y } = arr[i],
      dd = arr[i + 1].d - d,
      a = path(d),
      b = path(d + dd),
      ang = Math.atan2(b[0] - a[0], b[1] - a[1]),
      w = width(d)
    group((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, ang, () => {
      box(0, -1.307, 0, 2 * w + 0.7, 2.2, dd + 0.24, 0x615f52, 6, 0.47)
      let parts = Math.ceil(dd / 0.65),
        span = dd / parts
      for (let j = 0; j < parts; j++) {
        let across = w > 0.0 ? 3 : 2,
          z = (j + 0.5) * span - dd * 0.5,
          x = -w
        for (let k = 0; k < across; k++) {
          let dx = k === across - 1 ? w - x : ((2 * w) / across) * r(0.72, 1.21)
          let c = rgb(pick([0x979aa3, 0x89888a, 0x807e7b, 0x918c80, 0xa5a299])).multiplyScalar(r(0.74, 1.17))
          box(
            x + dx / 2,
            -0.111 + r(-0.004, 0.004),
            z,
            dx - 0.008,
            0.217,
            span - 0.004,
            c,
            1,
            0.97,
            0,
            1.34,
            0.72,
          )
          box(x + dx / 2, -0.021, z - span * 0.5 - 0.002, dx - 0.011, 0.035, 0.024, 0xbdb5a7, 2, 0.89, 0, 1.3)
          x += dx
        }
      }
      for (let side of [-1, 1]) {
        let x = side * (w + 0.083)
        box(x, -0.146, 0, 0.168, 0.22, dd + 0.08, 0x353942, 2, 0.92)
        box(x + side * 0.17, -0.06, 0, 0.19, 0.28, dd + 0.072, 0x69665e, 6, 0.72)
        for (let z = -dd * 0.5; z < dd * 0.5; z += 0.087) box(x, -0.02, z, 0.164, 0.033, 0.028, iron, 0, 0.73)
        box(x + side * 1.4, -0.24, 0, 2.35, 0.41, dd + 0.37, 0x5a554d, 1, 0.73)
        if (r() < 0.24) plant(x + side * 0.39, 0.01, 0, r(0.22, 0.56))
      }
    })
  }
  local(0, 0, -0.18, () => {
    box(0, 0, 0, 29, 0.31, 7.9, 0x938d82, 10, 0.82, 0, 3)
    for (let i = -11; i <= 11; i++)
      for (let j = -3; j < 4; j++)
        box(i * 0.88, -0.04 + 0.14, j * 0.74, 0.873, 0.12, 0.734, 0x909294, 1, 0.92, 0, 2)
  })
  local(
    end,
    0,
    -0.19,
    () => {
      box(0, 0, 0, 66, 0.32, 4.9, 0x8b8b83, 10, 0.87, 0, 3)
    },
    0,
  )
  // rain-polished metal handrails
  for (let [d0, d1, side] of [
    [4, 10.35, 1],
    [12.25, 16.99, -1],
    [35, 38, 1],
    [46, 50.7, -1],
    [52.1, 57, 1],
    [59, 64.7, -1],
    [65.8, 72.25, 1],
  ]) {
    let x = side * (width(d0) + 0.12),
      prev
    for (let i = 0; i <= 4; i++) {
      let d = mix(d0, d1, i / 4),
        a = pos(d, x, 0.85)
      rod(pos(d, x, 0.012), a, 0.041, 0x535453, 0.86)
      if (prev) rod(prev, a, 0.055, 0x565957, 0.99)
      prev = a
    }
  }
}
function shop(d, side, w, set, idx) {
  frontage(d, side, set, () => {
    if (side < 0 && d < 23) world.scale(V(1, 1, 0.57))
    let color = pick([0xb0a28d, 0x959189, 0x938178, 0x807f77, 0x736458, 0xc6b598]),
      fl = pick([2, 2, 3, 3, 4]),
      fac = pick([2, 4, 8, 9]),
      lvl = 3.18,
      frame = pick([0x382b28, 0x5a2d1a, 0x24504a, 0x483329]),
      base = w * 0.163 + 0.04
    if (d < 17 && side === -1) fl = 2
    if (d > 17 && d < 36 && side === -1) fl = 1
    if (d > 36 && d < 46 && side === -1) fl = 1
    box(0, -4.75, -4, w + 0.25, 9.6, 8.09, color, 11, 0.36, 0, 3.6)
    box(0, fl * lvl * 0.5, -5.17, w + 0.32, fl * lvl, 8.3, color, fac, 0.28, 0, 3.5)
    for (let f = 0; f < fl; f++) {
      let y = f * lvl
      box(0, y + 0.47, -0.5, w, 0.97, 1.1, color, fac, 0.35, 0, 3, 0.5)
      box(0, y + 2.905, -0.48, w, 0.6, 1.08, color, fac, 0.18)
      for (let k of [-1, 1]) box(k * (w / 2 - 0.22), y + 1.62, -0.5, 0.59, 3.21, 1.22, color, fac, 0.19)
      let open = f === 0 ? idx % 4 !== 1 : r() < 0.44
      if (f === 0 && idx % 4 === 1) {
        box(0, y + 1.35, 0.068, w - 0.76, 2.72, 0.1, 0x4f635e, 7, 0.5)
        for (let j = 0; j < 33; j++) box(0, y + j * 0.079, 0.121, w - 0.76, 0.017, 0.027, iron, 0, 0.5)
      } else {
        room(0, y + 0.91, 0, w - 1.04, 1.72, open, true)
        if (!f) {
          box(-w * 0.22, 1.21, 0.092, 1.21, 2.39, 0.12, frame, 9, 0.38)
          box(
            -w * 0.22,
            1.61,
            0.17,
            0.938,
            1.35,
            0.043,
            open ? 0xffc676 : 0x374650,
            8,
            0.23,
            open ? 0.23 : 0.018,
          )
          for (let i = -2; i <= 2; i++) box(-w * 0.22 + i * 0.177, 1.59, 0.201, 0.031, 1.44, 0.04, frame)
          box(-w * 0.22 + 0.42, 0.84, 0.242, 0.057, 0.29, 0.056, bronze, 0, 0.61)
          if (open) light(-w * 0.17, 1.85, 0.58, 0xffbe77, 2.45, 4.55)
        }
      }
      brickTrim(y + 3.17, 0.144, w + 0.3, frame)
      if (f && r() < 0.7) {
        box(0, y, 0.38, w + 0.19, 0.168, 0.893, color, 2, 0.4)
        rail(0, y, 0.771, w, 0.967, frame)
        for (let i = 0; i < 3; i++) plant(r(-w * 0.38, w * 0.38), y + 0.099, 0.57, r(0.5, 1.14))
        if (r() < 0.57) ac(w * 0.277, y + 0.58, 0.63)
      } else if (f) ac(-w * 0.291, y + 0.61, 0.382)
      if (!f) {
        let ty = idx % 3
        if (ty === 0) gable(w + 0.33, 3.23, 0.72, 1.61)
        else {
          let acColor = pick([0x246055, 0x9a482d, 0x476462, 0x6e4e3c])
          group(
            0,
            3.13,
            0.72,
            0,
            () => {
              box(0, 0, 0, w + 0.16, 0.05, 1.6, acColor, 7, 0.5)
              for (let i = -w / 2; i <= w / 2; i += 0.104)
                box(i, 0.028, 0, 0.029, 0.046, 1.57, acColor, 0, 0.62)
              box(0, -0.097, 0.78, w + 0.15, 0.23, 0.058, acColor, 7, 0.36)
            },
            0.218,
          )
          for (let k of [-1, 1]) rod([k * w * 0.43, 1.9, 0.15], [k * w * 0.43, 2.863, 1.45], 0.035)
        }
        if (idx % 2 === 0) {
          box(0.44, 2.647, 0.57, 1.28, 0.044, 0.078, 0xffdfaf, 0, 0, 5.6)
          light(0.44, 2.55, 0.675, idx % 6 === 0 ? 0xc4ebff : 0xffd18c, 1.34, 4)
        }
      }
    }
    gable(w + 0.61, fl * lvl + 0.27, -1, 4.64)
    if (fl > 1 && idx % 2 === 0) {
      pole(-0.4, fl * lvl + 0.87, -3, 1.5, 1.84, 0x797870, 7, 0.76)
      for (let i = 0; i < 5; i++) pole(-0.4, fl * lvl + 0.15 + i * 0.39, -3, 1.53, 0.047, 0x787978)
    }
    let x = side * (w / 2 - 0.25)
    rod([x, -1, 0.27], [x, lvl * fl + 0.09, 0.27], 0.093, 0x807a69, 0.44)
    for (let i = 0; i < fl * 2; i++) pole(x, 0.74 + i * 1.5, 0.27, 0.125, 0.069, iron)
    if (idx > 4 && idx !== 9 && idx % 3 !== 2 && idx !== 7 && idx !== 16 && idx !== 18) {
      let name = [
        '悲情城市',
        '茶酒館',
        '戲夢人生',
        '山城',
        '九份茶坊',
        '芋仔蕃薯',
        '海悅樓',
        '芋圓',
        '阿蘭草仔粿',
        '山海觀',
        '老街',
        '魚丸湯',
        '瑞芳',
        '茶藝館',
        '走讀九份',
        '咖啡',
        '金山',
        '山城小舖',
        '基山街',
        '茗茶',
      ][idx % 20]
      let bg = pick(['#882211', '#2d2520', '#1a3232', '#deac69', '#7b1d13']),
        fg = bg === '#deac69' ? '#451709' : '#ffdc90'
      group(x * 0.66, 4.41, idx === 9 ? 1.02 : 1.74, pi / 2, () => {
        let h = 1.27 + name.length * 0.172
        rod([0, h * 0.5, 0], [2.16, h * 0.53, 0], 0.059)
        board(0, 0, 0, 0.64, h, name, fg, bg, bg === '#deac69' ? 1.31 : 0.77)
      })
    }
    if (idx % 2 === 1 && idx !== 7 && idx % 4 !== 1)
      sign(
        0.5,
        2.46,
        0.254,
        2.26,
        0.48,
        pick(['山城茶藝', '九份老街', '茶　坊', '手作芋圓', '茶與糕點']),
        '#eed1a0',
        '#341e14',
        0.49,
        false,
      )
    if (idx % 3 === 0) {
      for (let q of [-1, 1])
        sign(
          -w * 0.22 + q * 0.58,
          1.51,
          0.198,
          0.142,
          1.08,
          q === -1 ? '花開富貴' : '四季平安',
          '#f7ce70',
          '#aa1309',
          0.27,
        )
      for (let i = 0; i < 3; i++) box(0.87 + i * 0.242, 0.83, 0.25, 0.199, 0.355, 0.22, 0x929387, 7, 0.21)
    }
    for (let k = 0; k < 3; k++) plant(w * 0.18 + k * 0.34, 0, 0.41, r(0.43, 0.91))
    if (idx % 3 === 0)
      for (let i = 0; i < 3; i++) lantern(-w * 0.27 + i * 0.9, 2.33, 1.19, 0.32, i === 1 ? 1.55 : 0)
    for (let k = 0; k < 3; k++)
      box(0, -0.132 - k * 0.14, 0.18 + 0.153 * k, w, 0.2, 0.45 + k * 0.292, 0x83847d, 1, 0.83)
  })
}

function theater() {
  group(-11.52, 0.035, 19.86, 2.134, () => {
    box(0, 4.61, -17.24, 14.42, 9.65, 24.6, 0xa68875, 4, 0.3, 0, 4)
    box(0, 6.814, -2.48, 14.61, 7.49, 4.82, 0xf5ebe0, 8, 0.14, 0, 3)
    for (let j = 0; j < 53; j++) {
      let y = 3.19 + j * 0.138
      box(0, y, -0.062, 14.61, 0.007, 0.022, 0xd2cbc1)
      for (let k = 0; k < 35; k++)
        box(-7.2 + (k + 0.5 * (j % 2)) * 0.411, y + 0.066, -0.063, 0.006, 0.131, 0.019, 0xddd3c5)
    }
    for (let x of [-1.91, 3.16]) {
      box(x, 7.9, 0.05, 2.41, 1.94, 0.11, 0x9e9b96, 15, 0.11)
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++) {
          let X = x + a * 0.455,
            Y = 7.91 + b * 0.38
          for (let i of [-1, 1]) {
            box(X, Y, 0.13, 0.438, 0.012, 0.027, 0xb5b2a9)
            box(X, Y, 0.13, 0.021, 0.37, 0.022, 0xbdb9b1)
            for (let j = 0; j < 5; j++) {
              let a = (j * pi) / 10,
                b = a + pi / 10
              for (let f of [-1, 1])
                rod(
                  [X + i * 0.201 * cos(a), Y + f * 0.178 * sin(a), 0.134],
                  [X + i * 0.201 * cos(b), Y + f * 0.178 * sin(b), 0.134],
                  0.031,
                  0xe2ddd6,
                )
            }
          }
        }
      box(x, 5.59, 0.052, 2.09, 1.86, 0.12, 0x464443, 7, 0.42)
      if (x > 0) {
        for (let j of [-1, 1]) {
          box(x + j * 0.521, 5.74, 0.13, 0.97, 1.53, 0.068, 0x495052, 0, 0.85, 0.14)
          for (let z of [-1, 1]) box(x + j * 0.521 + z * 0.459, 5.75, 0.176, 0.032, 1.56, 0.029, iron, 0, 0.4)
        }
        box(x, 4.79, 0.38, 2.19, 0.14, 0.89, 0xb7b4aa, 15, 0.37)
        rail(x, 4.88, 0.78, 2.16, 0.65)
      } else {
        box(x, 5.36, 0.15, 1.16, 1.86, 0.18, 0x7d4243, 9, 0.29)
        for (let u of [-0.78, 0.78]) {
          rod([x + u, 5.53, 0.08], [x + u, 6.37, 0.93], 0.059, iron, 0.51, 0, true)
          rod([x + u, 6.41, 0.02], [x + u, 6.37, 0.93], 0.07, iron, 0.53, 0, true)
        }
        box(x, 6.39, 0.5, 1.65, 0.05, 0.94, 0xa59f7e, 0, 0.6, 0.12)
        box(x, 6.35, 0.923, 1.69, 0.092, 0.074, iron)
      }
    }
    box(0, 10.61, 0.05, 14.85, 0.25, 0.57, iron, 7, 0.53)
    box(-0.42, 4.22, 1.62, 6.58, 1.46, 1.27, 0xd5c49f, 15, 0.24)
    box(-0.42, 4.26, 2.268, 5.74, 0.918, 0.035, 0xddd3c2, 15, 0.14)
    for (let j = 0; j < 4; j++) {
      let x = -0.42 + (j - 1.5) * 1.28
      sign(x + 0.018, 4.24, 2.304, 0.65, 0.626, '昇平戲院'[j], '#433a2c', 'transparent', 0.04, false, '', 2)
      sign(x - 0.011, 4.282, 2.329, 0.65, 0.626, '昇平戲院'[j], '#e8e1ce', 'transparent', 0.5, false, '', 2)
      sign(x, 4.267, 2.346, 0.65, 0.626, '昇平戲院'[j], '#241f1a', 'transparent', 0.15, false, '', 2)
    }
    box(-0.42, 4.81, 2.296, 6.62, 0.187, 0.19, 0xcdb787, 15)
    box(-0.42, 3.741, 2.29, 6.58, 0.369, 0.17, 0xd5bf94, 15)
    box(-0.42, 3.53, 0.63, 6.19, 0.118, 2.43, 0xfcf3d9, 8)
    for (let k of [-1, 1]) {
      box(k * 2.41 - 0.42, 1.88, 1.91, 0.281, 3.61, 0.32, 0xdbccb0, 15, 0.16)
      box(k * 4.36 - 0.42, 1.45, -2.4, 5.63, 3.45, 4.72, 0xcabc9f, 15)
    }
    for (let k of [-1, 1]) {
      let x = k * 2.85 - 0.42
      box(x, 1.88, 1.59, 0.74, 3.75, 1.15, 0xddcfb0, 15, 0.25)
      box(x, 3.48, 1.59, 0.86, 0.29, 1.24, 0xbfb092, 8, 0.16)
      for (let j = 0; j < 3; j++)
        box(x, j * 0.277 + 0.139, 1.59, 1.01, 0.263, 1.47, 0x827e6a, 6, 0.54, 0, 1.7)
      box(x, 0.864, 1.59, 1.1, 0.106, 1.58, 0xd0c295, 2, 0.38)
      pole(k * 1.18 - 0.42, 3.471, 1.83, 0.21, 0.052, 0xffd295, 0, 0, 6)
      light(k * 1.12 - 0.42, 3.17, 1.74, gold, 3.12, 6)
      light(k * 1.75 - 0.42, 5.33, 3.17, 0xffd7a1, 2.12, 5)
    }
    box(-0.42, 0.044, 0.96, 6.63, 0.209, 2.97, 0xd6c5ac, 15, 0.62)
    box(-0.42, 3.323, -0.02, 5.308, 0.51, 0.35, 0xe5d4b5, 15)
    for (let k of [-1, 1]) {
      box(-0.54 + k * 1.873, 1.548, 0.01, 1.22, 3.113, 0.36, 0xecdebd, 15)
      box(-0.54 + k * 1.32, 1.582, 0.188, 0.064, 3.052, 0.072, iron, 0, 0.48)
      box(-0.54 + k * 1.531, 1.597, -2.31, 0.48, 3.16, 4.73, 0x897761, 8, 0.2)
      box(-0.54 + k * 1.092, 1.536, -0.43, 0.433, 2.904, 0.028, 0x788384, 14, 0.66, 0.061)
      box(-0.54 + k * 0.87, 1.537, -0.399, 0.041, 2.9, 0.052, 0x443b32)
    }
    let savedSeed = seed
    for (let j = 0; j < 3; j++) {
      group(0.741, 1.795, -0.942 - j * 1.25, -pi / 2, () =>
        sign(0, 0, 0, 0.832, 1.341, ['放映', '特展', '光影'][j], '#d9c595', '#762d19', 0.3),
      )
    }
    seed = savedSeed
    box(-0.54, 3.117, 0.174, 2.721, 0.11, 0.093, iron, 0, 0.48)
    box(-0.54, 1.572, -4.63, 3.36, 3.481, 0.178, 0x614c36, 8, 0.21)
    box(-0.54, 0.078, -2.39, 3.52, 0.133, 5, 0x938d81, 15, 0.47)
    box(-0.54, 3, -2.39, 3.45, 0.117, 4.77, 0x8b8171, 8)
    for (let k of [0, 1, 2]) {
      for (let u of [-1, 1])
        pole(-0.54 + u * 0.753, 2.921, -0.68 - k * 1.54, 0.143, 0.058, 0xffdaa4, 0, 0, 4.33)
      light(-0.34, 2.58, -1.31 - k * 1.21, 0xffbf78, 0.64, 3.91)
    }
    sign(-0.58, 1.918, -4.51, 2.21, 1.3, '昇平戲院', '#351c14', '#c78644', 0.25, false, 'SHENGPING THEATER')
    box(-0.61, 0.523, -4.013, 2.42, 0.141, 0.44, 0x68351d, 3, 0.33)
    for (let x of [-1.58, 0.33]) box(x, 0.291, -4.06, 0.085, 0.462, 0.14, umber)
    box(1.119, 2.46, 0.244, 0.581, 0.91, 0.13, 0x654729, 3)
    sign(1.119, 2.46, 0.317, 0.529, 0.849, '入館須知', '#633922', '#d8b97e', 0.23, true)
    for (let x of [-2.11, 1.04])
      sign(x, 1.62, 0.196, 0.26, 0.916, x < 0 ? '戲夢人生' : '歲歲平安', '#161915', '#bc2214', 0.39)
    sign(-3.34, 2.4, 2.17, 0.57, 0.32, '137', '#ffffff', '#0b6559', 0.37, false, '', 2)
    group(1.963, 1.85, 1.18, -1.23, () => {
      box(0, 0, 0, 1.72, 3.31, 0.16, 0xbfa982, 8)
      sign(-0.196, 0.82, 0.095, 1.07, 0.74, '售票口', '#a03424', '#ffebba', 1.32, false, 'TICKETS')
      box(0, -0.17, 0.1, 0.77, 0.89, 0.08, 0x4e4440, 3)
      box(0, -0.65, 0.21, 0.983, 0.08, 0.35, 0x827866, 2, 0.45)
    })
    group(2.72, 0, 4.275, -0.16, () => {
      light(-0.12, 3.13, 1.31, 0xffdfa4, 1.23, 3.77)
      box(0, 1.74, 0, 0.528, 3.54, 0.435, 0xdeceb0, 15)
      sign(
        0,
        1.81,
        0.228,
        0.416,
        3.14,
        '新北市立黃金博物館瑞芳昇平戲院',
        '#231f17',
        'transparent',
        0.24,
        true,
        '',
        2,
      )
      group(-0.27, 1.81, 0, -pi / 2, () =>
        sign(0, 0, 0, 0.415, 3.181, '始建於民國廿三年', '#231f17', 'transparent', 0.31, true, '一九三四', 2),
      )
    })
    for (let x of [-6]) {
      box(x, 1.72, 1.05, 3.56, 3.51, 3.5, 0xa66d4d, 9, 0.31)
      for (let j = 0; j < 27; j++) box(x, j * 0.128, 2.824, 3.51, 0.018, 0.034, 0x54362b)
      group(x, 0, 0, 0, () => gable(3.88, 3.59, 2.45, 1.87))
      box(x, 1.73, 2.97, 1.47, 2.19, 0.23, 0x342925)
      sign(x, 1.76, 3.09, 1.27, 1.91, x < 0 ? '雨夜九份' : '山城往事', '#892d18', '#d9ba88', 0.88)
      plant(x - 0.73, 0, 3.43, 1.12)
    }
    light(0, 4.4, 5.86, 0xffdda6, 3.45, 9)
    box(0, -0.18, 8.7, 19, 0.32, 17.4, 0xb9b6ac, 15, 1, 0, 3)
    for (let j = 0; j < 34; j++)
      for (let i = -20; i <= 20; i++)
        box(i * 0.321, 0.004, j * 0.351 + 0.178, 0.314, 0.031, 0.344, 0x999387, 15, 1)
    box(6.61, 1.541, -0.34, 2.19, 3.241, 0.74, 0xb7a881, 15, 0.31)
    box(5.91, 1.58, 0.94, 1.41, 3.25, 2.381, 0x835033, 9, 0.33)
    group(5.19, 0.012, 5.78, -pi / 2, () => {
      box(0, 2.76, -1.41, 7.84, 5.56, 2.84, 0xad774b, 9, 0.38)
      for (let i = 0; i < 33; i++) box(0, i * 0.164, 0.023, 7.97, 0.014, 0.018, 0x6f4931)
      gable(8.31, 3.881, 0.31, 1.19)
      gable(8.51, 5.52, 0.19, 1.67)
      box(-2.12, 1.71, 0.211, 1.346, 2.67, 0.39, 0x885230, 9)
      sign(-2.12, 2.71, 0.421, 1.12, 0.39, '山城歲月', '#f6e7bc', '#534335', 0.35, false, 'SHENGPING THEATER')
      sign(-2.12, 1.79, 0.421, 1.12, 1.376, '瑞芳昇平戲院', '#38342a', '#cdbda3', 0.26, true, '山城紀事')
      for (let k = 0; k < 8; k++) box(-2.12, 0.084 + k * 0.118, 0.263, 1.56, 0.076, 0.645, 0x5e4128, 9, 0.45)
      for (let j = -3; j <= 3; j++) box(-2.12 + j * 0.102, 0.967, 0.427, 0.038, 0.24, 0.037, 0xd6b994)
      for (let i = 0; i < 10; i++) box(i * 0.184 - 0.66, 1.18, 0.125, 0.068, 2.13, 0.14, 0x694226, 3)
    })
    group(-5.73, 0.038, 4.87, pi / 2, () => {
      box(0, 2.17, -1.21, 5.13, 4.52, 2.41, 0x66412e, 9)
      gable(5.28, 4.53, 0.46, 1.74)
      box(0, 4.16, 1.14, 5.11, 0.084, 0.138, 0xfff6da, 0, 0.18, 3.1)
    })
    group(-3.41, 0, 3.14, 0, () => {
      box(0, 0.46, 0, 0.235, 0.934, 0.27, 0x5b4330, 3)
      emit(cube, 0, 0.98, 0, 1.42, 0.113, 0.793, 0x986748, 9, 0.35, 0, turn(0.37, 0, 0))
    })
    cable([4, 9.8, 0.28], [5.3, 4.4, 4.16], 0.12, 0.037)
    light(-0.82, 3.36, 4.081, 0xffebc4, 1.53, 5.5)
  })
}

function strings() {
  for (let side of [-1, 1]) {
    for (let [a, b, num] of [
      [1, 10.8, 6],
      [10.8, 18, 5],
      [18, 26.4, 5],
      [26.4, 34, 5],
      [34, 42, 5],
      [42, 49.5, 5],
      [49.5, 57.6, 5],
      [57.6, 65, 5],
      [65, 73, 6],
    ]) {
      let x = side * (width((a + b) * 0.5) - 0.09),
        h = r(2.93, 3.57),
        n = 16
      if (a === 1) {
        x = side * 1.02
        h = 3.71
      }
      if (a === 42) h = 2.76
      if (a === 34 && side > 0) {
        h = 2.75
        x = 1.98
      }
      if (a >= 18 && a <= 26.4 && side < 0) h = 2.61
      const F = (t) => {
        let d = mix(a, b, t),
          y = mix(elevation(a), elevation(b), t) + h - 1.31 * t * (1 - t)
        return pos(d, a === 34 && side > 0 ? x - 0.02 * t : x, y - elevation(d))
      }
      for (let t of [0, 1]) {
        let d = t ? b : a
        rod(F(t), pos(d, side * (width(d) + 0.18), h), 0.024)
      }
      for (let j = 0; j < n; j++) rod(F(j / n), F((j + 1) / n), 0.019, black)
      for (let j = 0; j < num; j++) {
        let t = (j + 0.51 + 0.128 * Math.sin(21 * a + 13 * j)) / num,
          s = r(0.3, 0.42)
        if (a === 1 && j === 2) {
          s = 0.525
          t = side > 0 ? 0.416 : 0.407
        }
        if (a === 42 && j === 0) {
          t = side > 0 ? 0.155 : 0.046
          s = side > 0 ? 0.503 : 0.338
        }
        let [X, Y, Z] = F(t)
        if (a === 42 && j === 0) {
          Y -= side > 0 ? 0.069 : 0.03
        }

        rod(F(t), [X, Y - 0.19, Z], 0.014, black)
        group(X, Y - 0.12 - s * 0.478, Z, angle(mix(a, b, t)), () =>
          lantern(
            0,
            0,
            0,
            s,
            j % 2 === 0 ? r(1.46, 2.23) : 0,
            pick(['九份', '山城', '茶', '九份']),
            0.74 + 0.29 * cos(a * 13 + side * 21 + j * 5.1),
          ),
        )
      }
      if (side === 1) {
        cable(pos(a, -2.71, h + 0.15), pos(a, 2.72, h + 0.36), 0.33, 0.021)
        if (a % 2 === 0 && a !== 34)
          for (let j = 0; j < 3; j++)
            cable(pos(a, -5.51, h + 2.5 + j * 0.11), pos(b, 4.98, h + 2.16), 0.52 + j * 0.13, 0.024)
      }
      if (a > 42)
        for (let j = 0; j < 2; j++)
          cable(pos(a, side * 2.82, 5 + j * 0.248), pos(b, side * 2.82, 5.5), 0.26 + j * 0.191)
    }
  }
}

function town() {
  stairs()
  theater()
  teaHouse()
  for (let [d, s, w, z, i] of [
    [5.68, 1, 6.4, 2.7, 0],
    [12.54, 1, 7.2, 2.39, 1],
    [18.19, 1, 4.03, 3.74, 2],
    [5.8, -1, 6, 2.29, 3],
    [12.09, -1, 6.31, 2.49, 4],
    [19, -1, 6.5, 3.74, 5],
    [26.4, -1, 7.7, 4.32, 6],
    [34, -1, 7.24, 4.27, 7],
    [39.97, 1, 7.63, 3.36, 8],
    [40.45, -1, 5.42, 3.55, 9],
    [46.8, 1, 5.43, 2.63, 10],
    [47.2, -1, 7, 2.53, 11],
    [53.2, 1, 7.2, 2.65, 12],
    [54.26, -1, 6.68, 2.78, 13],
    [60, 1, 6, 2.47, 14],
    [61.16, -1, 6.81, 2.56, 15],
    [67.7, 1, 8.61, 2.39, 16],
    [68, -1, 6.39, 2.48, 17],
  ])
    if (s !== -1 || d < 17 || d > 37) shop(d, s, w, z, i)
  for (let d of [-4, 74.34]) {
    let p = pos(d),
      ph = d < 0 ? -0.09 : 21.66
    for (let j = -4; j <= 4; j++) {
      if (d < 0 && j >= -3 && j <= 1) continue
      group(p[0] + j * 6, ph, p[2] + (d > 0 ? 3.5 : -2), d < 0 ? 0 : pi, () => {
        box(0, 1, -3.74, 6.23, 15.4, 6.13, 0x806e5e, 8, 0.16)
        for (let f = 0; f < 3; f++) {
          let y = f * 3.15
          room(0, y + 0.82, 0, 5.64, 1.96, f === 0 || r() < 0.57)
          box(0, y + 0.29, -0.3, 6.2, 0.91, 1.04, 0x4a3832, 4, 0.34)
          gable(6.17, y + 3.13, 0, 2.35)
        }
        sign(
          0,
          2.4,
          0.12,
          3.7,
          0.651,
          pick(['福記茶行', '九份山城', '基山街', '傳統茶坊', '九份芋圓']),
          '#ffdb94',
          '#491711',
          0.98,
          false,
        )
        for (let i = -2; i <= 2; i++) lantern(i, 2.33, 1.03, 0.38, i === 0 ? 3 : 0)
      })
    }
  }
  // Small-town silhouettes, facades and roofs below the lookout.
  for (let k = 0; k < 9; k++)
    for (let j = -10; j <= 9; j++) {
      let x = 7 + j * 9.1 + r(-1, 1),
        z = -15 - k * 9.5 + r(-1.5, 1.5),
        h = r(4.2, 11) + 0.285 * z
      if (abs(x) < 6 && k < 2) continue
      group(x, h - 5.5, z, r(0.03, 0.56), () => {
        let w = r(7, 10.2)
        box(0, -6, 0, w, 12, 8, pick([0x56737a, 0x978378, 0x777672]), 8, 0.11, 0, 4)
        for (let f = 0; f < 2; f++)
          for (let i = -2; i <= 2; i++)
            if (r() < 0.63)
              box(
                i * 1.31,
                -1.59 - 3.1 * f,
                4.04,
                0.89,
                1.34,
                0.13,
                pick([gold, 0xff8e3f, ice]),
                0,
                0,
                r(0.06, 1.07),
              )
        for (let s of [-1, 1])
          emit(cube, 0, 0.38, 2.19 * s, w + 0.4, 0.13, 4.66, 0x454652, 5, 0.53, 0, turn(s * 0.254, 0, 0), 2)
        if (r() < 0.54) pole(-1, 0.83, -1, 1.4, 2, 0x807c69, 7, 0.7)
      })
    }
  for (let side of [-1, 1])
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        let d = j * 10,
          off = side * (22 + i * 10)
        if ((side < 0 && d < 27) || (side < 0 && d > 27 && d < 46 && i <= 1)) continue
        local(
          d,
          off,
          r(-2, 5),
          () => {
            box(0, -1, 0, 10.6, 21, 11.1, 0x707777, 2, 0.26)
            for (let f = 0; f < 3; f++)
              for (let t of [-1, 0, 1]) {
                box(
                  t * 2.85,
                  1.31 + 3 * f,
                  5.61,
                  2.2,
                  1.64,
                  0.12,
                  r() < 0.53 ? gold : 0x234361,
                  8,
                  0.2,
                  r(0.12, 0.88),
                )
              }
            gable(11, 9.3, 3.1, 6.2)
          },
          -side * 1.571 + r(-0.21, 0.21),
        )
      }
  strings()
  patina()
}
function sky() {
  let geom = new T.SphereGeometry(990, 64, 48)
  let material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { cover: { value: textures[8] }, cloud: { value: textures[12] }, blue: skyPower, sun },
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader: `varying vec3 dir;uniform sampler2D cloud,cover;uniform float blue,sun;
 void main(){vec3 d=normalize(dir);float az=atan(d.x,-d.z);
 vec3 tex=texture2D(cloud,vec2(az*.159+.52,clamp(.512+asin(d.y)*.42,.52,.97))).rgb;
 float hill=.018+.017*sin(az*4.+1.22)+.032*sin(az*7.+3.)+.008*cos(az*17.)+.003*sin(az*58.)+.001*cos(az*137.)+.00045*sin(az*432.);
 vec3 sky=mix(vec3(.103,.219,.41),vec3(.007,.024,.066),smoothstep(.0,.68,d.y))*(tex.b*.34+tex.r*.94);
 float farHill=.038+.021*sin(az*5.3+2.3)+.031*cos(az*9.4)+.009*cos(az*25.);
 if(d.y<farHill)sky=mix(vec3(.065,.13,.235),vec3(.116,.198,.317),clamp((farHill-d.y)*5.,0.,1.));
 if(d.y<hill)sky=mix(vec3(.019,.034,.061),vec3(.024,.042,.073),clamp((hill-d.y)*6.,0.,1.));
 sky+=vec3(.014,.024,.041)*exp(-abs(d.y+.034)*27.);if(d.y<-.133){
 vec2 water=vec2(az*90.,d.y*670.);
 float ripple=fract(sin(dot(floor(water),vec2(12.9898,78.233)))*43758.5453);
 sky=vec3(.023,.065,.135)*(.85+.23*ripple);
 }
 vec2 rid=vec2(az*480.,(d.y-hill*.76)*1170.);
 float lum=fract(sin(dot(floor(rid),vec2(15.731,47.73)))*7525.384);
 if(d.y<hill-.021&&d.y>-.095&&lum>.996&&d.y<-.037+.012*cos(az*41.))sky+=vec3(1.,.51,.16)*.34;
 if(d.y<-.136&&d.y>-.145&&lum>.998)sky+=vec3(.3,.55,.48);
 float cloud=texture2D(cover,vec2(az*.45+.33,.516+asin(d.y)*.83)).r;
 float mist=exp(-abs(d.y-.068-cloud*.05)*15.)*.43;
 sky=mix(sky,vec3(.061,.103,.17),mist);
 if(d.y>max(hill,farHill))sky=mix(vec3(.077,.188,.354),vec3(.018,.089,.223),d.y*1.13)*(.54+tex.r*.44);
 sky*=.76+.18*tex.r+.16*cloud;
 float steam=texture2D(cover,vec2(.61*az+.8,d.y*1.26+.26)).g;
 float bank=exp(-abs(d.y-hill+.018)*15.)*smoothstep(.16,.84,steam)*.58;
 sky=mix(sky,vec3(.071,.136,.221),bank);
 gl_FragColor=vec4(mix(sky*blue, d.y>max(hill,farHill)?vec3(1.44,1.48,1.52):sky*4.7+.28,sun),0.);}`,
  })
  let a = new T.Mesh(geom, material)
  a.renderOrder = -9
  a.frustumCulled = false
  scene.add(a)
}
function drizzle() {
  let geo = new T.BufferGeometry(),
    vs = [],
    uv = []
  for (let i = 0; i < 4100; i++) {
    let x = r(-10, 10),
      y = r(0, 13),
      z = r(-10, 10),
      q = r(0.06, 0.22)
    vs.push(x, y, z, x, y, z)
    uv.push(0, q, 1, q)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  let m = new T.ShaderMaterial({
    uniforms: { t: time, wet: rain },
    vertexShader: `
 uniform float t,wet;varying float v;void main(){
 vec3 p=position;
 p.x+=sin(t*.65+p.z*.22)*.28-t*.21;
 p.y-=t*(5.+uv.y*14.);
 vec3 d=mod(p-cameraPosition,vec3(20.,13.,20.))-vec3(10.,6.5,10.);
 d+=uv.x*vec3(.014,-uv.y,.003);v=wet*(.038+uv.y*.24)*smoothstep(.45,2.,length(d))*(1.-smoothstep(6.,10.,length(d)))*(.1+uv.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d,1.);
 }`,
    fragmentShader: `varying float v;void main(){gl_FragColor=vec4(vec3(.67,.79,1.)*v,1.);}`,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  let ls = new T.LineSegments(geo, m)
  ls.frustumCulled = false
  scene.add(ls)
}

function patina() {
  let old = seed
  // Wood and stone supports beneath the terraces.
  frontage(28.1, 1, 4.52, () => {
    box(0, -0.27, 0.58, 15.58, 0.28, 1.98, 0x45392c, 3, 0.49)
    box(0, -2.38, 0.27, 15.62, 4.02, 1.46, 0x7e8071, 11, 0.6)
    for (let x of [-6.68, -5.1, -3.45, -1.84, -0.77, 0.45]) plant(x, 0.17, 1.62, 1.51, true)
    for (let i = -2; i <= 2; i++) {
      let x = i * 3
      box(x, -0.81, 1.3, 0.18, 1.55, 0.21, 0x413030, 3, 0.38)
      for (let y of [3.25, 6.61, 9.97])
        rod([x - 1.37, y - 0.22, 0.69], [x - 1.37, y - 1.04, 0.074], 0.086, 0x341b16, 0.21, 0, true)
    }
    // Tile ridge, loft, arched upper windows on the hillside.
    group(7.46, 10.29, -4.02, 0, () => {
      box(0, 1.93, -5.17, 13.21, 4.4, 9.8, 0xc5c1ac, 8, 0.2)
      for (let i = -3; i <= 3; i++) {
        let x = i * 1.81
        box(x, 1.74, -0.242, 1.46, 1.69, 0.14, 0x2c3338, 3)
        for (let j = 0; j < 13; j++) {
          let a = (pi * j) / 13,
            b = (pi * (j + 1)) / 13
          rod(
            [x + 0.77 * cos(a), 2.63 + 0.77 * sin(a), -0.16],
            [x + 0.77 * cos(b), 2.63 + 0.77 * sin(b), -0.16],
            0.103,
            0x4c3d35,
            0.2,
            0,
            true,
          )
        }
        emit(cyl, x, 2.61, -0.24, 1.44, 0.13, 1.44, 0x313339, 0, 0.11, 0, turn(pi * 0.5, 0, 0))
        box(x, 2.22, -0.12, 0.049, 2.36, 0.058, iron)
      }
      rail(0, 0.51, 0.46, 13.22)
      gable(13.88, 4.19, 0.32, 2.64)
    })
    for (let i = -1; i <= 1; i++) {
      pole(7.35 + i * 0.128, 4.49, 0.59, 0.067, 10.64, i ? iron : bronze)
    }
    for (let i = 0; i < 32; i++) {
      let x = r(-7.42, 7.42)
      if (x > 2 && x < 5) continue
      for (let j = 0; j < 9; j++) {
        let y = r(0.06, 0.39)
        emit(
          leafGeo,
          x + r(-0.23, 0.23),
          y,
          1.39 + r(0, 0.31),
          0.16,
          0.06,
          0.21,
          pick([0x294e29, 0x658335, 0x253d2a]),
          0,
          0.32,
          0,
          turn(r(0, 2), r(0, 3), 1),
        )
      }
    }
  })
  for (let [d, s, w, offset, k] of [
    [5.82, -1, 5.5, 2.24, 0],
    [6.5, 1, 5, 2.6, 1],
    [12.39, 1, 6, 2.1, 2],
    [19.96, -1, 5.6, 3.21, 3],
    [26, -1, 5.97, 3.87, 4],
    [34.52, -1, 5.23, 3.51, 5],
    [40.03, 1, 6, 3.11, 6],
    [40, -1, 4, 3.34, 7],
    [47.53, -1, 5, 2.37, 8],
    [53.85, 1, 4.53, 2.56, 9],
    [60.6, 1, 5.66, 2.2, 10],
    [63, -1, 4, 2.38, 11],
    [68.3, 1, 5.72, 2.28, 12],
  ]) {
    frontage(d, s, offset, () => {
      if (s === -1 && d > 17 && d < 37) return
      let x = w * 0.41
      for (let j = 0; j < 3; j++) {
        let c = j === 0 ? 0x353333 : j === 1 ? 0x645749 : 0x948a78
        rod([x + j * 0.097, -1.18, 0.29], [x + j * 0.097, 4.11, 0.29], 0.055, c)
        rod([x + j * 0.097, 4.11, 0.29], [x + j * 0.14, 4.26, 0.05], 0.052, c)
        cable([x + j * 0.097, 4.11, 0.31], [x - 2.54, 3.7 + j * 0.224, 0.52], 0.42 - j * 0.07, 0.019)
      }
      box(x, 1.06, 0.322, 0.41, 0.61, 0.23, 0x5e675e, 7, 0.52)
      box(x, 1.19, 0.456, 0.282, 0.221, 0.08, 0x252827)
      sign(x, 1.179, 0.5, 0.198, 0.061, '00139', '#9d9779', '#332919', 0.61, false, '', 2)
      for (let a of [-0.089, 0.089])
        cable([x + a, 0.827, 0.32], [x + a * 1.81, 0.91, 0.162], 0.65, 0.027, black)
      if (k % 2 === 0) {
        sign(
          -w * 0.41,
          1.98,
          0.37,
          0.322,
          0.183,
          String(23 + 2 * k),
          '#eee5cb',
          '#156659',
          0.48,
          false,
          '',
          2,
        )
        box(-0.02, 1.17, 0.328, 0.54, 0.74, 0.067, 0x573829, 3, 0.22)
        sign(-0.02, 1.17, 0.372, 0.48, 0.66, k % 4 ? '春茶' : '山茶', '#64190e', '#ddb989', 0.35)
        for (let j = 0; j < 4; j++) {
          let z = 0.53 + j * 0.037
          box(x - 0.183, 0.32 + j * 0.09, z, 0.603, 0.068, 0.41, 0x503021, 3)
        }
      }
      if (k === 3 || k === 5 || k === 7 || k === 9) {
        // ceramic planters, piled leaves on the retaining wall and a cool bulkhead lamp
        box(0, -0.56, 0.832, w, 1.21, 0.466, 0x777162, 11, 0.51, 0, 1.87)
        for (let i = 0; i < 4; i++) {
          plant(-w * 0.29 + i * 0.53, 0.055, 0.75, r(0.64, 1.33))
          plant(-w * 0.32 + i * 0.53, 0.071, 1.12, r(0.83, 1.68), true)
        }
        box(-0.34, 2.57, 0.31, 1.93, 0.118, 0.24, iron, 7, 0.39)
        rod([-1.23, 2.51, 0.453], [0.52, 2.51, 0.453], 0.046, 0xc7f2ff, 0, 4.7)
        light(-0.44, 2.27, 0.88, 0xb5edff, 2.37, 4.6)
      }
      if (k === 2 || k === 10) {
        box(-1.32, 0.925, 0.34, 1.03, 1.833, 0.19, 0x48514e, 7, 0.39)
        for (let j of [-0.28, 0, 0.28])
          sign(
            -1.32 + j,
            1.03,
            0.451,
            0.25,
            1.39,
            j === 0 ? '高山烏龍茶' : j < 0 ? '手工芋圓' : '冷泡東方美人',
            '#402918',
            '#e9cca0',
            0.54,
          )
      }
      if (k === 8 || k === 1 || k === 6) {
        box(0.23, 0.71, 0.59, 1.34, 1.45, 0.63, 0x62341c, 9, 0.37)
        box(0.23, 1.47, 0.6, 1.44, 0.063, 0.75, 0x785231, 3, 0.46)
        for (let j = 0; j < 5; j++) pole(j * 0.22 - 0.28, 1.58, 0.56, 0.15, 0.16, 0x879697, 0, 0.56)
      }
    })
  }
  // little guide plates and the old cross street
  for (let [d, side, text] of [
    [4.56, -1, '豎崎路'],
    [72.74, 1, '基山街'],
  ]) {
    local(d, side * 1.66, 0, () => {
      pole(0, 1.31, 0, 0.053, 2.64, iron)
      group(0, 2.34, 0, pi, () => board(0, 0, 0, 0.887, 0.31, text, '#fff7d7', '#136453', 0.77, 'JIUFEN'))
    })
  }
  // anchor every lantern cable to timber or a vertical arm
  for (let s of [1, -1])
    for (let d of [1, 10.8, 18, 26.4, 34, 42, 49.5, 57.6, 65, 73]) {
      let x = (width(d) + 0.18) * s,
        y = 3.64
      rod(pos(d, x, 0), pos(d, x, y), 0.037, 0x3d3d38)
      rod(pos(d, x, y), pos(d, s * 3.2, y + 0.24), 0.032, 0x333333)
      rod(pos(d, x, y), pos(d, s * (width(d) - 0.28), y), 0.037)
      rod(pos(d, s * (width(d) - 0.28), y), pos(d, s * (width(d) - 0.28), 2.57), 0.018)
    }
  for (let d of [18.1, 32.47, 51.44, 58.33]) {
    let x = width(d) + 0.33
    local(d, -x, 0, () => {
      pole(0, 1.34, 0, 0.072, 2.68, iron)
      pole(0, 2.56, 0, 0.241, 0.48, 0xffdc9d, 0, 0.13, 2.8)
      pole(0, 2.84, 0, 0.35, 0.083, black)
      pole(0, 2.28, 0, 0.29, 0.11, iron)
      for (let j = 0; j < 6; j++)
        pole(0.125 * cos((j * pi) / 3), 2.56, 0.125 * sin((j * pi) / 3), 0.015, 0.52, black)
      light(0, 2.31, 0.03, 0xffd494, 2.2, 4.94)
    })
  }
  seed = old
}

function tulip(x, y, z, sz, col) {
  pole(x, y + 0.11 * sz, z, 0.27 * sz, 0.224 * sz, 0x462d23, 7, 0.33)
  for (let j = 0; j < 34; j++) {
    let a = r(-pi, pi),
      p = r(0.012, 0.51) * sz,
      u = x + p * cos(a),
      v = y + r(0.23, 0.78) * sz,
      w = z + p * sin(a)
    rod([x, y + 0.2 * sz, z], [u, v, w], 0.006 * sz, 0x374523, 0.16)
    emit(
      leafGeo,
      u,
      v,
      w,
      r(0.04, 0.151) * sz,
      0.017 * sz,
      r(0.065, 0.237) * sz,
      col || pick([0x88973b, 0x8b9c4c, 0x387038, 0x537a33, 0x214221]),
      0,
      0.68,
      0,
      turn(r(-1.1, 0.83), a, r(-1, 1)),
    )
  }
}
function hipped(x, y, z, w, d, angleY = 0, tilt = 0.29) {
  group(x, y, z, angleY, () => {
    let H = (tilt * d) / 2,
      K = min(w * 0.375, d * 0.46),
      points = [
        [-w / 2, 0, -d / 2],
        [w / 2, 0, -d / 2],
        [w / 2, 0, d / 2],
        [-w / 2, 0, d / 2],
        [-w / 2 + K, H, 0],
        [w / 2 - K, H, 0],
      ]
    function panel(verts) {
      let off = verts.map((i) => points[i]),
        g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(off.flat(), 3))
      g.setAttribute(
        'uv',
        new T.Float32BufferAttribute(
          off.flatMap(([x, y, z]) => [x / 2.4, z / 2.4]),
          2,
        ),
      )
      g.setIndex(verts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3])
      g.computeVertexNormals()
      emit(g, 0, 0, 0, 1, 1, 1, 0x60646a, 7, 0.48, 0, null, 1)
    }
    panel([0, 4, 5, 1])
    panel([2, 5, 4, 3])
    panel([3, 4, 0])
    panel([1, 5, 2])
    for (let [a, b] of [
      [0, 4],
      [3, 4],
      [1, 5],
      [2, 5],
      [4, 5],
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ])
      rod(points[a], points[b], 0.107, 0x434248, 0.56, 0, true)
    for (let u = 0; u < w; u += 0.61) {
      let X = u - w / 2,
        t = min(1, u / K, (w - u) / K)
      for (let f of [1, -1])
        rod(
          [X, 0.018, (f * d) / 2],
          [X, t * H + 0.017, (f * (1 - t) * d) / 2],
          0.028,
          0x393b3a,
          0.34,
          0,
          true,
        )
    }
    box(0, -0.16, 0, w, 0.29, d, 0x403e38, 9, 0.36)
  })
}
function tearoom(x, y, level, j) {
  group(x, y, 0, 0, () => {
    let upper = level === 2,
      lit = level !== 0 || j > 0
    let bright = upper ? r(0.61, 1.37) : level === 1 ? r(0.15, 0.85) : r(0.09, 0.31)
    box(0, 1.59, -3.59, 3, 3.21, 0.15, 0xf1b46c, 8, 0.06, bright * 0.54)
    box(0, 2.96, -1.69, 3, 0.13, 3.55, 0xecc289, 8, 0.03, bright * 1.64)
    for (let x of [-1.38, 1.39]) box(x, 1.53, -1.64, 0.14, 3.21, 0.14, umber, 3, 0.27)
    for (let k = 0; k < 4; k++) {
      let a = k * 0.688 - 1.05
      box(
        a,
        1.74,
        -3.42,
        0.629,
        r(1.21, 1.94),
        0.08,
        pick([0xe4b275, 0xb89b67, 0xffdb89, 0x884327]),
        8,
        0.1,
        bright * r(0.15, 1.52),
      )
      if (r() < 0.61) box(a, 1.89, -3.31, 0.45, 0.69, 0.04, 0x613f20, 3, 0.16, 0.06)
    }
    for (let j = -1; j <= 1; j++) {
      let x = j * 0.89 + r(-0.1, 0.12),
        z = r(-2.9, -0.48)
      let bulb = r(1.91, 2.76)
      rod([x, 2.94, z], [x, bulb, z], 0.014, iron)
      emit(cone, x, bulb, z, 0.217, 0.15, 0.22, 0xffcf8d, 0, 0, r(0.21, 2.43))
      ball(x, bulb - 0.103, z, 0.131, 0.14, 0.12, 0xffe1a7, 0, 0, r(3.1, 8.91))
      if (j === 0) light(x, bulb - 0.16, z, 0xffc176, upper ? 7.42 : 3.18, 4.1)
    }
    for (let a of [-0.72, 0.71]) {
      let py = r(0.94, 1.141)
      pole(a, py, -1.36, 1.14, 0.071, 0x673b20, 9, 0.41)
      for (let k = 0; k < 4; k++) {
        let u = r(-0.35, 0.35),
          v = r(-0.27, 0.27)
        pole(a + u, py + 0.06, -1.37 + v, 0.16, 0.018, 0xe0cd9f, 0, 0.63)
        emit(cone, a + u, py + 0.101, -1.37 + v, 0.11, 0.082, 0.11, 0xc9bba2, 0, 0.72)
      }
      for (let k of [-1, 1]) {
        let u = a + k * 0.52
        box(u, py + 0.04, -0.75, 0.381, 0.067, 0.132, 0x452712, 3, 0.49)
        for (let c of [-1, 1]) box(u + c * 0.17, py - 0.15, -0.713, 0.043, 0.84, 0.05, 0x40261d, 3, 0.53)
        box(u, py + 0.27, -0.713, 0.38, 0.078, 0.063, 0x4e3017, 3, 0.43)
      }
    }
    if (!upper && j === 1)
      for (let k = 0; k < 9; k++) {
        box(
          -1.13 + k * 0.13,
          1.65,
          -0.55,
          0.093,
          r(0.32, 0.52),
          0.23,
          pick([0x83301e, 0x775734, 0x4b372a, 0xa07139]),
          0,
          0.13,
        )
      }
    box(0, 0.374, -0.04, 3, 0.744, 0.28, 0x44251a, 3, 0.26)
    box(0, 2.878, -0.04, 3, 0.46, 0.39, 0x41291c, 3, 0.32)
    for (let a of [-1.49, 1.49]) box(a, 1.57, 0.05, 0.137, 3.16, 0.24, 0x2a1912, 3, 0.36)
    for (let k = 0; k < 7; k++) {
      let x = (k - 3) * 0.452
      if (!(((level === 1 && j === 1) || level === 0) && k > 1 && k < 5))
        box(x, 1.737, 0.018, 0.036, 1.927, 0.067, 0x3b2519, 9, 0.38)
      if (upper || level === 1)
        for (let i of [-0.12, 0.12]) box(x + i, 2.49, 0.02, 0.018, 0.271, 0.037, 0x3f261a, 3)
    }
    for (let h of [0.771, 2.37, 2.666]) box(0, h, 0.047, 2.94, 0.047, 0.069, 0x4c2b19, 3, 0.38)
    if (upper && j <= -1) {
      emit(plane, 0, 1.72, 0.227, 2.94, 1.86, 1, 0xfcd59c, 14, 0.21, 0.03)
      box(0, 0.803, 0.23, 2.95, 0.074, 0.13, 0x41332a, 3)
      for (let i of [-1, 1]) box(i * 1.4, 1.74, 0.247, 0.025, 1.86, 0.037, 0x6c522d)
    }
    if (level !== 0) {
      rail(0, 0.11, 0.341, 2.98, 0.728, 0x342621)
      box(0, 0.401, 0.312, 3, 0.314, 0.09, 0x443524, 9, 0.21)
      for (let m = -1; m <= 1; m++) {
        let ax = m * 0.967
        for (let g = 0; g < 7; g++) {
          let dep = 0.54 * (1 - abs(g - 3) / 3.7)
          let x = ax + (g - 3) * 0.125
          rod([x, 0.76, 0.414], [x, 0.76 - dep, 0.414], 0.008, iron)
          for (let k = 0; k < 6; k++)
            ball(
              x + r(-0.052, 0.052),
              0.76 - r(0, dep),
              0.443,
              0.017,
              0.019,
              0.017,
              0xffd28c,
              0,
              0,
              r(1.37, 6),
            )
        }
      }
    }
  })
}
function teaHouse() {
  let old = seed
  frontage(28.1, 1, 4.52, () => {
    box(0, 0.36, -6.36, 15.15, 19.25, 5.44, 0x492b1d, 3, 0.35)
    for (let f = 0; f < 3; f++) {
      let y = f * 3.36 - 0.18
      box(0, y, -1.66, 15.3, 0.21, 4.24, 0x603624, 9, 0.21)
      for (let j = -2; j <= 2; j++) tearoom(j * 3, y, f, j)
      gable(15.62, y + 3.37, 0.32, f === 2 ? 2.76 : 1.49)
      let z = f === 2 ? 1.576 : 1.029
      for (let i = 0; i < 19; i++) {
        let X = (i - 9) * 0.809,
          v = y + 2.84 + r(-0.048, 0.048) - (f === 2 ? 0.19 : 0)
        rod([X, y + 3.17, z], [X, v, z], 0.014)
        lantern(X, v, z, r(0.275, 0.346), i % 4 ? 0 : 0.74, '', r(0.65, 0.93))
      }
    }
    // Two setback galleries. Their timber piers continue to the lower landing.
    group(-12.58, -1.54, 0.014, 0.053, () => {
      box(0, 0.91, -3.86, 9.79, 14.2, 4.64, 0x523225, 9, 0.28)
      for (let j = 0; j < 3; j++) {
        let y = j * 3.13
        box(0, y + 0.03, 0.029, 10.19, 0.22, 3.79, 0x483730, 7, 0.32)
        rail(0, y + 0.145, 1.75, 10.23, 0.91)
        gable(10.63, y + 3.21, 0.31, 3.38, false)
        for (let k = 0; k < 5; k++) {
          let a = k * 1.99 - 3.88
          box(a, y + 1.57, 1.51, 0.076, 3.14, 0.088, iron)
          room(a, y + 0.64, -0.49, 1.61, 2.22, k % 3)
          light(a, y + 2.39, 0.876, 0xffc386, 5.83, 4)
          pole(a, y + 2.53, 1.29, 0.153, 0.136, 0xffd999, 0, 0, r(2, 6))
          if (j) emit(plane, a, y + 1.891, 1.679, 1.73, 2.04, 1, white, 14, 0.36, 0.24)
        }
        for (let i = 0; i < 14; i++)
          lantern(i * 0.74 - 4.75, y + 2.745, 1.928, 0.263, i % 3 ? 0 : 1.11, '', 0.74)
      }
    })
    group(-9.42, 6.11, 2.19, 0.66, () => {
      rod([0, 1.58, -2.24], [0, 1.56, 0.42], 0.077)
      for (let x of [-0.32, 0.32]) rod([x, 1.55, 0], [x, 0.5, 0], 0.026)
      board(0, 0, 0, 0.969, 1.083, '茶樓', '#391904', '#ff9421', 2.22)
      light(0, -0.11, 0.34, 0xffba66, 1.28, 3)
    })
    for (let i = 0; i < 5; i++) cable([-8.04, 5.78, 1.05], [-7, 8.64, 0.58], 0.72 + i * 0.09, 0.02)
    for (let x of [-6.8, -4.1, -1.23, 0.12, 3.92, 5.55]) {
      for (let j = 0; j < 3; j++) tulip(x + r(-0.39, 0.41), 0, 1.42, r(0.64, 1.79))
    }
    group(6.44, 4.94, 2.04, 0.08, () => {
      rod([0, 1.506, -2.08], [0, 1.504, 0.71], 0.047)
      rod([0, 1.503, 0.36], [0, 2.12, -1.68], 0.036)
      group(0, 0, 0, -pi / 2, () =>
        board(0, 0, 0, 0.85, 2.95, '阿妹茶樓', '#ffedce', '#17161c', 0.79, 'あめおちゃ', 1),
      )
    })
    for (let i = 0; i < 5; i++) {
      let X = -7.21 + i * 1.6
      rod([X, -3.34, 1.84], [X, 1.42, 1.84], 0.08, umber, 0.25, 0, true)
      box(X, -0.16, 1.84, 1.63, 0.143, 0.41, 0x58432c, 9, 0.42)
      tulip(X, 0.16, 1.91, 1.25)
      lantern(X, -0.52, 2.03, 0.33, i % 2 ? 0.5 : 0)
    }
    // The old west roof slopes away from the restaurant.
    group(-6.84, -0.21, 11.68, 0.204, () => {
      box(0, 0.516, 0, 10.67, 2.24, 6.74, 0x423b32, 9, 0.32)
      hipped(0, 1.76, 0, 10.98, 7.11, 0, 0.29)
      for (let i = 0; i < 5; i++) {
        let u = -4.224 + i * 2.036
        group(u, -0.411, 3.411, 0, () => {
          room(0, 0.023, 0.01, 1.85, 1.56, i === 1)
        })
      }
      group(5.36, 0.06, 0, pi / 2, () => {
        for (let i of [-2.2, 0, 2.2]) {
          room(i, -0.417, 0, 1.56, 1.56, 0)
          for (let j of [-0.77, 0.77]) box(i + j, 0.339, 0.099, 0.059, 1.57, 0.093, 0xb5b4a6, 9, 0.37, 0.09)
          for (let j of [-0.4, 0.32, 1.1]) box(i, j, 0.099, 1.61, 0.053, 0.083, 0xb5b4a6, 9, 0.37, 0.09)
        }
      })
      box(4.621, -2.691, 0.019, 1.325, 4.308, 6.678, 0x372923, 9, 0.39)
      for (let x of [3.93, 4.96]) box(x, -0.76, 0.019, 0.154, 0.429, 6.8, 0x52382a, 3)
      for (let j = 0; j < 32; j++) box(5.295, -0.825 - j * 0.121, 0.08, 0.067, 0.103, 6.63, 0x413630, 9, 0.22)
      light(5.813, -0.43, 2.08, 0xffb167, 1.355, 3.01)
      for (let k = 0; k < 7; k++)
        rod([k * 0.794 - 0.1, 1.73, 3.62], [k * 0.794 - 0.1, 1.74, -3.42], 0.032, iron)
    })
    group(-13, -2.43, 12.43, -0.09, () => {
      box(0, -1.64, 0, 7.8, 6.78, 5.77, 0x553c2d, 9, 0.3)
      hipped(0, 1.86, 0, 8.11, 6.51)

      for (let q of [0.2, 1.12]) rod([-3.8, q, 2.96], [3.8, q, 2.96], 0.047, 0xffde92, 0, 3)
    })
    for (let i = 0; i < 27; i++) tulip(r(1.95, 6.1), r(0.44, 1.27), r(7.52, 9.31), r(0.98, 2.01))
  })
  seed = old
}
function polish() {
  let old = seed
  seed = 94627
  // Umbrellas left open to dry on the tea terrace.
  for (let [d, x, h, radius, c] of [
    [26.36, -2.21, 1.76, 0.59, 0x8a2530],
    [27.81, -2.37, 2.05, 0.673, 0x666368],
    [30.1, -2.364, 2.09, 0.607, 0x7d563e],
    [34.2, -2.42, 1.86, 0.589, 0x35373c],
  ]) {
    local(d, x, 0, () => {
      pole(0, h * 0.51, 0, 0.027, h * 1.04, iron, 0, 0.7)
      pole(0, 0.058, 0, 0.439, 0.121, 0x514238, 2, 0.53)
      for (let k = 0; k < 8; k++) {
        let p = (u, t) => [
          radius * t * cos((u * pi) / 4),
          h - radius * (t * t * 0.486 + (u % 1 === 0 ? 0.087 : 0) * t),
          radius * t * sin((u * pi) / 4),
        ]
        let g = new T.BufferGeometry(),
          pts = [
            [k, 0],
            [k, 0.56],
            [k + 0.5, 0.56],
            [k + 1, 0.56],
            [k, 1],
            [k + 0.5, 1],
            [k + 1, 1],
          ]
        g.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            pts.flatMap((a) => p(...a)),
            3,
          ),
        )
        g.setAttribute(
          'uv',
          new T.Float32BufferAttribute(
            pts.flatMap(([a, t]) => [a - k, t]),
            2,
          ),
        )
        g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 4, 2, 5, 2, 3, 5, 5, 3, 6])
        g.computeVertexNormals()
        emit(g, 0, 0, 0, 1, 1, 1, c, 0, 0.81, 0.043)
        rod(p(k, 0), p(k, 0.56), 0.01, iron)
        rod(p(k, 0.56), p(k, 1), 0.009, iron)
      }
    })
  }
  for (let j of [-1, 1]) {
    let x = 1.074 * j
    local(6.14, x, 0, () => {
      box(j * 0.14, -0.64, 0.02, 0.251, 1.302, 1.45, 0x484437, 6, 0.56)
    })
  }
  frontage(28.1, 1, 4.52, () => {
    for (let k = 0; k < 5; k++) {
      let x = -7.28 + k * 2.011
      box(x, -5.06, 11.21, 0.341, 6.04, 0.285, 0x372a1c, 9)
    }
    light(-7.62, 5.42, 2.47, 0xffc887, 11.82, 5.1)
    light(-10.04, 3.09, 1.53, 0xffb35e, 7.66, 5.23)
  })
  seed = 94627
  // Uneven stone walls and the long parapet under the balconies.
  for (let side of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      let d = 37.8 + i * 0.389,
        w = side < 0 ? 1.22 : 1.32
      local(d, side * w, 0, () => {
        box(side * 0.317, -0.754, 0, 0.633, 1.77, 0.438, 0x6b6c58, 11, 0.72, 0, 1.5)
        if (side > 0) {
          for (let j = 0; j < 3; j++)
            box(
              0.277 + r(-0.03, 0.03),
              j * 0.261 + 0.076,
              0,
              0.56,
              0.255,
              0.414,
              pick([0x70795b, 0x5c604a, 0x62695d]),
              6,
              0.57,
              0,
              1.2,
              0.43,
            )
          if (i % 3 === 1) plant(0.118, 0.78, 0.02, r(0.29, 0.83), true)
        } else box(-0.123, 0.156, 0, 0.29, 0.142, 0.403, 0x555854, 2, 0.78)
      })
    }
  }
  frontage(42.01, -1, 1.21, () => {
    box(0, -0.16, -0.99, 5.82, 0.27, 2.09, 0x71675f, 2, 0.67)
    rail(0, 0.017, 0.038, 5.86, 0.903, 0x272628)
    for (let s of [-2.86, 0, 2.86]) box(s, -0.316, 0, 0.09, 2.57, 0.09, iron, 7)
    box(-2.71, 2.56, -0.48, 0.21, 4.72, 0.775, 0x534937, 5, 0.49)
    for (let i = -2; i < 3; i++) tulip(i * 1.1, 0.02, -0.27, r(0.32, 1.12))
  })
  frontage(43.77, 1, 1.72, () => {
    gable(3.71, 3.549, 0.18, 1.474)
    for (let a of [-1.72, 1.72]) {
      box(a, 1.86, -0.34, 0.14, 3.693, 0.16, 0x39281f, 9)
      rod([a, 2.52, -0.29], [a, 3.28, 0.81], 0.065)
    }
    for (let i = 0; i < 11; i++)
      box(-1.68 + i * 0.324, 1.696, -0.48, 0.304, 3.411, 0.082, i % 2 ? 0x544137 : 0x654629, 9, 0.5)
    for (let j = 0; j < 3; j++) box(-0.09, j * 0.94 + 0.804, -0.39, 3.518, 0.093, 0.099, 0x32221e, 3)
    cable([-1.69, 3.34, 0.78], [1.71, 3.371, 0.79], 0.215, 0.015)
  })
  local(31.17, -1.675, 0, () => {
    pole(0, 1.52, 0, 0.091, 3.62, iron)
    rod([-0.76, 3.22, 0], [0.57, 3.22, 0], 0.046)
    for (let x of [-0.254, 0.254]) rod([x, 3.22, 0], [x, 2.14, 0], 0.021)
    board(0, 1.411, 0.107, 0.647, 1.479, '茶酒館', '#ffe7b2', '#971316', 0.76)
    box(0, 0.171, 0, 0.82, 0.463, 0.71, 0x64594a, 6, 0.73)
    tulip(-0.27, 0.417, 0, 0.79)
  })
  // Roof supports, ochre plaster, herb pots, window grille, folded canvas.
  frontage(6.58, 1, 1.59, () => {
    box(0, 3.51, -0.58, 5.11, 0.287, 1.38, 0x948876, 2, 0.43)
    rail(0, 3.693, 0.049, 5.041, 0.9, 0x756c5a)
    for (let j = 0; j < 12; j++) {
      let a = -2.32 + j * 0.41
      box(a, 4.131, 0.045, 0.094, 0.94, 0.109, 0xb9b19e, 2, 0.32)
      if (j > 4) plant(a, 3.89, 0.134, r(0.38, 1.08), true)
    }
    box(0, 4.63, 0.038, 5.11, 0.123, 0.14, 0xb1ad9c, 2, 0.42)
    for (let u of [-2.22, 1.32]) {
      box(u, 1.569, -0.298, 0.244, 3.31, 0.342, 0x803f2f, 4)
      rod([u, 0.6, -0.114], [u, 3.424, -0.114], 0.064, 0x807764, 0.36)
      rod([u, 2.451, -0.155], [u, 3.32, 0.022], 0.047)
    }
    for (let i = 0; i < 6; i++) tulip(-0.601 + i * 0.39, 0.042, 0.028, r(0.63, 1.32))
    group(0.48, 1.689, 0.27, pi / 2, () => board(0, 0, 0, 0.306, 0.712, '挽面', '#a22919', '#e1dac5', 0.37))
  })
  frontage(6.71, -1, 1.58, () => {
    box(0, 1.72, -0.571, 4.55, 3.71, 0.18, 0x543a29, 9, 0.26)
    for (let j = 0; j < 14; j++)
      box(0, 0.051 + j * 0.252, -0.412, 4.56, 0.239, 0.14, j % 2 ? 0x573e30 : 0x65412c, 9, 0.44)
    for (let x of [-1.66, 1.57]) box(x, 1.723, -0.268, 0.116, 3.62, 0.11, 0x3a2821, 3, 0.49)
    box(0, 3.71, -0.37, 5.57, 0.191, 1.441, 0x44271e, 9, 0.36)
    rail(0, 3.791, 0.341, 5.521, 0.732, umber)
    group(0.146, 0.97, 0.129, -pi / 2, () => {
      board(0, 0, 0, 0.331, 1.792, '乾坤農場', '#42260e', '#eac62f', 0.45)
      sign(0, 0.718, 0.065, 0.33, 0.369, '山', '#9e1211', '#eeeadc', 0.54, false, '', 2)
    })
    for (let j = 0; j < 7; j++)
      box(-0.213, 0.12 + j * 0.112, 0.098, 0.543, 0.084, 0.459, j % 2 ? 0xa6743f : 0x885426, 9, 0.27)
  })
  // Cables disappearing behind eaves, a low bulkhead light and a rain gutter.
  for (let i = 0; i < 2; i++)
    cable(pos(45.12, -1.93, 3.17 + i * 0.14), pos(38.7, 2.67, 4.13 + i * 0.82), 0.871 + i * 0.11, 0.011)
  local(38.01, -1.27, 0, () => {
    pole(0, 0.707, 0, 0.081, 1.45, iron)
    pole(0, 1.487, 0, 0.161, 0.306, 0xffc476, 0, 0.32, 2.65)
    for (let y of [1.331, 1.647]) pole(0, y, 0, 0.231, 0.048, iron)
    light(0.17, 1.476, 0, 0xffc468, 1.01, 3.51)
  })
  frontage(28.1, 1, 4.52, () => {
    // Rear wing divided by rain-stained glazing; roof tanks in the gap.
    for (let i = 0; i < 3; i++) {
      pole(-6.63 + i * 1.38, 10.32, -2.03, 1.17, 1.031, 0x889195, 7, 0.81)
      for (let j = 0; j < 4; j++) pole(-6.63 + i * 1.38, 9.9 + j * 0.28, -2.03, 1.201, 0.035, iron, 0, 0.78)
    }
    for (let x of [-6.13, -5.04, -3.84, -2.638]) {
      emit(plane, x, 8.19, 0.633, 1.196, 2.26, 1, white, 14, 0.29, 0.037)
      rod([x + 0.59, 7.09, 0.647], [x + 0.59, 9.31, 0.647], 0.029, iron)
    }
    for (let x of [-5.48, -4.087, -2.619, -1.176, 0.337, 1.67, 3.188, 4.586]) {
      for (let j = 0; j < 3; j++) {
        let p = j * 3.36
        rod([x, p + 0.41, -0.731], [x, p + 2.664, -0.73], 0.028, 0x795131)
        for (let y of [1.37, 2.19]) box(x, p + y, -0.719, 1.27, 0.042, 0.093, 0x573627, 3)
      }
    }
    for (let i = 0; i < 12; i++) {
      let X = -7.77 + i * 1.343
      if (i % 3) plant(X, 0.937, 1.26, 0.97, true)
      if (i === 5 || i === 10) {
        box(X, 1.648, 0.771, 1.12, 1.237, 0.087, 0xbb6825, 9, 0.31)
        sign(X, 1.648, 0.834, 1.06, 1.168, '茶', '#ffcf76', '#741e0e', 1.37, false)
      }
    }
    group(2.67, 0, 2.236, 0, () => {
      pole(0, 2.819, 0, 0.073, 5.638, 0x3a3937, 0, 0.64)
      for (let s of [-1, 1]) {
        rod([0, 5.31, 0], [s * 0.513, 5.583, 0.037], 0.049)
        ball(s * 0.515, 5.584, 0.032, 0.211, 0.173, 0.206, 0xffde98, 0, 0.41, 10.21)
      }
      light(0, 5.572, 0.16, 0xffcd7f, 7.1, 5.37)
    })
    // Lower terrace foliage and the eaves beneath the lookout.
    for (let j = 0; j < 15; j++) {
      let x = -3.04 + j * 0.493
      box(x, -1.1, 6.231, 0.57, 1.776, 0.651, 0x50584c, 6, 0.45)
      tulip(x, -0.231, 6.23, r(0.77, 1.24))
      if (j % 3 === 0) lantern(x, -0.716, 6.64, 0.366, 1.31)
    }
    for (let i = 0; i < 6; i++) {
      let x = -2.94 + i * 1.24
      rod([x, -3.36, 6.437], [x, -0.21, 6.437], 0.057, 0x302521, 0.26, 0, true)
    }
    light(-2.11, 0.727, 6.626, 0xffc881, 2.91, 5.61)
    light(1.125, 1.927, 7.879, 0xadd2ff, 2.61, 5.12)
  })
  seed = old
}
function upperEaves() {
  let s = seed
  seed = 752123
  frontage(7, -1, 1.78, () => {
    gable(4.94, 4.632, 0.184, 2.166)
    for (let j = 0; j < 12; j++) box(-2.174 + j * 0.393, 4.302, 0.37, 0.086, 0.153, 1.756, 0x4d3022, 3, 0.31)
    for (let x of [-2.097, 1.902]) {
      rod([x, 3.586, -0.34], [x, 4.227, 0.985], 0.111, 0x472e1f, 0.39, 0, true)
      box(x, 3.491, -0.271, 0.21, 1.985, 0.202, 0x643d22, 9, 0.41)
    }
  })
  frontage(13.67, 1, 1.729, () => {
    box(0, 6.506, -0.372, 4.811, 2.71, 1.234, 0x605445, 9, 0.362)
    for (let k = 0; k < 3; k++) room((k - 1) * 1.529, 5.931, 0.369, 1.41, 1.57, k === 1)
    gable(5.876, 7.912, 0.354, 1.821)
    box(0, 5.167, 0.22, 5.09, 0.223, 1.82, 0xa8a39c, 2, 0.34)
    rail(0, 5.29, 1.11, 5.16, 1.147, iron)
    for (let k = 0; k < 6; k++) tulip((k - 2) * 0.767, 5.34, 0.875, r(0.89, 1.84))
    for (let x of [-1.93, 0, 1.93]) rod([x, 3.77, -0.67], [x, 5.046, 0.927], 0.151, 0x6f6b62, 0.31, 0, true)
  })
  cable(pos(6, 1.67, 3.423), pos(10, -2.26, 4.71), 0.762, 0.014)
  cable(pos(9, 2.12, 4.923), pos(15, -1.48, 4.816), 0.642, 0.014)
  seed = s
}
