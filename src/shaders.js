/* Every shader, by name. Origin of each one: THIRD_PARTY.md. `raw` keeps the GLSL exactly as written. */
const raw = String.raw;
export const shaders = {};

shaders['shaders/_noise.glsl'] = raw`// Ruido del fondo (tela de lino o papel de pastel), compartido por la pintura y el pastel. p en píxeles CSS.
float frpHash (vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}
float frpNoise (vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(frpHash(i), frpHash(i + vec2(1.0, 0.0)), u.x),
               mix(frpHash(i + vec2(0.0, 1.0)), frpHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float frpPaper (vec2 p) {
    return frpNoise(p * 0.32) * 0.45 + frpNoise(p * 0.85 + 3.7) * 0.33 + frpNoise(p * 2.1 + 9.2) * 0.22;
}
float frpTela (vec2 p) {
    vec2 g = p / 3.0;
    vec2 cell = floor(g);
    vec2 f = fract(g);
    float jx = frpHash(vec2(cell.x, 7.0)) * 0.3;
    float jy = frpHash(vec2(13.0, cell.y)) * 0.3;
    float warp = (1.0 - pow(abs(2.0 * f.x - 1.0), 2.0)) * (0.7 + jx) * (0.5 + 0.5 * sin(3.14159 * f.y));
    float weft = (1.0 - pow(abs(2.0 * f.y - 1.0), 2.0)) * (0.7 + jy) * (0.5 + 0.5 * sin(3.14159 * f.x));
    float over = mod(cell.x + cell.y, 2.0);
    return mix(warp, weft, over) * 0.8 + frpNoise(p * 0.5) * 0.2;
}
float frpGround (vec2 p, float type) {
    return type < 0.5 ? frpTela(p) : frpPaper(p);
}
`;

shaders['shaders/advect.frag'] = raw`precision highp float;

varying vec2 v_coordinates;

uniform sampler2D u_velocityTexture;
uniform sampler2D u_inputTexture;

uniform float u_deltaTime;
uniform float u_dissipation;

uniform vec2 u_resolution;

uniform vec2 u_min;
uniform vec2 u_max;

void main () {
    //RK2

    vec2 coordinates = gl_FragCoord.xy;
    vec2 velocity = texture2D(u_velocityTexture, coordinates / u_resolution).rg * 100.0;

    vec2 halfCoordinates = coordinates - velocity * 0.5 * u_deltaTime;
    vec2 halfVelocity = texture2D(u_velocityTexture, clamp(halfCoordinates, u_min, u_max) / u_resolution).rg * 100.0;

    vec2 finalCoordinates = coordinates - halfVelocity * u_deltaTime;

    gl_FragColor = texture2D(u_inputTexture, clamp(finalCoordinates, u_min, u_max) / u_resolution) * u_dissipation;
}
`;

