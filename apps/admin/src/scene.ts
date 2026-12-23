import {
  WebGLRenderer,
  OrthographicCamera,
  Scene,
  Group,
  Mesh,
  Color,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
  MeshBasicMaterial,
  type BufferGeometry,
  type Material,
} from 'three'
import type { CatPose } from './catPose'

type Point = [number, number, number]
// Sweep a rounded foreleg from a shoulder inside the torso to the palm.
function bendArm(arm: Mesh, start: Vector3, end: Vector3, side: number, lift: number) {
  const { position, normal, uv } = arm.geometry.attributes
  const tangent = new Vector3(),
    cross = new Vector3(),
    binormal = new Vector3()
  const bend = new Vector3(side * (0.155 + 0.095 * lift), -0.095, 0.13)
  const axis = new Vector3().subVectors(end, start)
  const reference = new Vector3(1, 0, 0)
  const surface = new Vector3(),
    center = new Vector3()
  for (let row = 0; row <= 20; row++) {
    const angle = (Math.PI * row) / 20
    const u = (1 - Math.cos(angle)) * 0.5
    const radius = 0.237 * Math.pow(Math.sin(angle), 0.48) * (1.1 - 0.19 * u)
    tangent
      .copy(axis)
      .addScaledVector(bend, 4 - 8 * u)
      .normalize()
    cross.crossVectors(tangent, reference).normalize()
    binormal.crossVectors(tangent, cross)
    center
      .copy(start)
      .lerp(end, u)
      .addScaledVector(bend, 4 * u * (1 - u))
    for (let col = 0; col <= 16; col++) {
      const i = row * 17 + col
      const a = -2 * Math.PI * uv.getX(i)
      surface.copy(cross).multiplyScalar(Math.cos(a)).addScaledVector(binormal, Math.sin(a))
      normal.setXYZ(i, surface.x, surface.y, surface.z)
      surface.multiplyScalar(radius).add(center)
      position.setXYZ(i, surface.x, surface.y, surface.z)
    }
  }
  position.needsUpdate = true
  normal.needsUpdate = true
}
// Use local coordinates for markings, so the fur follows the moving head and ears.
function clay(hex: string, pattern = '') {
  return new ShaderMaterial({
    uniforms: { albedo: { value: new Color(hex) } },
    vertexShader: `varying vec3 n,p,at;
      void main(){
        p=position;at=(modelMatrix*vec4(position,1.)).xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:
      `varying vec3 n,p,at;
      uniform vec3 albedo;
      float spot(vec2 uv,vec2 radius){
        return 1.-smoothstep(.965,1.04,length(uv/radius));
      }
      void main(){
        vec3 paint=albedo;
        vec3 cream=vec3(1.,.903,.745);
        vec3 ginger=vec3(.82,.235,.047);
        vec3 N=normalize(n);
        vec2 uv=vec2(abs(p.x),p.y);
        ` +
      pattern +
      `
        float key=dot(N,normalize(vec3(-.69,.8,.53)));
        float lit=smoothstep(-.52,.96,key);
        float edge=pow(1.-clamp(N.z,0.,1.),3.);
        vec3 light=mix(vec3(.49,.36,.48),vec3(1.16,1.1,1.04),lit);
        float wrap=clamp(N.z+.18,0.,1.);
        vec3 color=paint*light*mix(.84,1.,wrap);
        color+=vec3(.118,.056,.016)*pow(max(0.,-N.y),3.0);
        color+=edge*(.145+.44*max(0.,N.y+.78*N.x))*vec3(.98,.86,.97);
        color+=vec3(.112,.066,.034)*pow(max(0.,dot(N,normalize(vec3(-.52,.64,.62)))),12.);
        color+=vec3(.038,.03,.08)*max(0.,N.x);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
}
const markings = `
  float stripe=spot(uv-vec2(0.,.94),vec2(.081,.39));
  stripe+=spot(vec2(uv.x-.275-.23*(uv.y-.82),uv.y-.89),vec2(.069,.26));
  stripe+=spot(vec2(uv.x-.98,uv.y-.05-(uv.x-.87)*.35),vec2(.25,.066));
  stripe+=spot(vec2(uv.x-.99,uv.y+.145+(uv.x-.9)*.06),vec2(.206,.058));
  paint=mix(paint,ginger,clamp(stripe,0.,1.)*.76);
  float bib=spot(vec2(uv.x,uv.y+1.02),vec2(1.09,.79));
  bib=max(bib,spot(vec2(uv.x,uv.y+.58),vec2(.435,.595)));
  paint=mix(paint,cream,bib*smoothstep(-.4,.1,p.z));
  float muzzle=length((uv-vec2(.117,-.274))/vec2(.18,.17));
  float eyes=length((uv-vec2(.4,.02))/vec2(.155,.216));
  paint*=1.-.32*(1.-smoothstep(.65,1.27,muzzle))-.28*(1.-smoothstep(.79,1.29,eyes));
  float blush=length((uv-vec2(.59,-.235))/vec2(.16,.09));
  paint=mix(paint,vec3(1.,.235,.175),.78*(1.-smoothstep(.2,1.12,blush))*smoothstep(.1,.5,p.z));
`
export function mountScene(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  compact: boolean,
  accent: string,
) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  let shaderFailed = false
  renderer.debug.onShaderError = () => {
    shaderFailed = true
  }
  const camera = new OrthographicCamera(-3, 3, 3, -3, 0.1, 30)
  camera.position.z = 10
  const scene = new Scene()
  const materials = new Set<Material>()
  const geometries = new Set<BufferGeometry>()
  function group(parent: Group | Scene, x = 0, y = 0, z = 0) {
    const g = new Group()
    parent.add(g)
    g.position.set(x, y, z)
    return g
  }
  function mesh(parent: Group, geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0) {
    const obj = new Mesh(geo, mat)
    parent.add(obj)
    obj.position.set(x, y, z)
    geometries.add(geo)
    materials.add(mat)
    return obj
  }
  const sphere = new SphereGeometry(1, 28, 20)
  const detail = new SphereGeometry(1, 14, 10)
  function oval(
    parent: Group,
    mat: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geo?: BufferGeometry,
  ) {
    const m = mesh(parent, geo ?? (w < 0.16 ? detail : sphere), mat, x, y, z)
    m.scale.set(w, h, d)
    return m
  }
  function line(parent: Group, mat: Material, r: number, ...points: Point[]) {
    const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
    return mesh(parent, new TubeGeometry(path, 18, r, 8, false), mat)
  }
  function shaped(transform: (x: number, y: number, z: number) => Point) {
    const g = new SphereGeometry(1, 48, 36)
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      a.setXYZ(i, ...transform(a.getX(i), a.getY(i), a.getZ(i)))
    }
    g.computeVertexNormals()
    return g
  }
  const stage = group(scene)
  const body = group(stage)
  const fur = clay('#ffb45f'),
    vanilla = clay('#fff2d9'),
    pink = clay('#ff9690')
  const brown = clay('#63342d'),
    ink = new MeshBasicMaterial({ color: '#46252c' })
  const shine = new MeshBasicMaterial({ color: '#fffdf2' })
  const iris = clay('#3a2023', `paint=mix(paint,vec3(.46,.15,.038),smoothstep(.2,.95,-p.y));`)
  const pupil = new MeshBasicMaterial({ color: '#251b24' })
  const nose = clay('#d85e50')
  const base = clay(accent, `paint=mix(paint,vec3(.62,.72,1.),.36+.18*p.y);`)
  const foundation = group(stage, 0, -1.745)
  const cushion = clay(
    accent,
    `
    float seam=smoothstep(-.24,-.1,p.y);
    paint=mix(paint,vec3(.66,.74,1.),.32+.39*seam);
    float shade=length((at.xy-vec2(0.,-1.54))/vec2(1.62,.27));
    paint*=1.-.68*(1.-smoothstep(.42,1.,shade));
  `,
  )
  oval(
    foundation,
    cushion,
    0,
    0,
    0,
    1.91,
    0.33,
    1.28,
    shaped((x, y, z) => [x * (1 + 0.29 * y * y), y, z * (1 + 0.29 * y * y)]),
  )
  foundation.rotation.x = 0.08
  const tail = group(body, 0.53, -1.25, -0.24)
  const tailCurve = new CatmullRomCurve3(
    [
      [0, 0, 0],
      [0.68, 0.08, 0.02],
      [1.08, 0.39, 0],
      [1.18, 0.8, 0],
      [1.09, 1.05, 0.02],
    ].map((p) => new Vector3(...p)),
  )
  const tailGeo = new TubeGeometry(tailCurve, 48, 0.186, 18)
  // Round the tip with the same vertex normals as the last ring.
  const tailEnd = tailCurve.getPointAt(1)
  const along = tailCurve.getTangentAt(1)
  const v = new Vector3()
  const { position, normal } = tailGeo.attributes
  for (let row = 0; row <= 48; row++) {
    const u = Math.min(row / 40, 1)
    const a = (Math.max(0, row - 40) * Math.PI) / 16
    const center = tailCurve.getPointAt(u)
    const side = new Vector3()
      .crossVectors(tailCurve.getTangentAt(u), new Vector3(0, 0, 1))
      .normalize()
    const across = new Vector3().crossVectors(tailCurve.getTangentAt(u), side)
    for (let col = 0; col <= 18; col++) {
      const i = row * 19 + col,
        theta = (col * Math.PI) / 9
      v.copy(side).multiplyScalar(-Math.cos(theta)).addScaledVector(across, Math.sin(theta))
      v.multiplyScalar(Math.cos(a)).addScaledVector(along, Math.sin(a))
      normal.setXYZ(i, v.x, v.y, v.z)
      v.multiplyScalar(0.186).add(row > 40 ? tailEnd : center)
      position.setXYZ(i, v.x, v.y, v.z)
    }
  }
  const striped = clay(
    '#ffae55',
    `paint=mix(paint,ginger,.72*smoothstep(.22,.32,cos(p.y*16.)));paint=mix(paint,cream,smoothstep(.81,.84,p.y));`,
  )
  mesh(tail, tailGeo, striped)

  const torso = clay(
    '#ffae52',
    `paint=mix(paint,cream,spot(uv-vec2(0.,-.24),vec2(.618,.89))*step(0.,p.z));paint*=1.-.64*smoothstep(-.4,.29,p.y);`,
  )
  oval(body, torso, 0, -0.81, 0.15, 1, 0.87, 0.8)
  const head = group(body, 0, 0.46, 0.38)
  const roundFace = shaped((x, y, z) => [x * (1 - 0.086 * y), y, z * (1 - 0.04 * y)])
  const face = clay(
    '#ffbb69',
    markings +
      `
    float left=distance(at.xy,pawL.xy);
    float right=distance(at.xy,pawR.xy);
    paint*=1.-.42*(1.-smoothstep(.24,.56,min(left,right)));
  `,
  )
  face.fragmentShader = 'uniform vec3 pawL,pawR;\n' + face.fragmentShader
  oval(head, face, 0, 0, 0, 1.41, 1.115, 1.02, roundFace)
  const earShape = shaped((x, y, z) => [x * (0.88 - 0.51 * y), y, z * (1 - 0.36 * y)])
  const eyes: { eye: Group; gaze: Group; happy: Mesh; brow: Mesh; s: number }[] = []
  const ears: Group[] = []
  const paws: { s: number; arm: Mesh; hand: Group; pad: Group; shoulder: Vector3 }[] = []
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.89, 0.675, -0.095)
    ear.rotation.z = -s * 0.38
    oval(ear, fur, 0, 0.13, 0, 0.59, 0.762, 0.4, earShape)
    oval(
      ear,
      clay('#ff9a94', `paint*=.74+.31*smoothstep(.0,.94,p.z);`),
      0,
      0.22,
      0.145,
      0.393,
      0.5,
      0.286,
      earShape,
    )
    ears.push(ear)
    const eye = group(head, s * 0.564, 0.009, 0.918)
    eye.rotation.y = s * 0.244
    oval(eye, iris, 0, 0, 0, 0.235, 0.264, 0.115)
    const gaze = group(eye)
    oval(gaze, pupil, 0, 0.022, 0.057, 0.191, 0.209, 0.088)
    oval(gaze, shine, -0.062, 0.105, 0.135, 0.062, 0.065, 0.023)
    oval(gaze, shine, 0.088, -0.07, 0.135, 0.026, 0.027, 0.014)
    const happy = line(
      head,
      ink,
      0.028,
      [s * 0.37, -0.044, 1.0],
      [s * 0.54, 0.057, 0.965],
      [s * 0.74, -0.036, 0.88],
    )
    const brow = oval(head, brown, s * 0.578, 0.346, 0.884, 0.114, 0.034, 0.036)
    eyes.push({ eye, gaze, happy, brow, s })
    for (const j of [-1, 1]) {
      line(
        head,
        brown,
        0.012,
        [s * 1.01, -0.286 + j * 0.07, 0.691],
        [s * 1.32, -0.297 + j * 0.127, 0.625],
        [s * 1.59, -0.324 + j * 0.193, 0.484],
      )
    }
    oval(head, vanilla, s * 0.16, -0.278, 0.991, 0.232, 0.164, 0.096)
    line(
      head,
      ink,
      0.019,
      [0, -0.241, 1.125],
      [s * 0.043, -0.314, 1.106],
      [s * 0.124, -0.33, 1.094],
      [s * 0.192, -0.278, 1.09],
    )
    oval(body, fur, s * 0.715, -1.24, 0.56, 0.425, 0.406, 0.48)
    const foot = group(body, s * 0.745, -1.36, 1.09)
    oval(foot, vanilla, 0, 0, 0, 0.376, 0.314, 0.35)
    oval(foot, pink, 0, -0.068, 0.33, 0.128, 0.092, 0.034)
    for (const j of [-1, 0, 1])
      oval(foot, pink, j * 0.127, 0.11 - 0.046 * Math.abs(j), 0.319, 0.047, 0.052, 0.025)
    const arm = mesh(body, new SphereGeometry(1, 16, 20), fur)
    arm.frustumCulled = false
    const hand = group(body)
    face.uniforms[s < 0 ? 'pawL' : 'pawR'] = { value: hand.position }
    oval(hand, vanilla, 0, 0, 0, 0.316, 0.308, 0.247)
    for (const j of [-1, 0, 1])
      oval(hand, vanilla, j * 0.17, 0.156 - 0.04 * Math.abs(j), 0.052, 0.144, 0.165, 0.179)
    const pad = group(hand)
    oval(pad, pink, 0, -0.025, 0.237, 0.144, 0.108, 0.032)
    for (const j of [-1, 0, 1])
      oval(pad, pink, j * 0.15, 0.172 - 0.05 * Math.abs(j), 0.218, 0.054, 0.061, 0.028)
    paws.push({ s, arm, hand, pad, shoulder: new Vector3(s * 0.6, -0.875, 0.54) })
  }
  oval(
    head,
    nose,
    0,
    -0.194,
    1.104,
    0.107,
    0.074,
    0.057,
    shaped((x, y, z) => [x * (1 + 0.42 * y), y, z]),
  )
  const mouth = oval(head, ink, 0, -0.35, 1.064, 0.095, 0.106, 0.022)
  const tongue = oval(head, pink, 0, -0.392, 1.089, 0.071, 0.05, 0.012)
  const bow = group(body, 0, -0.689, 1.17)
  oval(bow, base, 0, 0, 0, 0.696, 0.123, 0.09)
  const gold = clay('#ffbd32')
  oval(bow, gold, 0, -0.094, 0.082, 0.149, 0.149, 0.15)
  oval(bow, brown, 0, -0.12, 0.23, 0.034, 0.034, 0.014)
  const tip = new Vector3(),
    lid = new Vector3()
  function size() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    const ratio = compact
      ? Math.min(devicePixelRatio || 1, 1.6, 920 / Math.max(w, h))
      : Math.min(Math.max(2, devicePixelRatio || 1), 3, 1600 / Math.max(w, h))
    renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false)
    const scale = (compact ? 2.48 : 2.63) / Math.min(w, h)
    camera.right = w * scale
    camera.left = -camera.right
    camera.top = h * scale
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
  }
  size()
  let t = 0,
    x = 0.28,
    y = 0,
    cover = 0,
    peek = 0,
    joy = 0,
    no = 0
  function draw(dt: number, targetX: number, targetY: number, pose: CatPose) {
    t += dt
    const ease = 1 - Math.exp(-12 * dt)
    x += (targetX - x) * ease
    y += (targetY - y) * ease
    cover += ((pose === 'hide' || pose === 'peek' ? 1 : 0) - cover) * ease
    peek += ((pose === 'peek' ? 1 : 0) - peek) * ease
    joy += ((pose === 'happy' ? 1 : 0) - joy) * ease
    no += ((pose === 'oops' ? 1 : 0) - no) * ease
    const bounce = joy * (0.105 + 0.105 * Math.sin(11 * t))
    body.position.y = -0.024 + 0.01 * Math.sin(t * 2.7) + bounce

    const tilt = x * (1 - cover * 0.8)
    head.rotation.set(
      y * 0.16 + 0.055 * cover - 0.06 * joy,
      tilt * 0.365 + no * 0.19 * Math.sin(t * 21),
      -0.105 * tilt + 0.054 * Math.sin(t * 1.6) + 0.14 * joy - 0.13 * peek,
      'YXZ',
    )
    head.position.y = 0.46 + 0.036 * Math.sin(t * 2.7) - cover * 0.04
    tail.rotation.z = 0.04 + 0.245 * Math.sin(2.5 * t) + joy * 0.14 * Math.sin(9 * t)
    ears.forEach((e, i) => {
      const s = i ? 1 : -1
      e.rotation.z =
        -s *
        (0.38 +
          0.21 * cover +
          0.32 * no +
          0.14 * Math.pow(Math.max(0, Math.cos(t * 2.4 + i * 1.8)), 12))
    })
    const blink = Math.pow(Math.max(0, Math.cos(t * 1.96 - 3)), 250)
    for (const { eye, gaze, happy, brow, s } of eyes) {
      eye.visible = joy < 0.5
      happy.visible = !eye.visible
      eye.scale.y = 1 - 0.965 * blink
      gaze.position.set(0.035 * x + 0.017 * peek, 0.007 - 0.035 * y, 0)
      brow.rotation.z = s * (0.075 + no * 0.46)
      brow.position.y = 0.346 + 0.066 * peek + 0.04 * no
    }
    mouth.visible = tongue.visible = joy > 0.42
    head.updateWorldMatrix(true, false)
    for (const { s, arm, hand, pad, shoulder } of paws) {
      const lower = s === 1 ? peek : 0
      const wave = s === -1 ? joy : 0
      tip.set(
        s * (0.347 + 0.92 * wave + 0.11 * wave * Math.sin(t * 13)),
        -1.02 + 0.986 * wave,
        1.23 + 0.2 * wave,
      )
      lid.set(s * 0.564, 0.009, 0.918).applyMatrix4(head.matrixWorld)
      lid.y += 0.014 - body.position.y - 0.508 * lower
      lid.x += 0.27 * lower
      lid.z = 1.82
      tip.lerp(lid, cover)
      const arc = 4 * cover * (1 - cover)
      tip.x += s * 0.33 * arc
      tip.z += 0.28 * arc
      hand.position.copy(tip)
      hand.rotation.z = s * (0.17 - 0.03 * cover + 0.4 * lower) + wave * 0.34 * Math.sin(t * 13)
      hand.rotation.y = s * 0.09
      hand.scale.setScalar(0.87 + 0.32 * cover + 0.18 * wave)
      pad.scale.set(Math.min(1, 2 * (cover + wave)), Math.min(1, 2 * (cover + wave)), 1)
      pad.visible = pad.scale.x > 0.04
      bendArm(arm, shoulder, tip, s, cover + wave)
    }
    renderer.render(scene, camera)
    return !shaderFailed && !renderer.getContext().isContextLost()
  }
  return {
    size,
    draw,
    dispose() {
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      renderer.dispose()
    },
  }
}
