/**
 * Bahan tanah liat: satu bahan buat semua permukaan (kulit, kain, rambut, logam, kilap),
 * sifatnya dibaca per titik dari atribut `aSurf`. Jadi satu bidak cuma sekali gambar.
 * Lampu tepi dan "tembus kulit" ngikutin Gasspol.
 */
import { BackSide, Color, MeshBasicMaterial, MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from "three";

const NOISE = `
float claySeed(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float clayNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(claySeed(i),claySeed(i+vec3(1,0,0)),f.x),mix(claySeed(i+vec3(0,1,0)),claySeed(i+vec3(1,1,0)),f.x),f.y),mix(mix(claySeed(i+vec3(0,0,1)),claySeed(i+vec3(1,0,1)),f.x),mix(claySeed(i+vec3(0,1,1)),claySeed(i+vec3(1,1,1)),f.x),f.y),f.z);}
float clayRelief(vec3 p){return clayNoise(p*vec3(120.,70.,120.))*.0014;}
`;

/** Tekstur halus dari posisi diam, jadi nempel terus walau badannya gerak. Ilang sendiri kalau dilihat jauh. */
const RELIEF = `{vec3 sp=-vViewPosition,px=dFdx(sp),py=dFdy(sp),qx=dFdx(vRest),qy=dFdy(vRest);
float fade=(1.-smoothstep(.0015,.008,max(length(qx),length(qy))))*vSurf.w;
if(fade>0.){float h0=clayRelief(vRest),hx=clayRelief(vRest+qx)-h0,hy=clayRelief(vRest+qy)-h0;
vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);normal=normalize(abs(det)*normal-fade*sign(det)*(hx*r1+hy*r2));}}`;

const GLOW = `{float facing=saturate(dot(normal,normalize(vViewPosition)));
float up=.35+.65*saturate(normal.y*.6+.5);
totalEmissiveRadiance+=clayRim*pow(1.-facing,3.)*up*(.3+diffuseColor.rgb);
totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.42,.3)*.14*max(vSurf.z,0.)*pow(1.-facing,1.5);
totalEmissiveRadiance+=diffuseColor.rgb*1.6*max(-vSurf.z,0.);
totalEmissiveRadiance+=diffuseColor.rgb*.09;}`;

/** Sisipan ke shader bawaan three.js; dipisah biar bisa dites tanpa layar. */
export function patchShader(shader: Pick<WebGLProgramParametersWithUniforms, "vertexShader" | "fragmentShader">): void {
  const after = (source: string, chunk: string, code: string): string => {
    const tag = `#include <${chunk}>`;
    if (!source.includes(tag)) throw new Error(`shader three.js berubah: ${tag} nggak ada`);
    return source.replace(tag, `${tag}\n${code}`);
  };
  shader.vertexShader = after(after(shader.vertexShader, "common", "attribute vec4 aSurf;\nvarying vec4 vSurf;\nvarying vec3 vRest;"), "begin_vertex", "vSurf=aSurf;\nvRest=position;");
  let fragment = after(shader.fragmentShader, "common", `uniform vec3 clayRim;\nvarying vec4 vSurf;\nvarying vec3 vRest;\n${NOISE}`);
  fragment = after(fragment, "roughnessmap_fragment", "roughnessFactor=vSurf.x;");
  fragment = after(fragment, "metalnessmap_fragment", "metalnessFactor=vSurf.y;");
  fragment = after(fragment, "normal_fragment_maps", RELIEF);
  shader.fragmentShader = after(fragment, "emissivemap_fragment", GLOW);
}

export function clayMaterial(rim: string, strength: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1 });
  const uniforms = { clayRim: { value: new Color(rim).multiplyScalar(strength) } };
  material.userData["rim"] = uniforms.clayRim.value;
  material.userData["lift"] = 0.09;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    patchShader(shader);
  };
  material.customProgramCacheKey = () => "clay";
  return material;
}

/** Garis tepi: badan yang sama digembungin dikit, cuma sisi belakangnya digambar. Bikin karakter lepas dari lantai. */
export function outlineMaterial(color: string, width: number): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color, side: BackSide });
  material.userData["inflate"] = width;
  material.onBeforeCompile = (shader) => {
    const tag = "#include <begin_vertex>";
    if (!shader.vertexShader.includes(tag)) throw new Error(`shader three.js berubah: ${tag} nggak ada`);
    shader.vertexShader = shader.vertexShader.replace(tag, `${tag}\ntransformed+=normalize(normal)*${width.toFixed(4)};`);
  };
  material.customProgramCacheKey = () => `garis-tepi-${width}`;
  return material;
}