shaders['shaders/bendingconstraint.frag'] = raw`precision highp float;

uniform vec2 u_resolution;

uniform sampler2D u_positionsTexture;
uniform sampler2D u_randomsTexture;

uniform float u_pointCount;
uniform int u_pass; //0, 1 or 2, 0 means we do 0-1-2, 3-4-5, 6-7-8, 1 means we do 1-2-3, 4-5-6, 7-8-9, 2 means we do 2-3-4, 5-6-7, 8-9-10

uniform float u_stiffnessVariation;

float length2(vec3 v) {
    return v.x * v.x + v.y * v.y + v.z * v.z;
}

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;

    float index = gl_FragCoord.y;

    float baseIndex = floor((index - float(u_pass)) / 3.0) * 3.0 + float(u_pass); //the base index of this a, b, c pair

    index = floor(index);

    if (baseIndex >= 0.0 && baseIndex < u_pointCount - 2.0) {
        float aIndex = baseIndex;
        float bIndex = baseIndex + 1.0;
        float cIndex = baseIndex + 2.0;

        vec3 aPos = texture2D(u_positionsTexture, vec2(coordinates.x, (aIndex + 0.5) / u_pointCount)).rgb;
        float aW = 1.0;
        if (aIndex < 0.1) aW = 0.0;

        vec3 bPos = texture2D(u_positionsTexture, vec2(coordinates.x, (bIndex + 0.5) / u_pointCount)).rgb;
        float bW = 1.0;

        vec3 cPos = texture2D(u_positionsTexture, vec2(coordinates.x, (cIndex + 0.5) / u_pointCount)).rgb;
        float cW = 1.0;

        vec3 r1 = (bPos - aPos) / distance(aPos, bPos);
        vec3 r2 = (cPos - bPos) / distance(bPos, cPos);

        float constraint = dot(r1, r2) - 1.0;

        float random = texture2D(u_randomsTexture, vec2(coordinates.x, 0.5 / u_pointCount)).g;
        float stiffness = random * u_stiffnessVariation;

        if (constraint > -1.0) {
            vec3 gradA = (dot(r1, r2) * r1 - r2) / max(distance(aPos, bPos), 0.0001);
            vec3 gradC = (-dot(r1, r2) * r2 + r1) / max(distance(bPos, cPos), 0.0001);
            vec3 gradB = -gradA - gradC;

            float s = stiffness * constraint / max(aW * length2(gradA) + bW * length2(gradB) + cW * length2(gradC), 0.0001);
            vec3 newPosition;
            if (index == aIndex) {
                vec3 currentPosition = aPos;
                newPosition = currentPosition - s * gradA * aW;
            } else if (index == bIndex) {
                vec3 currentPosition = bPos;
                newPosition = currentPosition - s * gradB * bW;
            } else if (index == cIndex) {
                vec3 currentPosition = cPos;
                newPosition = currentPosition - s * gradC * cW;
            }

            gl_FragColor = vec4(newPosition, 0.0);
        } else {
            gl_FragColor = texture2D(u_positionsTexture, coordinates).rgba;
        }
    } else {
        gl_FragColor = texture2D(u_positionsTexture, coordinates).rgba;
    }
}
`;

shaders['shaders/brush.frag'] = raw`precision highp float;

uniform vec4 u_color;

void main () {
    gl_FragColor = u_color;
}
`;

shaders['shaders/brush.vert'] = raw`precision highp float;

uniform vec2 u_canvasDimensions;

uniform mat4 u_projectionViewMatrix;

attribute vec2 a_textureCoordinates; //coordinates of this vertex into the brush texture

uniform sampler2D u_positionsTexture;

void main () {
    vec3 position = texture2D(u_positionsTexture, a_textureCoordinates).rgb;

    vec4 outPos = u_projectionViewMatrix * vec4(position, 1.0);
    outPos.z = 0.0;

    gl_Position = outPos;
}
`;

shaders['shaders/distanceconstraint.frag'] = raw`precision highp float;

uniform int u_pass; //0 or 1, in pass 0 we do 0-1, 2-3, 4-5..., in pass 1 we do 1-2, 3-4, 5-6...

uniform vec2 u_resolution;

uniform sampler2D u_positionsTexture;
uniform float u_pointCount;

uniform float u_targetDistance;

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;

    float index = floor(gl_FragCoord.y); //which vertex on the bristle

    float myWeight = 1.0;
    if (index < 0.1) myWeight = 0.0;

    vec3 myPosition = texture2D(u_positionsTexture, vec2(coordinates.x, (index + 0.5) / u_pointCount)).rgb;

    float otherIndex = 0.0;

    if (mod(index, 2.0) < 0.01) {
        if (u_pass == 0) {
            otherIndex = index + 1.0;
        } else {
            otherIndex = index - 1.0;
        }
    } else {
        if (u_pass == 0) {
            otherIndex = index - 1.0;
        } else {
            otherIndex = index + 1.0;
        }
    }

    float otherWeight = 1.0;
    if (otherIndex < 0.1) otherWeight = 0.0;

    vec3 newPosition = myPosition;

    if (otherIndex >= 0.0 && otherIndex < u_pointCount) {
        vec3 otherPosition = texture2D(u_positionsTexture, vec2(coordinates.x, (otherIndex + 0.5) / u_pointCount)).rgb;

        float currentDistance = distance(myPosition, otherPosition);
        vec3 towards = (otherPosition - myPosition) / max(currentDistance, 0.01);

        newPosition = myPosition + (myWeight / (myWeight + otherWeight)) * (currentDistance - u_targetDistance) * towards;
    } 

    gl_FragColor = vec4(newPosition, 1.0);

}
`;

