// Glyph Node — vertex stage.
// Transforms to world space once so the fragment stage can build an
// analytic studio around the sculpture without any scene lights.

varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying vec3 vObjectPosition;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vObjectPosition = position;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
