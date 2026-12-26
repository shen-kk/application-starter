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
import type { MascotPose } from './mascotPose'

type Point = [number, number, number]
// Sweep a rounded foreleg from a shoulder inside the torso to the palm.
function bendArm(arm: Mesh, start: Vector3, end: Vector3, side: number, lift: number) {
  const { position, normal } = arm.geometry.attributes
  const tangent = new Vector3(),
    cross = new Vector3(),
    binormal = new Vector3(),
    radial = new Vector3(),
    center = new Vector3()
  const axis = new Vector3().subVectors(end, start)
  const vertical = new Vector3(0, -1, 0)
  const bend = new Vector3(
    side * (0.048 + 0.112 * lift),
    -0.023 - 0.137 * lift,
    0.078 + 0.142 * lift,
  )
  const reference = new Vector3(1, 0, 0)
  for (let row = 0; row <= 32; row++) {
    const u = Math.max(0, Math.min(1, (row - 6) / 20))
    const cap = (Math.PI / 12) * (row < 6 ? row - 6 : row > 26 ? row - 26 : 0)
    const radius = (0.264 + 0.018 * Math.cos(u * Math.PI * 2) + 0.045 * lift * u) * Math.cos(cap)
    tangent
      .copy(axis)
      .addScaledVector(bend, 4 - 8 * u)
      .normalize()

    tangent.lerp(vertical, Math.max(0, 1 - 2 * lift) * u ** 3 * 0.99).normalize()
    cross.crossVectors(tangent, reference).normalize()
    binormal.crossVectors(tangent, cross)
    center
      .copy(start)
      .lerp(end, u)
      .addScaledVector(bend, 4 * u * (1 - u))
      .addScaledVector(
        tangent,
        (0.185 + lift * 0.096) * Math.sin(cap) * (1 + (1 - lift) * 0.55 * Math.cos(cap) ** 2),
      )
    for (let col = 0; col <= 24; col++) {
      const i = row * 25 + col,
        a = (-Math.PI * col) / 12
      radial.copy(cross).multiplyScalar(Math.cos(a)).addScaledVector(binormal, Math.sin(a))
      position.setXYZ(
        i,
        center.x + radius * radial.x,
        center.y + radius * radial.y,
        center.z + radius * radial.z,
      )
      radial
        .multiplyScalar(Math.cos(cap))
        .addScaledVector(tangent, Math.sin(cap) + 0.18 * Math.sin(u * Math.PI * 2))
        .normalize()
      normal.setXYZ(i, radial.x, radial.y, radial.z)
    }
  }
  position.needsUpdate = normal.needsUpdate = true
}
// Use local coordinates for markings, so the color follows the moving head and ears.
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
        vec3 cream=vec3(1.,.92,.83);

        vec3 N=normalize(n);
        vec2 uv=vec2(abs(p.x),p.y);
        ` +
      pattern +
      `
        float key=dot(N,normalize(vec3(-.69,.8,.53)));
        float lit=smoothstep(-.52,.96,key);
        float edge=pow(1.-clamp(N.z,0.,1.),3.);
        vec3 light=mix(vec3(.49,.49,.57),vec3(1.04,1.04,1.05),lit);
        float wrap=clamp(N.z+.18,0.,1.);
        vec3 color=paint*light*mix(.84,1.,wrap);
        color+=vec3(.075,.059,.036)*pow(max(0.,-N.y),3.0);
        color+=edge*(.07+.18*max(0.,N.y+.78*N.x))*vec3(.98,.86,.97);
        color+=vec3(.035,.028,.025)*pow(max(0.,dot(N,normalize(vec3(-.52,.64,.62)))),12.);
        color+=vec3(.015,.015,.026)*max(0.,N.x);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
}
const markings = `
  float eyes=length((uv-vec2(.4,.02))/vec2(.155,.216));
  paint*=1.-.085*(1.-smoothstep(.7,1.4,eyes));
  float blush=length((uv-vec2(.65,-.39))/vec2(.239,.203));
  paint=mix(paint,vec3(1.,.42,.39),.52*(1.-smoothstep(.04,1.15,blush))*smoothstep(.1,.5,p.z));
  paint*=1.-.18*(1.-smoothstep(.1,.32,uv.x))*(1.-smoothstep(-.4,.08,uv.y));
`
export function mountScene(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  compact: boolean,
  accent: string,
  standalone = false,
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
  // Paint the three nail beds on the limb surface, using the same lighting as the foot.
  function limb(rear: boolean, side: number) {
    const coordinates = rear
      ? `vec3 q=p*vec3(.359,.451,.486); q.x-=${side}.0*.024;float h=-q.y;float width=.173;`
      : `vec3 q=p-endpoint;float h=mix(-q.y,q.y,raised);float width=.143;`
    const mat = clay(
      '#dfe8fa',
      coordinates +
        `
      float col=clamp(floor(q.x/width+.5),-1.,1.);
      vec2 nail=vec2((q.x-col*width)/(.46*width),(h-${rear ? '.348' : '.141+.115*raised'}+.015*abs(col))/(.144-.043*raised));
      float d=length(nail);
      float mask=(1.-smoothstep(.92,1.04,d))*smoothstep(.04,.14,q.z);
      paint*=1.-.09*exp(-pow((d-1.)*10.,2.))*smoothstep(.04,.14,q.z);
      paint=mix(paint,vec3(1.,.921,.816),mask);
      paint*=1.-.06*smoothstep(.11,.32,h);
    `,
    )
    mat.fragmentShader = 'uniform vec3 endpoint; uniform float raised;\n' + mat.fragmentShader
    mat.uniforms.endpoint = { value: new Vector3() }
    mat.uniforms.raised = { value: 0 }
    return mat
  }

  const ink = new MeshBasicMaterial({ color: '#20345c' })
  const shine = new MeshBasicMaterial({ color: '#fffdf2' })
  const iris = clay('#162446', `paint=mix(paint,vec3(.036,.075,.149),smoothstep(.2,.95,-p.y));`)
  const pupil = new MeshBasicMaterial({ color: '#101931' })

  const base = clay(accent, `paint=mix(paint,vec3(1.),.19+.12*p.y);`)
  const shadow = clay('#7494cd')
  shadow.transparent = true
  shadow.fragmentShader = shadow.fragmentShader.replace(
    'vec4(color,1.)',
    'vec4(vec3(.095,.12,.19),.34*(1.-smoothstep(.0,1.,length(p.xy))))',
  )
  if (!standalone) oval(stage, shadow, 0, -1.91, -1.1, 1.96, 0.17, 0.02)
  const torso = clay(
    '#d1dff5',
    `paint=mix(paint,cream,spot(uv-vec2(0.,-.24),vec2(.618,.89))*step(0.,p.z));paint*=1.-.37*smoothstep(-.25,.63,p.y);`,
  )
  oval(body, torso, 0, -1.02, 0.15, 0.821, 0.864, 0.77)
  const head = group(body, 0, 0.46, 0.38)
  const roundFace = shaped((x, y, z) => [x * (1 - 0.13 * y), y, z * (1 - 0.04 * y)])
  const face = clay(
    '#e1eaff',
    markings +
      `
    float left=distance(at.xy,handL.xy);
    float right=distance(at.xy,handR.xy);
    paint*=1.-.42*(1.-smoothstep(.24,.56,min(left,right)));
  `,
  )
  face.fragmentShader = 'uniform vec3 handL,handR;\n' + face.fragmentShader
  oval(head, face, 0, 0, 0, 1.25, 1.086, 1.02, roundFace)
  const earShape = shaped((x, y, z) => [
    x * (1 + 0.12 * y),
    y,
    z * (1 - 0.68 * Math.max(0, 1 - 1.48 * (x * x + y * y))),
  ])
  const eyes: { eye: Group; gaze: Group; happy: Mesh; brow: Mesh; s: number }[] = []
  const tint = new Color(accent)
  const ears: Group[] = []
  const feet: Group[] = []
  const arms: { s: number; arm: Mesh; hand: Vector3; skin: ShaderMaterial; shoulder: Vector3 }[] =
    []
  for (const s of [-1, 1]) {
    const ear = group(head, s * 1.01, -0.05, -0.15)
    const inner = clay(
      '#dfebff',
      `
     float d=length(vec2(p.x,p.y));
     paint=mix(mix(tint,vec3(1.),.38),paint,smoothstep(.791,.82,d));
     paint*=.94-.29*exp(-pow((d-.785)*7.,2.));
    `,
    )
    inner.fragmentShader = 'uniform vec3 tint;\n' + inner.fragmentShader
    inner.uniforms.tint = { value: tint }
    oval(ear, inner, s * 0.44, 0.03, 0, 0.873, 1.075, 0.46, earShape)
    ears.push(ear)
    const eye = group(head, s * 0.633, -0.133, 0.874)
    eye.rotation.y = s * 0.34
    oval(eye, ink, 0, 0.02, 0, 0.263, 0.269, 0.086)
    oval(eye, shine, 0, -0.004, 0.022, 0.252, 0.254, 0.091)
    const gaze = group(eye)
    oval(gaze, iris, -s * 0.024, 0.006, 0.076, 0.218, 0.244, 0.067)
    oval(gaze, pupil, -s * 0.024, 0.043, 0.106, 0.197, 0.192, 0.038)
    oval(gaze, shine, 0.042, 0.137, 0.148, 0.052, 0.055, 0.012)
    const happy = line(
      head,
      ink,
      0.028,
      [s * 0.44, -0.15, 1.0],
      [s * 0.625, -0.046, 0.942],
      [s * 0.821, -0.128, 0.84],
    )
    const brow = oval(
      head,
      ink,
      s * 0.65,
      0.418,
      0.8,
      0.147,
      0.033,
      0.039,
      shaped((x, y, z) => [x, y - 0.88 * x * x, z]),
    )
    eyes.push({ eye, gaze, happy, brow, s })
    const foot = group(body, s * 0.917, -1.528, 0.53)
    feet.push(foot)
    oval(
      foot,
      limb(true, s),
      0,
      0,
      0,
      0.359,
      0.451,
      0.486,
      shaped((x, y, z) => [
        x * (1 - 0.08 * y) - s * 0.12 * y,
        y < 0 ? -0.823 * (1 - (1 + y) ** 1.56) : y,
        z - 0.2 * y,
      ]),
    )
    const skin = limb(false, s)
    const arm = mesh(body, new SphereGeometry(1, 24, 32), skin)
    arm.frustumCulled = false
    const hand = skin.uniforms.endpoint.value as Vector3
    face.uniforms[s < 0 ? 'handL' : 'handR'] = { value: hand }
    arms.push({ s, arm, hand, skin, shoulder: new Vector3(s * 0.483, -0.74, 0.495) })
  }
  // A continuous tapered trunk. The end cap follows the tangent so the nostrils stay attached.
  const trunk = mesh(head, new SphereGeometry(1, 28, 40), clay('#dce7fb'))
  trunk.frustumCulled = false
  const cap = group(head)
  const nostril = clay('#405c8d')
  for (const side of [-1, 1]) oval(cap, nostril, side * 0.072, 0, 0.041, 0.034, 0.044, 0.012)
  const center = new Vector3(),
    tangent = new Vector3(),
    across = new Vector3(),
    up = new Vector3(),
    radial = new Vector3()
  const forward = new Vector3(0, 0, 1),
    skin = new Vector3()
  function swing(sway: number, lift: number, lag: number) {
    const reach = 0.2 + 0.38 * (1 - Math.min(1, sway * sway))
    const { position, normal } = trunk.geometry.attributes
    for (let row = 0; row <= 40; row++) {
      const u = Math.min(1, row / 34)
      const round = (Math.max(0, row - 34) * Math.PI) / 12
      const r =
        (0.178 + 0.201 * (1 - u) ** 2 + 0.032 * Math.exp(-((u - 1) ** 2) / 0.009)) * Math.cos(round)
      center.set(
        (sway + lag * (1 - u)) * u * u,
        -0.124 - 1.37 * u + 0.31 * u * u + (0.68 + lift) * u ** 4,
        0.71 + 1.07 * u + reach * u ** 4,
      )
      tangent
        .set(
          2 * sway * u + lag * u * (2 - 3 * u),
          -1.37 + 0.62 * u + 4 * (0.68 + lift) * u ** 3,
          1.07 + 4 * reach * u ** 3,
        )
        .normalize()
      across.set(tangent.z, 0, -tangent.x).normalize()
      up.crossVectors(tangent, across)
      if (row === 34) {
        cap.position.copy(center)
        cap.quaternion.setFromUnitVectors(forward, tangent)
      }
      center.addScaledVector(tangent, 0.05 * Math.sin(round))
      for (let col = 0; col <= 28; col++) {
        const i = row * 29 + col,
          a = (-col * Math.PI) / 14
        radial.copy(across).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a))
        position.setXYZ(
          i,
          center.x + r * radial.x,
          center.y + r * radial.y,
          center.z + r * radial.z,
        )
        radial
          .multiplyScalar(Math.cos(round))
          .addScaledVector(tangent, Math.sin(round) + 0.14 * (1 - u))
          .normalize()
        if (u < 0.48) {
          skin.set(position.getX(i) * 0.52, position.getY(i) * 0.65, position.getZ(i))
          const edge = skin.dot(center) + r * skin.dot(radial)
          radial.lerp(skin.normalize(), Math.max(0, Math.min(1, (1.37 - edge) * 2.8))).normalize()
        }
        normal.setXYZ(i, radial.x, radial.y, radial.z)
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }
  const scarf = group(body, 0, -0.642, 0.47)
  oval(
    scarf,
    base,
    0,
    0,
    0,
    0.735,
    0.216,
    0.59,
    shaped((x, y, z) => [
      x * (1 + 0.13 * y * y),
      y + 0.41 * x * x + 0.12 * Math.sin(4 * x),
      z + 0.138 * Math.cos(6 * y + 1.25 * x),
    ]),
  )
  const tuft = clay(accent, 'paint=mix(paint,vec3(1.),.31);')
  for (const side of [-1, 1]) {
    const curl = oval(
      head,
      tuft,
      side * 0.088 + 0.05,
      1.222,
      0.13,
      0.088,
      side < 0 ? 0.248 : 0.278,
      0.116,
      shaped((x, y, z) => [x + 0.85 * y * y, y, z]),
    )
    curl.rotation.z = side < 0 ? -0.13 : -1.01
  }
  const mouth = group(head, 0, -0.763, 0.805)
  oval(mouth, clay('#823d50'), 0, 0, 0, 0.168, 0.15, 0.04)
  oval(mouth, clay('#ff94a0'), 0, -0.07, 0.034, 0.131, 0.078, 0.016)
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
  function draw(dt: number, targetX: number, targetY: number, pose: MascotPose, stride?: number) {
    t += dt
    const ease = 1 - Math.exp(-12 * dt)
    x += (targetX - x) * ease
    y += (targetY - y) * ease
    cover += ((pose === 'hide' || pose === 'peek' ? 1 : 0) - cover) * ease
    peek += ((pose === 'peek' ? 1 : 0) - peek) * ease
    joy += ((pose === 'happy' ? 1 : 0) - joy) * ease
    no += ((pose === 'oops' ? 1 : 0) - no) * ease
    const bounce = joy * (0.038 + 0.038 * Math.sin(11 * t))
    body.position.y = -0.024 + 0.01 * Math.sin(t * 2.7) + bounce

    // The two feet alternate their support phase. A planted foot stays level.
    const walking = stride !== undefined
    const step = stride ?? 0
    if (standalone) {
      stage.rotation.y = walking ? 0.73 : 0
      const bob = walking ? 0.09 * Math.sin(step) ** 2 : 0
      body.position.y += bob
      feet.forEach((foot, i) => {
        const side = i ? 1 : -1
        const swing = side * Math.sin(step)
        foot.position.set(
          side * (walking ? 0.52 : 0.917),
          walking ? -1.59 - bob + 0.21 * Math.max(0, swing) : -1.528,
          walking ? 0.36 - side * 0.36 * Math.cos(step) : 0.53,
        )
        foot.rotation.x = walking ? -0.25 * Math.max(0, swing) : 0
      })
    }
    const tilt = x * (1 - cover * 0.8)
    head.rotation.set(
      y * 0.068 + 0.055 * cover - 0.06 * joy,
      tilt * 0.201 + no * 0.19 * Math.sin(t * 21),
      -0.105 * tilt + 0.048 * Math.sin(t * 2.518) + 0.19 * joy - 0.21 * peek,
      'YXZ',
    )
    head.position.y = 0.554 + 0.022 * Math.sin(t * 2.518) - cover * 0.04
    // The base leads the tip. Uncurl on the downstroke and recover at either end.
    const phase = (2 * Math.PI * (t / 0.156 - 1)) / 16
    const idle = 1.04 * Math.cos(phase)
    const wag = 0.77 + 0.32 * Math.sin(phase * 3)
    const sway = walking
      ? 0.88 + 0.17 * Math.sin(step)
      : (idle * (1 - joy) + wag * joy) * (1 - cover) + cover * 0.24 - 0.985 * peek
    const curl = Math.min(1, Math.abs(sway))
    const lift = -0.47 + 0.474 * curl ** 2 + 0.08 * joy - 0.055 * Math.max(0, -y)
    swing(sway, lift, walking ? 0 : -0.52 * Math.sin(phase) * (1 - cover) * (1 - joy))
    ears.forEach((ear, i) => {
      const s = i ? 1 : -1
      ear.rotation.z =
        s * (0.045 * Math.sin(t * 2.5) - 0.13 * cover + 0.15 * joy * Math.sin(10 * t))
      ear.rotation.y =
        -s * (0.08 + 0.115 * Math.sin(t * 2.5) + 0.34 * cover + 0.24 * joy * Math.sin(t * 10))
    })
    const blink = Math.pow(Math.max(0, Math.cos(t * 1.96 - 3)), 250)
    for (const { eye, gaze, happy, brow, s } of eyes) {
      eye.visible = joy < 0.5
      happy.visible = !eye.visible
      eye.scale.y = 1 - 0.965 * blink
      gaze.position.set(0.024 * x + 0.017 * peek, 0.007 - 0.022 * y, 0)
      brow.rotation.z = s * (-0.35 + no * 0.64)
      brow.position.y = 0.463 + 0.056 * peek + 0.04 * no
    }

    mouth.visible = joy > 0.45 || peek > 0.48
    mouth.position.x = peek * 0.214 - 0.114 * joy
    head.updateWorldMatrix(true, false)
    for (const { s, arm, hand, skin, shoulder } of arms) {
      const lower = s === 1 ? peek : 0
      const wave = s === -1 ? joy : 0
      tip.set(
        s * (0.293 + 0.904 * wave + 0.127 * wave * Math.sin(t * 13)),
        -1.713 + 1.69 * wave,
        1.12 + 0.25 * wave,
      )
      lid.set(s * 0.633, -0.133, 0.874).applyMatrix4(head.matrixWorld)
      lid.y += 0.035 - body.position.y

      lid.z = 1.74
      const lift = cover * (1 - lower)
      tip.lerp(lid, lift)
      const arc = 4 * lift * (1 - lift)
      tip.x += s * 0.33 * arc
      tip.z += 0.28 * arc
      if (walking) {
        tip.x = s * 0.84
        tip.y = -1.202 + 0.079 * s * Math.sin(step)
        tip.z = 0.665 + s * 0.32 * Math.cos(step)
      }
      hand.copy(tip)
      const raise = lift + wave
      skin.uniforms.raised.value = raise
      bendArm(arm, shoulder, tip, s, raise)
    }
    renderer.render(scene, camera)
    return !shaderFailed && !renderer.getContext().isContextLost()
  }
  return {
    size,
    draw,
    setAccent(color: string) {
      tint.set(color)
      for (const material of [base, tuft]) material.uniforms.albedo.value.set(color)
    },
    dispose() {
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      renderer.dispose()
    },
  }
}