shaders['shaders/divergence.frag'] = raw`precision highp float;

varying vec2 v_coordinates;

uniform sampler2D u_velocityTexture;

uniform vec2 u_resolution;

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;
    vec2 delta = 1.0 / u_resolution;

    vec2 left = texture2D(u_velocityTexture, coordinates + vec2(-delta.x, 0.0)).rg;
    vec2 right = texture2D(u_velocityTexture, coordinates + vec2(delta.x, 0.0)).rg;
    vec2 bottom = texture2D(u_velocityTexture, coordinates + vec2(0.0, -delta.y)).rg;
    vec2 top = texture2D(u_velocityTexture, coordinates + vec2(0.0, delta.y)).rg;

    float divergence = ((right.x - left.x) + (top.y - bottom.y)) / 2.0;

    gl_FragColor = vec4(divergence, 0.0, 0.0, 0.0);
}
`;

shaders['shaders/fullscreen.vert'] = raw`precision highp float;

attribute vec2 a_position;

varying vec2 v_coordinates;

void main () {
    v_coordinates = a_position * 0.5 + 0.5;

    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

shaders['shaders/jacobi.frag'] = raw`precision highp float;

varying vec2 v_coordinates;

uniform vec2 u_resolution;

uniform sampler2D u_pressureTexture;
uniform sampler2D u_divergenceTexture;

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;
    vec2 delta = 1.0 / u_resolution;

    float divergenceCenter = texture2D(u_divergenceTexture, coordinates).r;

    float center = texture2D(u_pressureTexture, coordinates).r;
    float left = texture2D(u_pressureTexture, coordinates + vec2(-delta.x, 0.0)).r;
    float right = texture2D(u_pressureTexture, coordinates + vec2(delta.x, 0.0)).r;
    float bottom = texture2D(u_pressureTexture, coordinates + vec2(0.0, -delta.y)).r;
    float top = texture2D(u_pressureTexture, coordinates + vec2(0.0, delta.y)).r;

    float newPressure = (left + right + bottom + top - divergenceCenter) / 4.0;

    gl_FragColor = vec4(newPressure, 0.0, 0.0, 0.0);
}
`;

shaders['shaders/output.frag'] = raw`precision highp float;

varying vec2 v_coordinates;

uniform sampler2D u_input;

void main () {
    gl_FragColor = texture2D(u_input, v_coordinates);
}
`;

shaders['shaders/pack.frag'] = raw`precision highp float;

// Guarda la pintura en imágenes comunes: 16 bits por canal repartidos en dos (byte alto y byte bajo).
varying vec2 v_coordinates;
uniform sampler2D u_input;
uniform float u_part;
uniform float u_heightMax;

void main () {
    vec4 v = clamp(texture2D(u_input, v_coordinates) / vec4(1.0, 1.0, 1.0, u_heightMax), 0.0, 1.0);
    vec4 n = floor(v * 65535.0 + 0.5);
    vec4 hi = floor(n / 256.0);
    gl_FragColor = (u_part < 0.5 ? hi : n - hi * 256.0) / 255.0;
}
`;

shaders['shaders/unpack.frag'] = raw`precision highp float;

varying vec2 v_coordinates;
uniform sampler2D u_hi;
uniform sampler2D u_lo;
uniform float u_heightMax;

void main () {
    vec4 hi = floor(texture2D(u_hi, v_coordinates) * 255.0 + 0.5);
    vec4 lo = floor(texture2D(u_lo, v_coordinates) * 255.0 + 0.5);
    gl_FragColor = (hi * 256.0 + lo) / 65535.0 * vec4(1.0, 1.0, 1.0, u_heightMax);
}
`;

shaders['shaders/painting.frag'] = raw`precision highp float;

varying vec2 v_coordinates;

uniform sampler2D u_paintTexture;

uniform vec2 u_paintingSize;
uniform vec2 u_paintingPosition;
uniform vec2 u_paintingResolution;

uniform float u_normalScale;
uniform vec3 u_lightDirection;
uniform float u_roughness;
uniform float u_F0;
uniform float u_diffuseScale;
uniform float u_specularScale;

