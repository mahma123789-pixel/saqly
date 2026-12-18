import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/** Compact, animated Three.js interpretation of the supplied glossy S app mark. */
export default function ThreeLogo({ className = '' }) {
  const hostRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      host.dataset.webglUnavailable = 'true'
      return undefined
    }

    renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * 2, 3))
    renderer.setClearColor(0x000000, 0)
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
    camera.position.set(0, 0, 7.2)
    scene.add(new THREE.AmbientLight(0xffffff, 0.62))
    const key = new THREE.DirectionalLight(0xffffff, 1.05)
    key.position.set(-3, 4, 5)
    scene.add(key)
    const blueRim = new THREE.PointLight(0x60a5fa, 1.15, 20)
    blueRim.position.set(4, -2, 3)
    scene.add(blueRim)
    const violetFill = new THREE.PointLight(0xc4b5fd, 0.85, 20)
    violetFill.position.set(-4, -3, 2)
    scene.add(violetFill)

    const mark = new THREE.Group()
    scene.add(mark)

    const roundedTile = new THREE.Shape()
    const width = 2
    const height = 2
    const radius = 0.56
    const x = -width / 2
    const y = -height / 2
    roundedTile.moveTo(x + radius, y)
    roundedTile.lineTo(x + width - radius, y)
    roundedTile.quadraticCurveTo(x + width, y, x + width, y + radius)
    roundedTile.lineTo(x + width, y + height - radius)
    roundedTile.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
    roundedTile.lineTo(x + radius, y + height)
    roundedTile.quadraticCurveTo(x, y + height, x, y + height - radius)
    roundedTile.lineTo(x, y + radius)
    roundedTile.quadraticCurveTo(x, y, x + radius, y)

    const tileGeometry = new THREE.ExtrudeGeometry(roundedTile, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.1,
      bevelSegments: 8,
      curveSegments: 24,
    })
    tileGeometry.center()
    mark.add(new THREE.Mesh(tileGeometry, new THREE.MeshPhysicalMaterial({
      color: 0x7653dc,
      metalness: 0.1,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    })))

    const sCurve = new THREE.CatmullRomCurve3([
      [0.46, 0.5], [0.12, 0.74], [-0.36, 0.54], [-0.3, 0.14],
      [0.3, -0.14], [0.42, -0.54], [0.06, -0.76], [-0.42, -0.5],
    ].map(([px, py]) => new THREE.Vector3(px, py, 0)))
    const whiteMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    })
    const sMark = new THREE.Group()
    sMark.position.z = 0.5
    sMark.add(new THREE.Mesh(new THREE.TubeGeometry(sCurve, 140, 0.12, 28, false), whiteMaterial))
    ;[sCurve.getPoint(0), sCurve.getPoint(1)].forEach(point => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 28, 20), whiteMaterial)
      cap.position.copy(point)
      sMark.add(cap)
    })
    mark.add(sMark)

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 48, 32),
      new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.12, metalness: 0.1, clearcoat: 1 }),
    )
    sphere.position.set(0.62, 0.66, 0.86)
    mark.add(sphere)

    const resize = () => {
      const box = host.getBoundingClientRect()
      const width = Math.max(1, host.clientWidth || box.width)
      const height = Math.max(1, host.clientHeight || box.height)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frameId
    const startedAt = performance.now()
    const render = now => {
      const elapsed = (now - startedAt) / 1000
      mark.rotation.y = reducedMotion ? -0.18 : Math.sin(elapsed * 0.65) * 0.24 - 0.18
      mark.rotation.x = reducedMotion ? 0.06 : Math.cos(elapsed * 0.5) * 0.07 + 0.06
      mark.position.y = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.035
      sphere.position.y = 0.66 + (reducedMotion ? 0 : Math.sin(elapsed * 1.8) * 0.035)
      renderer.render(scene, camera)
      frameId = window.requestAnimationFrame(render)
    }
    frameId = window.requestAnimationFrame(render)

    return () => {
      window.cancelAnimationFrame(frameId)
      observer.disconnect()
      tileGeometry.dispose()
      renderer.dispose()
      if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement)
      scene.traverse(object => {
        if (object.geometry && object.geometry !== tileGeometry) object.geometry.dispose()
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach(material => material.dispose())
        }
      })
    }
  }, [])

  return <span className={`three-logo ${className}`} ref={hostRef} role="img" aria-label="Swaply 3D logo">
    <span className="three-logo-fallback" aria-hidden="true">S</span>
  </span>
}
