export const AVATAR_HEIGHT = 1.72;

// Layered paint on an almost-flat prop keeps the profile visible beside an emote.
export function createPracticeSword(T, instructor) {
  const group = new T.Group();
  const blade = new T.Group();
  group.add(blade);
  const length = instructor ? .81 : .92;
  function layer(points, color, z, parent=group) {
    const shape = new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)));
    const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({
      color, side:T.DoubleSide
    }));
    mesh.position.z = z;
    parent.add(mesh);
  }
  const outline = [[.05,-.05],[length-.14,-.038],[length,-.01],[length+.012,.007],
    [length-.17,.041],[.12,.055],[.05,.042]];
  layer(outline,0x404952,0,blade);
  layer([[.075,.004],[length+.003,.004],[length-.16,.036],[.116,.048]],0xb8c2c5,.002,blade);
  layer([[.08,-.041],[length-.15,-.029],[length-.01,.001],[.099,-.008]],0x717d83,.003,blade);
  layer([[.12,.012],[length-.14,.012],[length-.07,.013],[.13,.02]],0xe4e5de,.004,blade);
  layer([[-.227,-.037],[.071,-.035],[.085,.025],[.045,.044],[-.227,.043],[-.25,.02],[-.25,-.02]],
    instructor?0x39271f:0x22262a,.005);
  for(let i=0;i<7;i++){
    const x=-.203+i*.034;
    layer([[x,-.031],[x+.012,-.03],[x+.006,.037],[x-.005,.038]],
      instructor?0x6d5040:0x4b4e50,.007);
  }
  layer([[.028,-.082],[.083,-.062],[.102,-.028],[.094,.051],[.054,.077],[.021,.068]],
    instructor?0x968270:0x8f9ba1,.008);
  layer([[-.246,-.038],[-.21,-.036],[-.21,.044],[-.248,.046],[-.263,.022],[-.263,-.018]],0xb39c76,.01);

  // The glove shares the same pivot as the grip, including on flat emotes
  // whose original artwork has no hands.
  layer([[-.189,-.059],[-.108,-.066],[-.064,-.028],[-.07,.043],[-.124,.061],
    [-.179,.052],[-.209,.014]],0x292723,.012);
  layer([[-.186,.018],[-.165,.043],[-.116,.046],[-.079,.022],[-.122,.012]],0x5b5247,.014);
  return {group,blade};
}