uniform float u_groundType;
uniform float u_groundAmount;
uniform float u_groundScale;
uniform vec3 u_groundTint;

// luz de galería sobre la tela (solo en pantalla; la obra guardada sale pareja)
uniform vec4 u_spot;   // centro x, centro y, radio x, radio y, en píxeles del lienzo

//NOISE//

vec3 trilinearInterpolate(vec3 p, vec3 v000, vec3 v100, vec3 v010, vec3 v001, vec3 v101, vec3 v011, vec3 v110, vec3 v111) {
    return v000 * (1.0 - p.x) * (1.0 - p.y) * (1.0 - p.z) +
           v100 * p.x * (1.0 - p.y) * (1.0 - p.z) +
           v010 * (1.0 - p.x) * p.y * (1.0 - p.z) +
           v001 * (1.0 - p.x) * (1.0 - p.y) * p.z +
           v101 * p.x * (1.0 - p.y) * p.z +
           v011 * (1.0 - p.x) * p.y * p.z +
           v110 * p.x * p.y * (1.0 - p.z) +
           v111 * p.x * p.y * p.z;
}

vec3 rybToRgb (vec3 ryb) {
    return trilinearInterpolate(ryb,
        vec3(1.0, 1.0, 1.0),
        vec3(1.0, 0.0, 0.0),
        vec3(0.163, 0.373, 0.6),
        vec3(1.0, 1.0, 0.0),
        vec3(1.0, 0.5, 0.0),
        vec3(0.0, 0.66, 0.2),
        vec3(0.5, 0.0, 0.5),
        vec3(0.09, 0.075, 0.07));
}

vec4 samplePaint (vec2 c) {
    return texture2D(u_paintTexture, c);
}

float paintHeight (vec2 c) {
    return samplePaint(c).a;
}

float getHeight (vec2 c) {
    float h = paintHeight(c);
    float g = frpGround(c * u_paintingResolution / u_groundScale, u_groundType);
    return h + g * u_groundAmount * (1.0 - smoothstep(0.0, 0.35, h));
}

vec2 computeGradient (vec2 c) {
    vec2 d = 1.0 / u_paintingResolution;
    float tl = getHeight(c + vec2(-d.x, d.y));
    float t = getHeight(c + vec2(0.0, d.y));
    float tr = getHeight(c + vec2(d.x, d.y));
    float l = getHeight(c + vec2(-d.x, 0.0));
    float r = getHeight(c + vec2(d.x, 0.0));
    float bl = getHeight(c + vec2(-d.x, -d.y));
    float b = getHeight(c + vec2(0.0, -d.y));
    float br = getHeight(c + vec2(d.x, -d.y));
    return vec2(
         tl - tr + 2.0 * l - 2.0 * r + bl - br,
        -tl + bl - 2.0 * t + 2.0 * b - tr + br);
}

const float PI = 3.14159265;
float square (float x) { return x * x; }
float saturate (float x) { return clamp(x, 0.0, 1.0); }
float fresnel (float F0, float lDotH) { float f = pow(1.0 - lDotH, 5.0); return (1.0 - F0) * f + F0; }
float GGX (float alpha, float nDotH) { float a2 = square(alpha); return a2 / (PI * square(square(nDotH) * (a2 - 1.0) + 1.0)); }
float GGGX (float alpha, float nDotL, float nDotV) {
    float a2 = square(alpha);
    float gl = nDotL + sqrt(a2 + (1.0 - a2) * square(nDotL));
    float gv = nDotV + sqrt(a2 + (1.0 - a2) * square(nDotV));
    return 1.0 / (gl * gv);
}
float specularBRDF (vec3 l, vec3 v, vec3 n, float roughness, float F0) {
    vec3 h = normalize(l + v);
    float nDotH = saturate(dot(n, h));
    float nDotL = saturate(dot(n, l));
    float nDotV = saturate(dot(n, v));
    float lDotH = saturate(dot(l, h));
    return GGX(roughness, nDotH) * GGGX(roughness, nDotL, nDotV) * fresnel(F0, lDotH);
}

