export const SUPPORTED_SCENE_EFFECTS = [
  'shake',
  'waterripple',
  'waterwaves',
  'foliage',
  'scroll',
  'pulse',
  'godrays',
  'bloom',
  'blur',
  'tint',
  'blend',
  'mask',
] as const;

export type SceneEffectType = (typeof SUPPORTED_SCENE_EFFECTS)[number];

export const SCENE_EFFECT_ID: Record<SceneEffectType, number> = {
  shake: 1,
  waterripple: 2,
  waterwaves: 3,
  foliage: 4,
  scroll: 5,
  pulse: 6,
  godrays: 7,
  bloom: 8,
  blur: 9,
  tint: 10,
  blend: 11,
  mask: 12,
};

export const SCENE_QUAD_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_pos;
layout(location = 1) in vec2 a_uv;

uniform vec2 u_ortho;
uniform vec2 u_origin;
uniform vec2 u_size;
uniform vec2 u_scale;
uniform float u_rotation;
uniform vec2 u_parallax;
uniform vec4 u_uvRect; // x, y, w, h

out vec2 v_uv;
out vec2 v_maskUv;

void main() {
  vec2 centered = (a_pos - 0.5) * u_size * u_scale;
  float c = cos(u_rotation);
  float s = sin(u_rotation);
  vec2 rotated = vec2(centered.x * c - centered.y * s, centered.x * s + centered.y * c);
  vec2 world = u_origin + rotated + u_parallax;
  vec2 ndc = (world / max(u_ortho, vec2(1.0))) * 2.0 - 1.0;
  gl_Position = vec4(ndc, 0.0, 1.0);
  v_uv = u_uvRect.xy + a_uv * u_uvRect.zw;
  v_maskUv = a_uv;
}
`;

export const SCENE_LAYER_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
in vec2 v_maskUv;

uniform sampler2D u_tex;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform int u_effectId;
uniform float u_time;
uniform float u_alpha;
uniform float u_strength;
uniform float u_speed;
uniform float u_audioLevel;
uniform vec3 u_tintColor;
uniform vec2 u_texelSize;

out vec4 outColor;

vec4 sampleBlur(vec2 uv, float radius) {
  vec2 d = u_texelSize * radius;
  vec4 acc = texture(u_tex, uv) * 0.25;
  acc += texture(u_tex, uv + vec2(d.x, 0.0)) * 0.125;
  acc += texture(u_tex, uv - vec2(d.x, 0.0)) * 0.125;
  acc += texture(u_tex, uv + vec2(0.0, d.y)) * 0.125;
  acc += texture(u_tex, uv - vec2(0.0, d.y)) * 0.125;
  acc += texture(u_tex, uv + d) * 0.0625;
  acc += texture(u_tex, uv - d) * 0.0625;
  acc += texture(u_tex, uv + vec2(d.x, -d.y)) * 0.0625;
  acc += texture(u_tex, uv + vec2(-d.x, d.y)) * 0.0625;
  return acc;
}

void main() {
  float maskWeight = u_hasMask == 1 ? texture(u_mask, v_maskUv).r : 1.0;
  float t = u_time * max(u_speed, 0.05);
  float amp = u_strength * maskWeight;
  vec2 uv = v_uv;

  // 1: shake
  if (u_effectId == 1) {
    uv += vec2(sin(t * 7.3 + uv.y * 12.0), cos(t * 6.1 + uv.x * 11.0)) * 0.008 * amp;
  }
  // 2: waterripple
  else if (u_effectId == 2) {
    vec2 c = uv - 0.5;
    float dist = length(c);
    uv += normalize(c + 1e-4) * sin(dist * 34.0 - t * 4.0) * 0.009 * amp;
  }
  // 3: waterwaves
  else if (u_effectId == 3) {
    uv.x += sin(uv.y * 22.0 + t * 2.5) * 0.012 * amp;
    uv.y += cos(uv.x * 16.0 + t * 1.9) * 0.006 * amp;
  }
  // 4: foliage
  else if (u_effectId == 4) {
    float sway = sin(t * 1.8 + uv.y * 5.0 + uv.x * 3.0) * (1.0 - uv.y);
    uv.x += sway * 0.018 * amp;
  }
  // 5: scroll
  else if (u_effectId == 5) {
    uv = fract(uv + vec2(t * 0.08 * amp, 0.0));
  }

  vec4 color = u_effectId == 9
    ? sampleBlur(uv, max(1.0, 4.0 * amp))
    : texture(u_tex, uv);

  // 6: pulse
  if (u_effectId == 6) {
    float pulse = 1.0 + (sin(t * 3.2) * 0.18 + u_audioLevel * 0.35) * amp;
    color.rgb *= pulse;
  }
  // 7: godrays
  else if (u_effectId == 7) {
    vec2 lightPos = vec2(0.5, 0.15);
    vec2 delta = (uv - lightPos) * (0.04 * amp);
    vec3 rays = vec3(0.0);
    vec2 sampleUv = uv;
    for (int i = 0; i < 6; i++) {
      sampleUv -= delta;
      vec3 s = texture(u_tex, clamp(sampleUv, 0.0, 1.0)).rgb;
      rays += s * (1.0 - float(i) / 6.0);
    }
    color.rgb += rays * 0.12 * amp;
  }
  // 8: bloom
  else if (u_effectId == 8) {
    vec4 blurred = sampleBlur(uv, 3.0);
    float luma = dot(blurred.rgb, vec3(0.299, 0.587, 0.114));
    color.rgb += blurred.rgb * smoothstep(0.55, 1.0, luma) * 0.85 * amp;
  }
  // 10: tint
  else if (u_effectId == 10) {
    color.rgb = mix(color.rgb, color.rgb * u_tintColor, clamp(amp, 0.0, 1.0));
  }
  // 11: blend
  else if (u_effectId == 11) {
    color.rgb = mix(color.rgb, u_tintColor, clamp(amp * 0.5, 0.0, 1.0));
  }
  // 12: mask
  else if (u_effectId == 12) {
    color.a *= maskWeight;
  }

  color.a *= u_alpha;
  outColor = color;
}
`;

export const SCENE_PARTICLE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec4 a_particle; // x, y, size, alpha

uniform vec2 u_ortho;
uniform vec2 u_parallax;

out float v_alpha;

void main() {
  vec2 world = a_particle.xy + u_parallax;
  vec2 ndc = (world / max(u_ortho, vec2(1.0))) * 2.0 - 1.0;
  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = max(1.0, a_particle.z);
  v_alpha = a_particle.w;
}
`;

export const SCENE_PARTICLE_FRAG = `#version 300 es
precision highp float;

in float v_alpha;
uniform vec3 u_color;

out vec4 outColor;

void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float dist = length(c) * 2.0;
  if (dist > 1.0) discard;
  float soft = smoothstep(1.0, 0.15, dist);
  outColor = vec4(u_color, soft * v_alpha);
}
`;
