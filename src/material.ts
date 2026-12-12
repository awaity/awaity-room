import * as T from 'three'

export type Decal = { kind: string; w: number; h: number; matrix: number[] }

export async function readRoom() {
  const res = await fetch('./room.bin')
  if (!res.ok || !res.body) throw Error('Room file missing')
  const data = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const [count, length, size] = new Uint32Array(data, 0, 3)
  const geo = new T.BufferGeometry()
  const pos = new Int16Array(data, 12, count * 3)
  geo.setAttribute(
    'position',
    new T.BufferAttribute(
      Float32Array.from(pos, (v) => v / 6000),
      3,
    ),
  )
  geo.setAttribute('normal', new T.BufferAttribute(new Int8Array(data, 12 + count * 6, count * 3), 3, true))
  geo.setAttribute('paint', new T.BufferAttribute(new Uint8Array(data, 12 + count * 9, count * 4), 4))
  geo.setAttribute('light', new T.BufferAttribute(new Uint8Array(data, 12 + count * 13, count * 3), 3))
  const index = new Uint32Array(data, 12 + count * 16, length)
  for (let i = 1; i < length; i++) index[i] += index[i - 1]
  geo.setIndex(new T.BufferAttribute(index, 1))
  const decals: Decal[] = JSON.parse(new TextDecoder().decode(new Uint8Array(data, data.byteLength - size)))
  return { geo, decals }
}

export function roomMaterial() {
  const data = new Uint8Array(256 * 256)
  crypto.getRandomValues(data)
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = T.LinearMipMapLinearFilter
  noise.magFilter = T.LinearFilter
  noise.generateMipmaps = noise.needsUpdate = true
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { noiseMap: { value: noise }, time: { value: 0 } },
    vertexShader: `
      attribute vec4 paint;
      attribute vec3 light;
      varying vec3 world,N,radiance,base;
      varying float style;
      void main(){
        world = position; N = normal; base = paint.rgb / 255.; style = paint.a;
        radiance = pow(light/96.,vec3(2.));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D noiseMap;
      uniform float time;
      varying vec3 world,N,radiance,base;
      varying float style;
      float grit(vec2 st){return texture2D(noiseMap,st).r-.5;}
      float beam(vec3 r,vec3 dir,float size){return pow(max(dot(r,normalize(dir)),0.),size);}
      void main(){
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 eye=normalize(cameraPosition-world);
        vec2 uv=vec2(world.x+world.z*.831,world.y-world.z*.766);
        float dust=grit(uv*4.)*.134+grit(uv*1.22)*.088+grit(uv*.22)*.049+grit(uv*.056)*.063;
        vec3 albedo=base;
        float gloss=.082;
        if(style<.5){
          dust+=grit(uv*vec2(.46,.022))*.056+grit(uv*.022)*.09;
        }else if(style<1.5){
          gloss=.31; dust*=.59;
        }else if(style<2.5){
          float knots=grit(uv*.036)*.053;
          dust+=.117*grit(vec2(world.x+world.y+knots*.32,world.z)*vec2(1.5,.044));
          gloss=.185;
        }else if(style<3.5){
          dust+=.05*grit(uv*vec2(.31,5.)); gloss=.021;
        }else if(style<4.5){
          gloss=.02;albedo*=1.37;
        }else{gl_FragColor=vec4(base,1.);return;}
        vec3 r=reflect(-eye,n);
        vec3 win=vec3(1.39,1.61,1.91)-world;
        vec3 red=vec3(-.884,1.36,.166)-world;
        float f=pow(1.-max(0.,dot(n,eye)),3.);
        float sky=beam(r,win,8.)*.46+beam(r,win,42.)*.54;
        float lamp=beam(r,red,34.);
        float pass=1.+.07*sin(world.z*6.-time*12.)*smoothstep(.4,1.4,world.x);
        vec3 light = radiance*vec3(1.,pass,pass);
        vec3 diffuse=albedo*sqrt(light)*.816;
        vec3 spec=(vec3(.46,.87,1.)*sky+vec3(1.,.32,.12)*lamp+vec3(.34,.44,.44)*f);
        vec3 col=diffuse*(1.+dust)+spec*gloss*min(1.,length(light));
        col=col*vec3(1.03,.987,.949)+vec3(.002,.009,.014);
        gl_FragColor=vec4(col,1.);
      }`,
  })
}