void main () {
#ifdef SAVE
    vec2 c = vec2(v_coordinates.x, 1.0 - v_coordinates.y);
#else
    vec2 c = (gl_FragCoord.xy - u_paintingPosition) / u_paintingSize;
#endif
    vec4 value = samplePaint(c);
    vec2 gradient = computeGradient(c);
    vec3 normal = normalize(vec3(gradient.x, gradient.y, u_normalScale));
    vec3 l = normalize(u_lightDirection);
    vec3 v = vec3(0.0, 0.0, 1.0);

    float diffuse = saturate(dot(l, normal));
    diffuse = diffuse * u_diffuseScale + (1.0 - u_diffuseScale);

    // brillo de óleo solo donde hay pintura con cuerpo; la tela y el pastel quedan mate
    float wet = smoothstep(0.02, 0.3, value.a);
    float specular = specularBRDF(l, v, normal, u_roughness, u_F0) * wet;

    vec3 color = rybToRgb(value.rgb) * u_groundTint;
    vec3 lit = color * diffuse + specular * u_specularScale;
#ifndef SAVE
    vec2 sd = (gl_FragCoord.xy - u_spot.xy) / u_spot.zw;
    lit *= mix(0.9, 1.0, exp(-dot(sd, sd) * 1.4));
#endif
    gl_FragColor = vec4(lit, 1.0);
}
`;

shaders['shaders/painting.vert'] = raw`precision highp float;

attribute vec2 a_position;

varying vec2 v_coordinates;

