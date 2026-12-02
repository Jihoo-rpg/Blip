// 하늘 · 해 · 조명 (부드러운 그림자, 반구광). 그림자 범위는 플레이어 주변만 따라다님
const T = window.THREE;
export class Sky {
  constructor(scene, renderer) {
    this.scene = scene;
    const geo = new T.SphereGeometry(1, 32, 16);
    this.uni = { top: { value: new T.Color('#4f8fd6') }, mid: { value: new T.Color('#a9d0f0') }, bot: { value: new T.Color('#e8eef0') }, sunDir: { value: new T.Vector3(.4, .8, .3).normalize() } };
    const mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.uni,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 top, mid, bot, sunDir; varying vec3 vP;
        void main(){ float h = vP.y; vec3 c = h > 0. ? mix(mid, top, pow(clamp(h,0.,1.), .6)) : mix(mid, bot, clamp(-h*4.,0.,1.));
          float s = max(dot(vP, sunDir), 0.); c += vec3(1.,.92,.75) * (pow(s, 400.) * 2. + pow(s, 12.) * .18);
          gl_FragColor = vec4(c, 1.); }` });
    this.dome = new T.Mesh(geo, mat); this.dome.renderOrder = -1; scene.add(this.dome);
    // 구름: 낮은 반투명 덩어리
    const cm = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
    this.clouds = new T.Group();
    for (let i = 0; i < 14; i++) { const c = new T.Group(); for (let k = 0; k < 5; k++) { const s = new T.Mesh(new T.IcosahedronGeometry(1, 2), cm); s.scale.set(6 + Math.random() * 6, 2.2 + Math.random() * 1.6, 5 + Math.random() * 4); s.position.set(k * 5 - 10 + Math.random() * 3, Math.random() * 1.5, Math.random() * 4 - 2); c.add(s); } const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 60; c.position.set(Math.cos(a) * r, 55 + Math.random() * 25, Math.sin(a) * r); c.rotation.y = Math.random() * 3; this.clouds.add(c); }
    scene.add(this.clouds);
    this.hemi = new T.HemisphereLight(0xcfe6ff, 0x6b5a45, .55); scene.add(this.hemi);
    this.sun = new T.DirectionalLight(0xfff1dc, 1.35); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); const sc = this.sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 140;
    this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .02; this.sun.shadow.radius = 3;
    scene.add(this.sun); scene.add(this.sun.target);
    this.fill = new T.DirectionalLight(0xbcd2ff, .25); this.fill.position.set(-30, 20, -20); scene.add(this.fill);
    scene.fog = new T.Fog(0xcbdbe6, 80, 260);
  }
  setShadow(size) { this.sun.castShadow = size > 0; if (size > 0) { this.sun.shadow.mapSize.set(size, size); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } } }
  setRenderDist(d) { this.scene.fog.far = d; this.scene.fog.near = d * .35; this.dome.scale.setScalar(d + 120); } // 하늘은 항상 카메라 먼 평면 안쪽
  follow(x, z, t) {
    const d = this.uni.sunDir.value; this.sun.position.set(x + d.x * 60, d.y * 60, z + d.z * 60); this.sun.target.position.set(x, 0, z);
    this.clouds.rotation.y = t * .004; this.dome.position.set(x, 0, z);
  }
}
