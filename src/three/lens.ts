// Depth of field: the face in focus, the room behind it soft. Only used on High.
import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const FRAG = `uniform sampler2D tDiffuse,tDepth; uniform vec2 uCam,uPx; uniform float uDist,uBlur; varying vec2 vUv;
float dist(vec2 u){ float z=texture2D(tDepth,u).x; return uCam.x*uCam.y/(uCam.y-z*(uCam.y-uCam.x)); }
// Circle of confusion, 0..1. A sharp zone around the subject keeps the whole head clear.
float soft(float d){ return clamp((abs(d-uDist)-.16-.05*uDist)/max(d,.2)*1.5,0.,1.)*uBlur; }
void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float d0=dist(vUv),s0=soft(d0),w=1.;
for(int i=1;i<=22;i++){ float f=float(i),a=f*2.39996,r=sqrt(f/22.); vec2 u=vUv+vec2(cos(a),sin(a))*r*uPx; float d=dist(u),s=soft(d);
// Things behind may not smear over something sharp in front, and sharp things may not leak into the blur.
float k=smoothstep(r-.18,r+.02,d>d0?min(s,s0*1.2):s); c+=min(texture2D(tDiffuse,u).rgb,vec3(6.))*k; w+=k; }
gl_FragColor=vec4(c/w,1.); }`;

export class LensPass extends ShaderPass {
  constructor(private cam: THREE.PerspectiveCamera) {
    super({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uCam: { value: new THREE.Vector2(0.05, 100) }, uPx: { value: new THREE.Vector2() }, uDist: { value: 3 }, uBlur: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FRAG });
  }
  focus(dist: number, blur: number): void { this.uniforms.uDist.value = dist; this.uniforms.uBlur.value = blur; this.enabled = blur > 0.02; }
  override render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget, dt: number, mask: boolean): void {
    this.uniforms.tDepth.value = read.depthTexture; this.uniforms.uCam.value.set(this.cam.near, this.cam.far); this.uniforms.uPx.value.set((0.013 * read.height) / read.width, 0.013);
    super.render(r, write, read, dt, mask);
  }
}
