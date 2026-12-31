import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/**
 * The Martin 000-15M, live. Plain three.js, kept away from React so the page
 * can load it on demand and stay usable without it.
 * Model units: 1 = 10 cm, Y up, the soundboard faces +Z.
 */

const MODEL_URL = '/models/martin.glb'
const BOTTOM = -0.1
const TOP = 10.3
const BODY_W = 3.85
/** Turned a little, so it reads as an object and not a picture. */
const REST_YAW = 0.24
const FOV = 20

export interface Insets { top: number; bottom: number }

export interface GuitarScene {
  /** Lights and rings a string (0 = low E). null puts them all to rest. */
  setActive(string: number | null): void
  /** Where a string crosses a height on screen, in canvas pixels. */
  stringXAt(string: number, y: number): number | null
  /** The string under or near a point, if any. */
  stringNear(x: number, y: number): number | null
  /** 1 while the strings face the viewer, 0 when turned away. */
  facing(): number
  turn(dx: number): void
  release(): void
  lean(x: number): void
  flyTo(string: number, ms: number): Promise<void>
  dispose(): void
}

interface GuitarString {
  a: THREE.Vector3
  b: THREE.Vector3
  uniforms: { uAmp: { value: number }; uGrow: { value: number }; uTime: { value: number }; uSpan: { value: THREE.Vector2 } }
  material: THREE.MeshStandardMaterial
  metal: THREE.Color
}

const LIT = new THREE.Color('#ffd03b')

/** Bends the speaking length of a string into a standing wave. */
function makeString(mesh: THREE.Mesh, index: number): GuitarString {
  const uniforms = {
    uAmp: { value: 0 }, uGrow: { value: 0 }, uTime: { value: 0 },
    // saddle and nut heights
    uSpan: { value: new THREE.Vector2(SADDLE_Y, NUT_Y) },
  }
  const material = (mesh.material as THREE.MeshStandardMaterial).clone()
  const speed = (52 + index * 7).toFixed(1)
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uAmp, uGrow, uTime; uniform vec2 uSpan;')
      .replace('#include <project_vertex>', `
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        float t = clamp((wp.y - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0);
        float vSpeak = step(0.0001, t) * step(t, 0.9999);
        wp.xyz += normalize(mat3(modelMatrix) * objectNormal) * uGrow * vSpeak;
        wp.x += uAmp * sin(3.14159265 * t) * sin(uTime * ${speed});
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;`)
  }
  material.customProgramCacheKey = () => `string-${index}`
  mesh.material = material
  mesh.frustumCulled = false
  const x = STRING_X[index]
  return {
    a: new THREE.Vector3(x[0], SADDLE_Y, 0.16),
    b: new THREE.Vector3(x[1], NUT_Y, 0.12),
    uniforms, material, metal: material.color.clone(),
  }
}

// From design/martin-000-15m.py: saddle and nut heights, and each string's x there.
const IN = 0.254
const SCALE = 25.4 * IN
const NUT_Y = 19.375 * IN + SCALE * (1 - 2 ** (-14 / 12))
const SADDLE_Y = NUT_Y - SCALE + 0.012
const STRING_X = Array.from({ length: 6 }, (_, i) => [((i - 2.5) * 2.125 * IN) / 5, (i - 2.5) * 0.072])

