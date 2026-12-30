export function createKernel(T,root) {
    const body = new T.Group();
    const geometry = new T.SphereGeometry(1, 12, 8);
    const puff = new T.MeshStandardMaterial({color:0xffedbc, roughness:.72, emissive:0x332615, emissiveIntensity:.5});
    const hull = new T.MeshStandardMaterial({color:0xb36930, roughness:.78, emissive:0x241404, emissiveIntensity:.5});
    for (const [x,y,z,a,b,c] of [[-.031,.017,.014,.033,.037,.028],
      [.022,.02,.013,.036,.035,.031], [-.013,-.024,.017,.035,.028,.03], [.005,.007,-.024,.034,.03,.032]]) {
      const lobe = new T.Mesh(geometry, puff);
      lobe.position.set(x,y,z);
      lobe.scale.set(a,b,c);
      body.add(lobe);
    }
    const seed = new T.Mesh(geometry, hull);
    seed.scale.set(.029,.03,.023);
    seed.position.set(.021,-.021,.03);
    body.add(seed);
    root.add(body);
    return {
      move(u,v,z,angle) {
        body.position.set(u,z / Math.sqrt(5400),v);
        body.rotation.set(angle * .61, .25, angle);
        body.visible = true;
      },
      hide() { body.visible = false; },
    };
}
