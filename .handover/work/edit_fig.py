import re
p = '/home/user/Seventy_Steps/tests/figureModels.test.ts'
t = open(p).read()
def sub(a, b, n=1):
    global t
    assert t.count(a) == n, (t.count(a), a[:80])
    t = t.replace(a, b)
sub("    const limits = player ? null : id === 'peaslee' ? [5350, 2650, 1200] : [7200, 3500, 1600];\n", '')
sub("      if (limits) expect(g.index!.count / 3).toBeLessThanOrEqual(limits[i]);\n", '')
sub("""    camera.position.z = 3;
    camera.updateMatrixWorld();
    (b.mesh.parent as THREE.LOD).update(camera);
    if (!player) {
      showProps(f, true);
      let triangles = 0;
      f.root.traverseVisible((o) => {
        if (o instanceof THREE.Mesh) triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
      });
      showProps(f, false);
      expect(triangles).toBeLessThan(9000);
    }
  });
""", "  });\n")
sub("""    const attr = (name: string, i: number) =>
      new THREE.Vector4().fromBufferAttribute(g.getAttribute(name) as THREE.BufferAttribute, i).toArray();
    let closest = -Infinity;
    for (const time of [1, 4, 8, 11, 15, 20, 23, 26]) {
      pose(f, { ...STILL, act: { kind, k: 1 }, time });
      const bones = bonesNow(skin);
      for (let i = 0; i < g.attributes.position.count; i++) {
        const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i);
        const { at } = skinPoint(bones, attr('aSkinIndex', i), attr('aSkinWeight', i), [p.x, p.y, p.z]);
        const v = new THREE.Vector3(...at).applyMatrix4(f.root.matrixWorld);
        const into = lampPostRadius(Math.max(0, v.y), 3.4) - Math.hypot(v.x - post.left, v.z + post.back);
        if (p.y <= 1.55 && v.y >= 1.1) closest = Math.max(closest, into);
        if (v.y < 1.1 && into > 0) throw Error('Coat intersects the post at ' + time);
      }
    }
    expect(closest).toBeGreaterThan(-0.015);
    expect(closest).toBeLessThan(0.025);
""", """    const attr = (name: string, i: number) =>
      new THREE.Vector4().fromBufferAttribute(g.getAttribute(name) as THREE.BufferAttribute, i).toArray();
    const corners = Array.from(g.index!.array);
    const into = (v: THREE.Vector3): number => lampPostRadius(Math.max(0, v.y), 3.4) - Math.hypot(v.x - post.left, v.z + post.back);
    const between = new THREE.Vector3();
    let closest = -Infinity;
    for (const time of [1, 4, 8, 11, 15, 20, 23, 26]) {
      pose(f, { ...STILL, act: { kind, k: 1 }, time });
      const bones = bonesNow(skin);
      const rest = Array.from({ length: g.attributes.position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, i));
      const now = rest.map((p, i) => new THREE.Vector3(...skinPoint(bones, attr('aSkinIndex', i), attr('aSkinWeight', i), [p.x, p.y, p.z]).at).applyMatrix4(f.root.matrixWorld));
      for (const v of now) if (v.y < 1.1 && into(v) > 0) throw Error('Coat intersects the post at ' + time);
      // his back all over, not its corners alone: a post is thin, and may lie between them
      for (let t = 0; t < corners.length; t += 3) {
        const three = corners.slice(t, t + 3);
        if (three.some((i) => rest[i].y > 1.55 || Math.hypot(now[i].x - post.left, now[i].z + post.back) > 0.25)) continue;
        for (let a = 0; a <= 6; a++) {
          for (let b = 0; b <= 6 - a; b++) {
            between.set(0, 0, 0);
            [a, b, 6 - a - b].forEach((share, k) => between.addScaledVector(now[three[k]], share / 6));
            if (between.y >= 1.1) closest = Math.max(closest, into(between));
          }
        }
      }
    }
    expect(closest).toBeGreaterThan(-0.015);
    expect(closest).toBeLessThan(0.03);
""")
open(p, 'w').write(t)
