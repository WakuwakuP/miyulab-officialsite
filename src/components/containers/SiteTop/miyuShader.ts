import { type Vector2 } from 'three'
import { cues, framingTime, layoutTime } from './motion'

// Match the poster gradient in SiteTop.module.css. WebGL measures from the
// bottom of the drawing buffer, before CSS scales the character into place.
const articleFade = { bottom: 0.14, top: 0.36 }
const profileFade = { bottom: 0.02, top: 0.19 }
const fadeMargin = 0.01

export function frameFade(
  fade: Vector2,
  time: number,
  stacked: boolean,
  size: number,
) {
  if (!stacked) return fade.set(-1, 1)
  const progress = layoutTime(framingTime(time, stacked))
  const latest = Math.max(0, 1 - Math.abs(progress - cues.latest))
  const profile = Math.max(0, 1 - Math.abs(progress - cues.profile))
  const bottom =
    articleFade.bottom * latest + profileFade.bottom * profile - fadeMargin
  const top = articleFade.top * latest + profileFade.top * profile
  return fade.set(bottom * size, 1 / ((top - bottom) * size))
}

// One unlit program for the whole rig. The illustration textures and the
// palette below use display-space colours, as in the original posters.
export const miyuVertex = `
  #include <common>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  varying vec2 texCoords;
  varying vec3 viewNormal;
  void main() {
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    viewNormal = normalMatrix * objectNormal;
    texCoords = uv;
  }
`

export const surfaces: Record<string, number> = {
  Ears: 2,
  Face: 3,
  Hair: 2,
  HairCap: 1,
  Hoodie: 5,
  Iris: 8,
  Lashes: 9,
  Legs: 6,
  Liner: 9,
  Locks: 2,
  Shoes: 5,
  Skin: 4,
  Skirt: 5,
  Stockings: 7,
}

export const miyuFragment = `
  uniform sampler2D illustration;
  uniform vec2 fade;
  uniform int surface;
  uniform bool overlay;
  varying vec2 texCoords;
  varying vec3 viewNormal;

  void main() {
    vec4 texel = texture2D(illustration, texCoords, surface == 9 ? -0.65 : 0.0);
    if (surface == 9) texel.a = smoothstep(0.02, 0.78, texel.a);
    if (texel.a < (overlay ? 0.016 : 0.49)) discard;
    vec3 c = texel.rgb;
    vec3 n = normalize(viewNormal) * (gl_FrontFacing ? 1.0 : -1.0);
    float diffuse = dot(n, vec3(-0.49, 0.70, 0.52));
    float light = 0.64 * smoothstep(-0.04, 0.10, diffuse) + 0.36 * max(diffuse, 0.0);
    float edge = clamp(1.0 - n.z, 0.0, 1.0);
    float rim = edge * edge * (0.25 + max(0.0, n.x * 0.9 + n.y * 0.6));
    float fill = edge * edge * clamp(0.38 - n.x * 0.8 + n.y * 0.4, 0.0, 1.0);
    if (surface == 1 || surface == 2) {
      if (surface == 1) c *= vec3(0.31, 0.278, 0.425);
      float shine = smoothstep(0.52, 0.96, n.y) * smoothstep(0.1, 0.4, diffuse);
      float purple = clamp((c.r - 0.188) * 9.69, 0.0, 1.0) * clamp((c.b - c.r) * 8.92, 0.0, 1.0);
      c *= vec3(0.6, 0.6, 0.68) + 0.52 * light;
      c += (rim * vec3(29,82,94) + fill * vec3(69,52,88)
          + shine * vec3(21,21,28) + purple * vec3(19,9,43)) / 255.0;
    } else if (surface == 3 || surface == 4 ||
                (surface == 6 && texCoords.y > 0.49 && texCoords.y < 0.634)) {
      float shadow = (1.0 - smoothstep(-0.3, 0.02, diffuse)) * (surface == 3 ? 0.34 : 1.0);
      c *= vec3(1.027, 0.993, 1.02) - shadow * vec3(0.055, 0.185, 0.135);
      c += rim * vec3(13,23,31) / 255.0;
    } else if (surface >= 5 && surface <= 7) {
      if (surface == 7 || (surface == 6 && texCoords.y > 0.634)) c *= vec3(0.1, 0.105, 0.129);
      if (c.g > c.r * 1.45) {
        c *= vec3(0.6, 1.18, 1.12);
      } else {
        c *= vec3(0.55, 0.59, 0.695) + 0.57 * light;
        c += (rim * vec3(24,79,91) + fill * vec3(40,45,59)) / 255.0;
      }
    } else if (surface == 8) {
      c *= vec3(1.12, 1.0, 1.06);
    }
    // Opaque materials write directly to the premultiplied drawing buffer.
    // The eye overlays use Three's normal alpha blending.
    float opacity = clamp((gl_FragCoord.y - fade.x) * fade.y, 0.0, 1.0);
    gl_FragColor = overlay ? vec4(c, texel.a * opacity) : vec4(c, 1.0) * opacity;
  }
`