function shadowTexture(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  r.addColorStop(0, 'rgba(18,23,21,.55)')
  r.addColorStop(0.35, 'rgba(18,23,21,.22)')
  r.addColorStop(1, 'rgba(18,23,21,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

export async function createGuitarScene(
  canvas: HTMLCanvasElement,
  opts: { insets: () => Insets; still: boolean; onFrame: () => void },
): Promise<GuitarScene> {
  // Throws without WebGL; the page then shows a picture instead.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
  pmrem.dispose()
  scene.environment = env.texture
  scene.environmentIntensity = 0.55
  const key = new THREE.DirectionalLight('#fff3e2', 2.4)
  key.position.set(-6, 11, 9)
  const rim = new THREE.DirectionalLight('#e6f1ff', 1.1)
  rim.position.set(7, 7, -3)
  scene.add(key, rim)

  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  let model: THREE.Group
  try {
    model = (await loader.loadAsync(MODEL_URL)).scene
  } catch (e) {
    env.dispose()
    renderer.dispose()
    throw e
  }

  const pivot = new THREE.Group()
  // Turn about the middle of the body's depth, not the soundboard.
  model.position.z = 0.45
  pivot.add(model)
  scene.add(pivot)
  pivot.updateMatrixWorld(true)

  const strings: GuitarString[] = []
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const maps = o.material as THREE.MeshStandardMaterial
    if (maps.map) maps.map.anisotropy = renderer.capabilities.getMaxAnisotropy()
    let n: THREE.Object3D | null = o
    while (n && !/^String\d$/.test(n.name)) n = n.parent
    if (n) strings[Number(n.name.slice(6))] = makeString(o, Number(n.name.slice(6)))
  })

  const shadowMap = shadowTexture()
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 3.4),
    new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, toneMapped: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = BOTTOM
  scene.add(shadow)

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 120)
  const home = { pos: new THREE.Vector3(), look: new THREE.Vector3() }
  const look = new THREE.Vector3()
  let W = 1, H = 1, flying = false

  const layout = () => {
    W = canvas.clientWidth || 1
    H = canvas.clientHeight || 1
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    const { top, bottom } = opts.insets()
    const tan = Math.tan((FOV * Math.PI) / 360)
    // World units per pixel that fit the guitar between the insets, and across.
    const perPx = Math.max((TOP - BOTTOM) / Math.max(120, H - top - bottom), BODY_W / (W * 0.86))
    const dist = (perPx * H) / (2 * tan) + 0.6
    const mid = (TOP + BOTTOM) / 2 + ((top - bottom) / 2) * perPx
    home.look.set(0, mid, 0)
    home.pos.set(0, mid, dist)
    if (!flying) {
      camera.position.copy(home.pos)
      look.copy(home.look)
    }
    camera.updateProjectionMatrix()
    dirty = true
  }

  let active: number | null = null
  let yaw = opts.still ? REST_YAW : REST_YAW - 0.9
  let target = REST_YAW
  let held = false, letGoAt = -1e9, leanX = 0, spin = 0
  let dirty = true
  let raf = 0
  let last = performance.now()
  const started = last

  const p = new THREE.Vector3(), q = new THREE.Vector3()
  const project = (v: THREE.Vector3, out: THREE.Vector3) => {
    out.copy(v).applyMatrix4(model.matrixWorld).project(camera)
    out.x = ((out.x + 1) / 2) * W
    out.y = ((1 - out.y) / 2) * H
    return out
  }

  const stringXAt = (i: number, y: number) => {
    const s = strings[i]
    if (!s) return null
    project(s.a, p); project(s.b, q)
    return p.x + (q.x - p.x) * Math.max(0, Math.min(1, (y - p.y) / (q.y - p.y)))
  }
  const facing = () => Math.max(0, Math.min(1, (Math.cos(yaw) - 0.55) / 0.25))

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const t = (now - started) / 1000

    if (!held && !flying) {
      if (now - letGoAt < 1400) {
        yaw += spin
        spin *= Math.pow(0.04, dt)
        target = REST_YAW + Math.round((yaw - REST_YAW) / (2 * Math.PI)) * 2 * Math.PI
      } else {
        const sway = opts.still ? 0 : Math.sin(t * 0.5) * 0.035 + leanX * 0.12
        const goal = target + sway
        const step = (goal - yaw) * (1 - Math.exp(-dt * 2.6))
        if (Math.abs(step) > 1e-5) dirty = true
        yaw += step
      }
    }
    if (held || flying || now - letGoAt < 1500 || !opts.still) dirty = true

    strings.forEach((s, i) => {
      const on = active === i
      const { uAmp, uGrow, uTime } = s.uniforms
      const amp = on && !opts.still ? 0.022 : 0
      // Quick to start, slow to ring out.
      uAmp.value += (amp - uAmp.value) * (1 - Math.exp(-dt * (on ? 30 : 3)))
      if (uAmp.value < 1e-4) uAmp.value = 0
      const grow = on ? 0.011 : 0
      const was = uGrow.value
      uGrow.value += (grow - was) * (1 - Math.exp(-dt * 16))
      if (Math.abs(uGrow.value - was) > 1e-6 || uAmp.value > 0) dirty = true
      uTime.value = t
      s.material.emissive.copy(LIT)
      // The metal goes dark as the light comes up, or reflections wash it out.
      const lit = uGrow.value / 0.011
      s.material.color.copy(s.metal).multiplyScalar(1 - lit)
      s.material.emissiveIntensity = lit * 0.8
    })

    if (!dirty) return
    dirty = false
    pivot.rotation.y = yaw
    pivot.updateMatrixWorld(true)
    shadow.rotation.z = yaw
    camera.lookAt(look)
    camera.updateMatrixWorld(true)
    renderer.render(scene, camera)
    opts.onFrame()
  }

  const ro = new ResizeObserver(layout)
  ro.observe(canvas)
  layout()
  raf = requestAnimationFrame(frame)

  return {
    setActive(i) { active = i; dirty = true },
    stringXAt,
    stringNear(x, y) {
      if (facing() < 0.5) return null
      let best: number | null = null, gap = 1e9
      for (let i = 0; i < strings.length; i++) {
        project(strings[i].a, p); project(strings[i].b, q)
        if (y > p.y + 24 || y < q.y - 8) return null
        const d = Math.abs(stringXAt(i, y)! - x)
        if (d < gap) { gap = d; best = i }
      }
      return gap < 16 ? best : null
    },
    facing,
    turn(dx) { held = true; spin = (dx / Math.max(320, W)) * 6; yaw += spin },
    release() { if (held) { held = false; letGoAt = performance.now() } },
    lean(x) { leanX = x },
    flyTo(i, ms) {
      flying = true
      const from = camera.position.clone(), fromLook = look.clone(), fromYaw = yaw
      const s = strings[i]
      const mid = s.a.clone().lerp(s.b, 0.36)
      const toLook = new THREE.Vector3(mid.x, mid.y, 0.6)
      const to = new THREE.Vector3(mid.x, mid.y - 0.5, 2.6)
      const yawTo = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI
      const t0 = performance.now()
      return new Promise((done) => {
        // Timed apart from drawing, so a hidden tab can never strand the click.
        const tick = () => {
          const k = Math.min(1, (performance.now() - t0) / ms)
          const e = k * k * (3 - 2 * k)
          camera.position.lerpVectors(from, to, e)
          look.lerpVectors(fromLook, toLook, Math.min(1, e * 1.4))
          yaw = fromYaw + (yawTo - fromYaw) * e
          if (k < 1) setTimeout(tick, 8); else done()
        }
        tick()
      })
    },
    dispose() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        const m = o.material as THREE.MeshStandardMaterial
        m.map?.dispose()
        m.dispose()
      })
      shadowMap.dispose()
      env.dispose()
      renderer.dispose()
    },
  }
}
