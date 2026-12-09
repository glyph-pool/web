// Glyph Node — ink and machined-metal shader.
// No textures, no scene lights: a procedural studio (softboxes, a single
// cobalt rim strip), GGX key specular, anisotropic brushing, a faint
// refraction term and ordered grain. Monochrome except the cobalt accent.

precision highp float;

uniform vec3 uBaseColor;
uniform float uMetalness;
uniform float uRoughness;
uniform float uAccentStrength;
uniform float uTransmission;
uniform float uAccentEnv;
uniform vec3 uAccent;
uniform float uTime;
uniform float uGrain;
uniform float uDither;
uniform float uGround;

varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying vec3 vObjectPosition;

const float PI = 3.141592653589793;

vec3 keyColor() {
  return vec3(1.0, 0.982, 0.952);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float softBand(float x, float a, float b, float softness) {
  return smoothstep(a - softness, a + softness, x) * (1.0 - smoothstep(b - softness, b + softness, x));
}

// A small ordered dither for smooth metal transitions.
float bayer2(vec2 p) {
  vec2 q = floor(mod(p, 2.0));
  if (q.x < 0.5) {
    return q.y < 0.5 ? 0.0 : 0.75;
  }
  return q.y < 0.5 ? 0.5 : 0.25;
}

// Analytic studio environment: a key softbox, a broad overhead, two cool
// chrome strips and one cobalt strip behind the object. Nothing else.
vec3 studioEnvironment(vec3 reflected, float roughness) {
  float phi = asin(clamp(reflected.y, -1.0, 1.0));
  float azimuth = atan(reflected.x, reflected.z);

  float key = softBand(phi, 0.18, 0.72, 0.15) *
              softBand(azimuth, -1.02, 0.8, 0.28);
  float front = softBand(phi, -0.42, 0.34, 0.28) *
                softBand(azimuth, -1.45, 1.45, 0.4);
  float overhead = softBand(phi, 1.02, 1.48, 0.18) *
                   softBand(azimuth, -PI, PI, 0.5);
  float fill = softBand(phi, -0.5, 0.55, 0.4) *
               softBand(azimuth, 1.1, 2.1, 0.5);
  float stripLeft = softBand(azimuth, -2.25, -1.95, 0.12) *
                    softBand(phi, -0.35, 0.65, 0.22);
  float stripRight = softBand(azimuth, 2.05, 2.35, 0.12) *
                     softBand(phi, -0.2, 0.7, 0.22);
  float cobaltStrip = softBand(azimuth, 2.7, 3.05, 0.16) *
                      softBand(phi, -0.1, 0.55, 0.2);

  vec3 color = vec3(0.06, 0.062, 0.066);
  color += keyColor() * key * 4.8;
  color += vec3(0.94, 0.92, 0.86) * front * 0.95;
  color += vec3(0.7, 0.75, 0.82) * overhead * 0.72;
  color += vec3(0.46, 0.5, 0.58) * fill * 0.5;
  color += vec3(0.6, 0.66, 0.76) * (stripLeft + stripRight) * 0.42;
  color += uAccent * cobaltStrip * 0.55 * uAccentEnv;

  // The floor half of the studio is darker; it gives metal a horizon line.
  color *= mix(0.45, 1.0, smoothstep(-0.95, -0.15, phi));

  vec3 blurred = vec3(0.26, 0.26, 0.27) * (0.7 + 0.3 * smoothstep(0.0, 0.55, phi));
  return mix(color, blurred, clamp(roughness * 0.72, 0.0, 0.68));
}

void main() {
  vec3 normal = normalize(vWorldNormal);
  vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
  float ndv = max(dot(normal, viewDirection), 1e-4);
  float fresnel = pow(1.0 - ndv, 5.0);
  float edge = pow(1.0 - ndv, 5.5);

  vec3 baseColor = uBaseColor;
  vec3 f0 = mix(vec3(0.045), baseColor, uMetalness);

  // One key light, GGX distribution and height-correlated visibility.
  vec3 keyDirection = normalize(vec3(-0.52, 0.86, 0.78));
  float ndl = max(dot(normal, keyDirection), 0.0);
  vec3 halfway = normalize(keyDirection + viewDirection);
  float ndh = max(dot(normal, halfway), 0.0);
  float alpha = max(uRoughness * uRoughness, 0.02);
  float alphaSquared = alpha * alpha;
  float denom = ndh * ndh * (alphaSquared - 1.0) + 1.0;
  float distribution = alphaSquared / max(PI * denom * denom, 1e-5);
  float lambda = ndl * sqrt(ndv * ndv * (1.0 - alpha) + alpha) +
                 ndv * sqrt(ndl * ndl * (1.0 - alpha) + alpha);
  float visibility = lambda > 1e-5 ? 2.0 * ndl * ndv / lambda : 0.0;
  vec3 specular = f0 * (distribution * visibility / (4.0 * ndv * max(ndl, 1e-4))) * keyColor() * 4.6;

  // Metal: environment reflection, sharp at low roughness.
  vec3 reflection = normalize(reflect(-viewDirection, normal));
  vec3 environment = studioEnvironment(reflection, uRoughness);
  vec3 metalResponse = environment * (f0 + (1.0 - f0) * fresnel);

  // Soft diffuse for the anodized parts, almost none on bare metal.
  float hemisphere = 0.18 + 0.28 * (normal.y * 0.5 + 0.5);
  vec3 diffuse = baseColor * (hemisphere + 0.75 * ndl) * (1.0 - uMetalness) * 0.7;

  // A restrained refraction: the accent and rough parts bend the studio
  // slightly, so edges feel like glass over metal rather than a flat tint.
  vec3 refracted = refract(-viewDirection, normal, mix(0.88, 0.7, uRoughness));
  refracted += normal * 0.04;
  vec3 refractedLight = studioEnvironment(normalize(refracted), 0.18);
  float refractionAmount = uTransmission * pow(1.0 - ndv, 2.0);
  vec3 transmission = refractedLight * mix(baseColor, uAccent, 0.4) * refractionAmount;

  // Fine object-space streaks: machined brushing, not a texture.
  float streak = 0.5 + 0.5 * sin(vObjectPosition.y * 520.0 + vObjectPosition.x * 96.0 +
                                 6.0 * hash21(floor(vObjectPosition.xz * 280.0)));
  float brushed = 1.0 + (streak - 0.5) * 0.075 * uMetalness;
  float turning = 1.0 + 0.028 * sin(length(vObjectPosition.xz) * 1650.0);

  vec3 color = (metalResponse + specular + diffuse) * brushed * turning + transmission;

  // Undersides settle into the paper a little; this is the shadow language.
  color *= 0.84 + 0.16 * smoothstep(-0.75, 0.5, normal.y);

  // Cobalt only on the edge; it never floods a face.
  color += uAccent * edge * uAccentStrength * 0.9;

  // Ink contour: a fine dark line on paper, a pale metal line on ink grounds.
  vec3 contour = mix(vec3(0.58, 0.61, 0.66), vec3(0.012, 0.013, 0.016), uGround);
  color = mix(color, contour, edge * mix(0.24, 0.52, uGround));

  // Paper gets a touch more contrast; ink keeps the highlights alive.
  color *= mix(1.08, 1.02, uGround);

  // Film grain and ordered dither before tone mapping.
  float grain = hash21(gl_FragCoord.xy + floor(uTime * 12.0) * 19.37) - 0.5;
  color += grain * uGrain;
  color += (bayer2(gl_FragCoord.xy) - 0.5) * (uDither / 255.0);

  gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