void main () {
    v_coordinates = a_position * 0.5 + 0.5;

    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

shaders['shaders/pastel.frag'] = raw`precision highp float;

uniform vec2 u_p0;
uniform vec2 u_p1;
uniform float u_radius;
uniform vec3 u_color;
uniform float u_pressure;
uniform float u_strength;
uniform float u_groundScale;
uniform float u_groundType;
uniform float u_tMin;
uniform float u_tMax;

varying vec2 v_pos;

//NOISE//

void main () {
    vec2 ab = u_p1 - u_p0;
    float t = dot(v_pos - u_p0, ab) / max(dot(ab, ab), 0.000001);
    if (t < u_tMin || t > u_tMax) discard; // sin tapas repetidas en las uniones: el trazo no hace cuentas
    float d = length(v_pos - (u_p0 + ab * clamp(t, 0.0, 1.0)));

    vec2 css = v_pos / u_groundScale;
    float rough = frpNoise(css * 0.35) * 0.22 + frpNoise(css * 1.7 + 3.3) * 0.1;
    float r = u_radius * (0.82 + rough);
    float edge = 1.0 - smoothstep(r * 0.72, r, d);

    // el pastel se agarra a los picos del grano: con poca presión solo a los más altos
    float g = frpPaper(css);
    float thr = 1.0 - u_pressure * 0.95;
    float cover = smoothstep(thr - 0.22, thr + 0.18, g) * edge;

    if (cover <= 0.001) discard;
    gl_FragColor = vec4(u_color, cover * u_strength);
}
`;

shaders['shaders/pastel.vert'] = raw`precision highp float;

attribute vec2 a_position;

uniform vec2 u_p0;
uniform vec2 u_p1;
uniform float u_radius;
uniform vec2 u_resolution;

varying vec2 v_pos;

void main () {
    vec2 d = u_p1 - u_p0;
    float len = length(d);
    vec2 dir = len > 0.0001 ? d / len : vec2(1.0, 0.0);
    vec2 tang = vec2(-dir.y, dir.x);
    vec2 mid = (u_p0 + u_p1) * 0.5;
    float pad = u_radius * 1.3;
    vec2 pos = mid + a_position.x * dir * (len * 0.5 + pad) + a_position.y * tang * pad;
    v_pos = pos;
    gl_Position = vec4(pos / u_resolution * 2.0 - 1.0, 0.0, 1.0);
}
`;

shaders['shaders/planeconstraint.frag'] = raw`precision highp float;

uniform vec2 u_resolution;

uniform sampler2D u_positionsTexture;

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;

    vec3 position = texture2D(u_positionsTexture, coordinates).rgb;

    if (position.z < 0.0) position.z *= 0.5;

    gl_FragColor = vec4(position, 1.0);

}
`;

shaders['shaders/project.frag'] = raw`//advects brush positions forward in time

precision highp float;

uniform vec2 u_resolution;

uniform sampler2D u_positionsTexture; 
uniform sampler2D u_velocitiesTexture;
uniform sampler2D u_randomsTexture;

uniform float u_damping;
uniform float u_gravity;

uniform float u_verticesPerBristle;

float random (float n) {
    return fract(0.5 + n * (0.6180339887498949));
}

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;

    vec3 position = texture2D(u_positionsTexture, coordinates).rgb;
    vec3 velocity = texture2D(u_velocitiesTexture, coordinates).rgb;

    velocity *= u_damping;

    velocity += vec3(0.0, 0.0, -u_gravity);

    gl_FragColor = vec4(position + velocity, 1.0);
}
`;

shaders['shaders/resize.frag'] = raw`precision highp float;

uniform sampler2D u_paintTexture;

uniform vec2 u_oldResolution;
uniform vec2 u_offset; //in texels

uniform float u_featherSize;

void main () {
    vec2 coordinates = (gl_FragCoord.xy - u_offset) / u_oldResolution;

    vec4 value = texture2D(u_paintTexture, coordinates);

    vec2 featherSize = u_featherSize / u_oldResolution;
    float scale = smoothstep(-featherSize.x, 0.0, coordinates.x) * smoothstep(-featherSize.y, 0.0, coordinates.y)
                  * smoothstep(1.0 + featherSize.x, 1.0, coordinates.x) * smoothstep(1.0 + featherSize.y, 1.0, coordinates.y);

    gl_FragColor = value * scale;
}
`;

shaders['shaders/room.frag'] = raw`precision highp float;

// La pared del taller: oscura, con una luz de galería que baja sobre la tela y la sombra de la tela colgada.
uniform vec4 u_rect;   // izquierda, abajo, ancho, alto de la tela, en píxeles del lienzo
uniform float u_dpr;

//NOISE//

float sdBox (vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

void main () {
    vec2 frag = gl_FragCoord.xy;
    vec2 center = u_rect.xy + u_rect.zw * 0.5;
    float span = max(u_rect.z, u_rect.w);

    vec3 wall = vec3(0.040, 0.036, 0.032);

    // luz cálida que viene de arriba de la tela
    vec2 lc = vec2(center.x, u_rect.y + u_rect.w * 0.78);
    vec2 d = (frag - lc) / vec2(span * 0.82, span * 0.95);
    float light = exp(-dot(d, d) * 1.5);
    vec3 col = wall + vec3(0.085, 0.070, 0.050) * light;

    // la tela proyecta sombra hacia abajo
    float blur = 30.0 * u_dpr;
    vec2 sc = center + vec2(0.0, -10.0 * u_dpr);
    float sd = sdBox(frag - sc, u_rect.zw * 0.5);
    float shade = 1.0 - smoothstep(-blur * 0.25, blur, sd);
    col *= 1.0 - 0.72 * shade;

    // grano fino para que el degradé no haga escalones
    col += (frpHash(frag + 17.0) - 0.5) * (1.6 / 255.0);
    gl_FragColor = vec4(col, 1.0);
}
`;

shaders['shaders/setbristles.frag'] = raw`precision highp float;

uniform vec3 u_brushPosition;
uniform float u_brushScale;
uniform float u_bristleCount;

uniform float u_bristleLength; //length of total bristle
uniform float u_verticesPerBristle;

uniform sampler2D u_randomsTexture;
uniform vec2 u_resolution;

uniform float u_jitter;

const float PHI = 1.618033988749895;
const float PI = 3.14159265;

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;

    vec4 randoms = texture2D(u_randomsTexture, coordinates);

    float bristleIndex = floor(gl_FragCoord.x); //which bristle
    float vertexIndex = floor(gl_FragCoord.y);

    //jittered sunflower distribution

    float theta = (bristleIndex + (randoms.z - 0.5) * u_jitter) * 2.0 * PI / (PHI * PHI);
    float r = sqrt(bristleIndex + (randoms.w - 0.5) * u_jitter) / sqrt(u_bristleCount);

    float spacing = u_bristleLength / (u_verticesPerBristle - 1.0);
    vec3 brushSpaceBristlePosition = vec3(r * cos(theta), r * sin(theta), -vertexIndex * spacing);

    vec3 bristlePosition = u_brushPosition + brushSpaceBristlePosition * u_brushScale;

    gl_FragColor = vec4(bristlePosition, 1.0);
}
`;

shaders['shaders/smudge.frag'] = raw`precision highp float;

// Difuminar: arrastra el color que estaba detrás del dedo y lo funde un poco, como un difumino sobre pastel u óleo fresco.
uniform sampler2D u_src;
uniform vec2 u_res;
uniform vec2 u_p0;
uniform vec2 u_p1;
uniform float u_radius;
uniform float u_strength;

void main () {
    vec2 p = gl_FragCoord.xy;
    vec2 ab = u_p1 - u_p0;
    float t = clamp(dot(p - u_p0, ab) / max(dot(ab, ab), 0.000001), 0.0, 1.0);
    float d = length(p - (u_p0 + ab * t));
    float mask = (1.0 - smoothstep(u_radius * 0.35, u_radius, d)) * u_strength;
    vec4 here = texture2D(u_src, p / u_res);
    if (mask <= 0.0005) {
        gl_FragColor = here;
        return;
    }
    vec2 q = p - ab;
    float o = max(1.0, u_radius * 0.12);
    vec4 b = texture2D(u_src, q / u_res) * 0.4
           + texture2D(u_src, (q + vec2(o, 0.0)) / u_res) * 0.15
           + texture2D(u_src, (q - vec2(o, 0.0)) / u_res) * 0.15
           + texture2D(u_src, (q + vec2(0.0, o)) / u_res) * 0.15
           + texture2D(u_src, (q - vec2(0.0, o)) / u_res) * 0.15;
    gl_FragColor = vec4(mix(here.rgb, b.rgb, mask), mix(here.a, b.a, mask));
}
`;

shaders['shaders/splat.frag'] = raw`precision highp float;

#ifdef VELOCITY
varying vec2 v_previousVelocity;
varying vec2 v_velocity;
uniform float u_velocityScale;
#else
uniform vec4 u_splatColor;
#endif

uniform float u_splatRadius;

varying vec2 v_previousPosition;
varying vec2 v_position;

varying vec2 v_quadPosition;

varying vec2 v_coordinates;

float distanceToLine(vec2 a, vec2 b, vec2 p) {
    float dist = distance(a, b);
    vec2 direction = (b - a) / dist;

    float projectedDistance = dot(p - a, direction);
    projectedDistance = clamp(projectedDistance, 0.0, dist);

    vec2 projectedPosition = a + projectedDistance * direction;

    return distance(p, projectedPosition);
}

vec2 clampVelocity (vec2 vel) {
    float MAX_SPEED = 2.0;

    float speed = length(vel);

    if (speed > MAX_SPEED) {
        vel *= MAX_SPEED / speed;
    }
    
    return vel;
}

void main () {
    float splatDistance = distanceToLine(v_previousPosition, v_position, v_quadPosition);

    float multiplier = max(1.0 - splatDistance / u_splatRadius, 0.0);


#ifdef VELOCITY
    vec2 velocity = mix(v_previousVelocity, v_velocity, v_coordinates.x * 0.5 + 0.5);
    gl_FragColor = vec4(clampVelocity(velocity * u_velocityScale), 0.0, multiplier);
#else
    gl_FragColor = vec4(u_splatColor.rgb, u_splatColor.a * multiplier);
#endif
}
`;

shaders['shaders/splat.vert'] = raw`precision highp float;

attribute vec4 a_splatCoordinates; //(texCoord.x, texCoord.y, quad x (-1 or 1), quad y (-1 or 1))

uniform vec2 u_paintingDimensions;
uniform vec2 u_paintingPosition;
uniform float u_splatRadius;
uniform float u_zThreshold;

uniform sampler2D u_positionsTexture;
uniform sampler2D u_previousPositionsTexture;

varying vec2 v_coordinates; //in [-1, 1]

varying vec2 v_previousPosition;
varying vec2 v_position;

varying vec2 v_quadPosition;

#ifdef VELOCITY
    uniform sampler2D u_velocitiesTexture;
    uniform sampler2D u_previousVelocitiesTexture;

    varying vec2 v_velocity;
    varying vec2 v_previousVelocity;
#endif


#define VERTEX_COUNT 10.0
vec4 sampleBristle (sampler2D tex, vec2 tc) {
    float fy = tc.y * VERTEX_COUNT - 0.5;
    float i0 = floor(fy);
    float f = fy - i0;
    vec4 a = texture2D(tex, vec2(tc.x, (i0 + 0.5) / VERTEX_COUNT));
    vec4 b = texture2D(tex, vec2(tc.x, (min(i0 + 1.0, VERTEX_COUNT - 1.0) + 0.5) / VERTEX_COUNT));
    return mix(a, b, f);
}

void main () {
    vec2 coordinates = a_splatCoordinates.zw; //in [-1, 1]

    vec3 position = sampleBristle(u_positionsTexture, a_splatCoordinates.xy).rgb;
    vec3 previousPosition = sampleBristle(u_previousPositionsTexture, a_splatCoordinates.xy).rgb;

    if (position.z > u_zThreshold) {
        position = vec3(100000000.0, 1000000.0, 100000000.0);
        previousPosition = vec3(100000000.0, 1000000.0, 100000000.0);
    }

    vec2 planarPosition = position.xy;
    vec2 previousPlanarPosition = previousPosition.xy;

    vec2 mid = (planarPosition + previousPlanarPosition) * 0.5;
    

    float dist = distance(previousPlanarPosition.xy, planarPosition.xy);
    vec2 direction = (planarPosition - previousPlanarPosition) / dist;
    vec2 tangent = vec2(-direction.y, direction.x);


    vec2 finalPosition = mid + coordinates.x * direction * (dist * 0.5 + u_splatRadius) + coordinates.y * tangent * u_splatRadius;

    //finalPosition = mid + coordinates * u_splatRadius;
   

    v_previousPosition = previousPlanarPosition;
    v_position = planarPosition;
    v_quadPosition = finalPosition;


    v_coordinates = a_splatCoordinates.zw;

    gl_Position = vec4(-1.0 + 2.0 * (finalPosition - u_paintingPosition) / u_paintingDimensions, 0.0, 1.0);
    
#ifdef VELOCITY
    vec3 velocity = sampleBristle(u_velocitiesTexture, a_splatCoordinates.xy).rgb;
    vec3 previousVelocity = sampleBristle(u_previousVelocitiesTexture, a_splatCoordinates.xy).rgb;

    v_velocity = velocity.xy;
    v_previousVelocity = previousVelocity.xy;
#endif

}
`;

shaders['shaders/subtract.frag'] = raw`precision highp float;

varying vec2 v_coordinates;

uniform vec2 u_resolution;

uniform sampler2D u_pressureTexture;
uniform sampler2D u_velocityTexture;

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;
    vec2 delta = 1.0 / u_resolution;

    float center = texture2D(u_pressureTexture, coordinates).r;
    float left = texture2D(u_pressureTexture, coordinates + vec2(-delta.x, 0.0)).r;
    float right = texture2D(u_pressureTexture, coordinates + vec2(delta.x, 0.0)).r;
    float bottom = texture2D(u_pressureTexture, coordinates + vec2(0.0, -delta.y)).r;
    float top = texture2D(u_pressureTexture, coordinates + vec2(0.0, delta.y)).r;

    //compute gradient of pressure
    vec2 gradient = vec2(right - left, top - bottom) / 2.0;

    vec2 currentVelocity = texture2D(u_velocityTexture, coordinates).rg;

    vec2 newVelocity = currentVelocity - gradient;

    gl_FragColor = vec4(newVelocity, 0.0, 0.0);
}
`;

shaders['shaders/updatevelocity.frag'] = raw`//updates velocity with projectedPosition - position

precision highp float;

uniform vec2 u_resolution;

uniform sampler2D u_positionsTexture; 
uniform sampler2D u_projectedPositionsTexture;

void main () {
    vec2 coordinates = gl_FragCoord.xy / u_resolution;

    vec3 velocity = texture2D(u_projectedPositionsTexture, coordinates).rgb - texture2D(u_positionsTexture, coordinates).rgb;

    gl_FragColor = vec4(velocity, 1.0);
}
`;
