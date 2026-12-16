/**
 * Exercise the world shader in WebGL2 without loading a level.
 * With Vite running and Playwright installed, run node tools/pbr_check.mjs 5173.
 */
const pw = await import(process.env.PLAYWRIGHT ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    if (m.type() === 'log') console.log(m.text());
  });
  await page.route('**/swatches', (route) => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">',
  }));
  await page.goto(`http://127.0.0.1:${Number(process.argv[2] ?? 5173)}/swatches`);
  await page.evaluate(async () => {
    window.__DEMO__ = false;
    window.__VERSION__ = 'test';
    const THREE = await import('/@id/three');
    const { worldUniforms: u, createWorldMaterial } = await import('/src/render/worldMaterial.ts');
    const { moving } = await import('/src/render/motion.ts');
    const { alignGrain } = await import('/src/render/grainAxis.ts');
    const { hangCloth } = await import('/src/render/curtainCloth.ts');
    const { clothGeometry, layCloth } = await import('/src/render/curtainMesh.ts');
    const { doorParts } = await import('/src/render/doorShapes.ts');
    const { DOOR_LOOKS } = await import('/src/data/doors.ts');
    const { lootSkeleton, put } = await import('/src/render/lootKit.ts');
    const renderer = new THREE.WebGLRenderer();
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.28, 0.28, 0.28, -0.28, 0.1, 10);
    const plane = new THREE.PlaneGeometry(1.6, 1.6, 4, 4);
    plane.setAttribute('color', new THREE.BufferAttribute(new Float32Array(plane.attributes.position.count * 3).fill(1), 3));
    const mesh = new THREE.Mesh(plane);
    scene.add(mesh);
    u.uLightDir.value.set(-0.9, 0.32, 0.4).normalize();
    u.uLightColor.value.set(0.61, 0.65, 0.76);
    u.uLanternColor.value.set(0.28, 0.225, 0.175);
    u.uLanternPos.value.set(0.3, 0.4, 0.7);
    const side = 128;
    const target = new THREE.WebGLRenderTarget(side, side);
    renderer.setRenderTarget(target);
    const assert = (ok, message) => { if (!ok) throw Error(message); };
    const draw = () => {
      renderer.render(scene, camera);
      const data = new Uint8Array(side * side * 4);
      renderer.readRenderTargetPixels(target, 0, 0, side, side, data);
      const gl = renderer.getContext();
      assert(gl.getError() === gl.NO_ERROR, 'WebGL error reading shader output');
      return data;
    };
    const reset = () => {
      camera.position.set(0, 0, 2);
      camera.rotation.set(0, 0, 0);
      camera.zoom = 2;
      camera.updateProjectionMatrix();
      u.uTime.value = 0;
      mesh.geometry = plane.clone();
      mesh.position.set(0, 0, 0);
      mesh.rotation.set(0, 0, 0);
      mesh.scale.setScalar(1);
    };
    const metal = () => createWorldMaterial({ texture: 'cloth', neutralCloth: true, finish: 'metal' });
    // Inspect the computed surface before lighting and post-processing.
    const probe = (material, output = 'vec4(vec3(surface.roughness), grainShare)') => {
      const source = material.fragmentShader;
      material.fragmentShader = source.replace(/gl_FragColor = vec4\(mix\(col, uFogColor.*;/, `gl_FragColor = ${output};`);
      assert(source !== material.fragmentShader, 'Missing fragment output');
      material.needsUpdate = true;
      mesh.material = material;
    };

    // Track the same points with the camera while the model or its vertices move.
    for (const kind of ['door', 'loot', 'move', 'cloth']) {
      reset();
      let cloth;
      if (kind === 'door') probe(doorParts(DOOR_LOOKS.crypt, 2, 3).solid);
      if (kind === 'loot') {
        const f = lootSkeleton();
        probe(put(f, f.root, mesh.geometry, 'wood').material);
      }
      if (kind === 'move') {
        moving(mesh.geometry, { pivot: [0, 0, 0], axis: [0, 0, 1], spin: Math.PI / 2, bob: 0.5, bobRate: Math.PI / 2 });
        probe(createWorldMaterial({ texture: 'stone', move: true }));
      }
      if (kind === 'cloth') {
        cloth = hangCloth(-1, 1, 2, 1);
        mesh.geometry = clothGeometry(cloth, [1, 1, 1], [1, 1, 1]);
        camera.position.y = 1;
        probe(doorParts(DOOR_LOOKS.dream, 2, 3).solid);
      }
      const before = draw();
      if (kind === 'move') {
        camera.rotation.z = Math.PI / 2;
        camera.position.y = 0.5;
        u.uTime.value = 1;
      } else if (cloth) {
        for (let i = 0; i < cloth.pos.length; i += 3) cloth.pos[i] += 0.5;
        layCloth(mesh.geometry, cloth);
        camera.position.x = 0.5;
      } else {
        mesh.rotation.z = camera.rotation.z = Math.PI / 2;
        mesh.position.x = camera.position.x = 3;
        if (kind === 'loot') {
          mesh.scale.setScalar(0.5);
          camera.zoom = 4;
          camera.updateProjectionMatrix();
        }
      }
      const after = draw();
      const error = before.reduce((sum, v, i) => sum + Math.abs(v - after[i]), 0) / before.length;
      const rough = before.filter((_, i) => i % 4 === 0);
      assert(error < 0.06 && Math.max(...rough) - Math.min(...rough) > 5, `${kind} grain slipped or disappeared`);
    }

    reset();
    for (const material of [createWorldMaterial({ texture: 'wood' }), metal()]) {
      probe(material);
      for (const wide of [true, false]) {
        mesh.geometry = alignGrain(new THREE.PlaneGeometry(wide ? 2 : 0.4, wide ? 0.4 : 2, 8, 8), material);
        const data = draw();
        let x = 0, y = 0;
        const stride = side * 4;
        for (let i = 0; i < data.length - stride; i += 4) {
          if (i % stride === stride - 4) continue;
          x += Math.abs(data[i] - data[i + 4]);
          y += Math.abs(data[i] - data[i + stride]);
        }
        assert(wide ? x * 2 < y : y * 2 < x, 'Grain should vary more across the piece than along it');
      }
    }

    reset();
    probe(metal());
    mesh.geometry = new THREE.PlaneGeometry(64, 64);
    for (const pixel of [0.035, 0.06, 0.09, 0.12, 0.19]) {
      camera.zoom = (camera.right - camera.left) / side / pixel;
      camera.updateProjectionMatrix();
      const data = draw();
      assert(data[3] === 255 && Math.abs(data[0] / 255 - 0.426) < 0.005, 'Distant metal changed finish');
    }

    reset();
    for (const material of [createWorldMaterial({ texture: 'rock' }), createWorldMaterial({ texture: 'wood' }), metal()]) {
      mesh.material = material;
      const before = draw();
      material.uniforms.uEmissive.value = 0.00001;
      const after = draw();
      assert(before.every((v, i) => Math.abs(v - after[i]) <= 1), 'Lighting jumped at the onset of emission');
    }

    // Use uTime as the integer origin of a grid in the finest metal octave.
    probe(createWorldMaterial({ texture: 'stone' }), `vec4(vec3(
      grainHash(floor(gl_FragCoord.xy) + vec2(uTime, 0)) ==
      grainHash(floor(gl_FragCoord.xy) + vec2(uTime + 97.0, 0)) ? 1.0 : 0.0), 1.0)`);
    for (const km of [-8, -6, -1, 1, 6, 8]) {
      u.uTime.value = km * 291000;
      const data = draw();
      const matches = data.filter((v, i) => i % 4 === 0 && v === 255).length;
      assert(matches < 4 && data[3] === 255, `97-cell repetition at ${km} km`);
    }
  });
  if (errors.length) throw Error(errors.join('\n'));
  console.log('Passed WebGL grain motion, direction, distance, emission and repetition checks.');
} finally {
  await browser.close();
}
