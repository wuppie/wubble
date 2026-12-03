// Dees Studio v8 voor GLTFLoader op three.js r186.
// Gebruik samen met dees-model-studio-v8.glb en de bestaande data-look-hook.
const deesLookSettings = {
  "key": 1.8,
  "fill": 0.28,
  "rim": 1.5,
  "environment": 0.68,
  "keyAngle": -35,
  "keyHeight": 33,
  "keyColor": "#fff1e6",
  "exposure": 1.1,
  "contrast": 1.07,
  "saturation": 1.18,
  "normalStrength": 0.72,
  "skinWarmth": 0.51,
  "blush": 0.66,
  "shadows": 0.7,
  "matteDark": 0.34,
  "softbox": 0.9,
  "faceSmoothness": 0.92,
  "toneMapping": "AgX"
};
function createDeesLook(THREE, renderer, scene, { replaceStageLights = false } = {}) {
    if (replaceStageLights) scene.remove(...scene.children.filter((child) => child.isLight));
    const key = new THREE.DirectionalLight(0xffe8d6);
    const fill = new THREE.DirectionalLight(0xffe6dc);
    const rim = new THREE.DirectionalLight(0xffd9c0);
    const coolRim = new THREE.DirectionalLight(0xdde6ff);
    const bounce = new THREE.HemisphereLight(0xfff4ec, 0xfff1e8);
    const lights = [key, fill, rim, coolRim];
    scene.add(bounce);
    for (const light of lights) scene.add(light, light.target);
    const compact = matchMedia("(pointer: coarse)").matches;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap;
    key.shadow.mapSize.setScalar(compact ? 1024 : 2048);
    key.shadow.blurSamples = compact ? 8 : 20;
    key.shadow.bias = -.00040;

    // The studio's six softboxes match the v8 browser preview, including its warm and cool rims.
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(.40, .37, .37);
    const softboxes = [
      [0xffead8, 4.2, 6, 6, -5, 4, 6], [0xffeee8, 1.2, 5, 5, 6, 1.5, 4],
      [0xfff6f0, 1.5, 8, 5, 0, 8, 0], [0xffe4d2, 2.6, 2.5, 7, 6, 3, -5],
      [0xdfe8ff, 2.4, 2.5, 7, -6, 3, -5], [0xffd2bd, .8, 8, 4, 0, -5, 4],
    ];
    for (const [color, intensity, width, height, x, y, z] of softboxes) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide,
      }));
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      studio.add(panel);
    }
    const generator = new THREE.PMREMGenerator(renderer);
    const environment = generator.fromScene(studio, .06);
    scene.environment = environment.texture;
    for (const panel of studio.children) {
      panel.geometry.dispose();
      panel.material.dispose();
    }
    generator.dispose();

    const materials = new Set();
    const shadowCenter = new THREE.Vector3();
    let shadowDistance = 3;
    const contrast = { value: 1 };
    const saturation = { value: 1 };
    const skinWarmth = { value: 0 };
    const blush = { value: 0 };
    const matteDark = { value: 0 };
    const faceSmoothness = { value: 0 };
    const keyDirection = { value: new THREE.Vector3() };
    function attach(model) {
      model.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(model);
      if (!bounds.isEmpty()) {
        bounds.getCenter(shadowCenter);
        const boundsSize = bounds.getSize(new THREE.Vector3());
        const height = boundsSize.y;
        const radius = Math.max(boundsSize.x, height, boundsSize.z) * .67;
        shadowDistance = 1.95 * height;
        fill.position.set(2.4, .6, 1.8).multiplyScalar(height * .55).add(shadowCenter);
        rim.position.set(1.9, 1.5, -1.5).multiplyScalar(height * .55).add(shadowCenter);
        coolRim.position.set(-1.9, 1.3, -1.6).multiplyScalar(height * .55).add(shadowCenter);
        for (const light of lights) light.target.position.copy(shadowCenter);
        key.shadow.normalBias = height * .003;
        Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius,
          bottom: -radius, near: .1 * height, far: 5 * height });
        key.shadow.camera.updateProjectionMatrix();
      }
      model.traverse((object) => {
        if (!object.isMesh) return;
        const slots = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of slots) {
          if (!material?.isMeshStandardMaterial || materials.has(material)) continue;
          materials.add(material);
          const previousCompile = material.onBeforeCompile;
          const previousKey = material.customProgramCacheKey();
          material.onBeforeCompile = function (shader, activeRenderer) {
            previousCompile.call(this, shader, activeRenderer);
            shader.uniforms.deesLookContrast = contrast;
            shader.uniforms.deesLookSaturation = saturation;
            shader.uniforms.deesSkinWarmth = skinWarmth;
            shader.uniforms.deesBlush = blush;
            shader.uniforms.deesMatteDark = matteDark;
            shader.uniforms.deesFaceSmoothness = faceSmoothness;
            shader.uniforms.deesKeyDirection = keyDirection;
            shader.vertexShader = "varying vec3 deesRestPosition;\n" +
              shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ndeesRestPosition = position;");
            shader.fragmentShader =
              "uniform float deesLookContrast;\nuniform float deesLookSaturation;\n" +
              "uniform float deesSkinWarmth;\nuniform float deesBlush;\nuniform float deesMatteDark;\nuniform float deesFaceSmoothness;\n" +
              "uniform vec3 deesKeyDirection;\nvarying vec3 deesRestPosition;\n" +
              shader.fragmentShader.replace("#include <map_fragment>", [
                "#include <map_fragment>",
                "vec3 deesBase = diffuseColor.rgb;",
                "float deesWarm = (deesBase.r - deesBase.b) / max(0.01, deesBase.r);",
                "float deesSkin = smoothstep(0.17, 0.35, deesWarm) * smoothstep(0.21, 0.51, deesBase.r);",
                "deesSkin *= smoothstep(-0.04, 0.08, deesBase.r - deesBase.g) * smoothstep(-0.06, 0.03, deesBase.g - deesBase.b);",
                "float deesDarkBase = 1.0 - smoothstep(0.016, 0.14, max(deesBase.r, max(deesBase.g, deesBase.b)));",
                "float deesDark = deesDarkBase * deesMatteDark;",
                "vec2 deesIrisPosition = vec2((abs(deesRestPosition.x) - 11.74) / 4.2, (deesRestPosition.y - 49.9) / 4.25);",
                "float deesPupil = deesDarkBase * (1.0 - smoothstep(0.78, 1.16, dot(deesIrisPosition, deesIrisPosition)));",
                "deesPupil *= smoothstep(16.9, 18.1, deesRestPosition.z) * (1.0 - smoothstep(20.4, 22.0, deesRestPosition.z));",
                "float deesFrame = deesDarkBase * smoothstep(36.0, 41.0, deesRestPosition.y) * (1.0 - smoothstep(57.0, 63.0, deesRestPosition.y));",
                "deesFrame *= smoothstep(11.0, 16.0, deesRestPosition.z) * (1.0 - smoothstep(22.0, 28.0, abs(deesRestPosition.x)));",
                "deesFrame *= 1.0 - deesPupil;",
                "float deesHair = deesDarkBase * smoothstep(44.0, 64.0, deesRestPosition.y) * (1.0 - deesFrame);",
                "vec2 deesCheek = vec2((abs(deesRestPosition.x) - 15.5) / 9.4, (deesRestPosition.y - 44.0) / 6.7);",
                "float deesRosy = exp(-dot(deesCheek, deesCheek)) * smoothstep(8.0, 18.0, deesRestPosition.z) * deesSkin * deesBlush;",
                "diffuseColor.rgb *= mix(vec3(1.0), vec3(1.055, 0.90, 0.865), deesSkin * deesSkinWarmth);",
                "diffuseColor.rgb *= mix(vec3(1.0), vec3(1.09, 0.68, 0.63), deesRosy);",
                "diffuseColor.rgb *= mix(vec3(1.0), vec3(1.1, 0.88, 0.80), deesHair);",
              ].join("\n")).replace("#include <roughnessmap_fragment>", [
                "#include <roughnessmap_fragment>",
                "roughnessFactor = mix(roughnessFactor, 0.56, deesHair * 0.74);",
                "roughnessFactor = mix(roughnessFactor, 0.52, deesFrame * deesFaceSmoothness);",
              ].join("\n")).replace("#include <metalnessmap_fragment>", [
                "#include <metalnessmap_fragment>",
                "metalnessFactor *= 1.0 - max(0.94 * max(deesSkin, deesHair), 0.96 * deesFrame);",
              ].join("\n")).replace("#include <normal_fragment_maps>", [
                "vec3 deesSurfaceNormal = normal;",
                "#include <normal_fragment_maps>",
                "float deesSmooth = clamp(max(max(0.84 * deesSkin, 0.85 * deesFrame), 0.50 * deesHair) * deesFaceSmoothness, 0.0, 1.0);",
                "normal = normalize(mix(normal, deesSurfaceNormal, deesSmooth));",
              ].join("\n")).replace("#include <lights_fragment_end>", [
                "#include <lights_fragment_end>",
                "vec3 deesL = normalize((viewMatrix * vec4(deesKeyDirection, 0.0)).xyz);",
                "float deesNdotL = dot(normal, deesL);",
                "float deesFresnel = pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 3.0);",
                "float deesWrap = max(0.0, (deesNdotL + 0.55) / 1.55) - max(0.0, deesNdotL);",
                "reflectedLight.directDiffuse += deesSkin * diffuseColor.rgb * (vec3(0.42, 0.18, 0.12) * deesWrap + vec3(0.19, 0.078, 0.057) * deesFresnel) * deesSkinWarmth;",
                "reflectedLight.directSpecular *= 1.0 - 0.62 * deesDark;",
                "reflectedLight.indirectSpecular *= 1.0 - 0.38 * deesDark;",
                "reflectedLight.directSpecular *= 1.0 - 0.76 * deesPupil;",
                "reflectedLight.indirectSpecular *= 1.0 - 0.75 * deesPupil;",
                "reflectedLight.directSpecular += deesHair * vec3(0.018, 0.010, 0.007) * (deesFresnel * 0.65 + 0.18 * max(0.0, deesNdotL));",
              ].join("\n")).replace("#include <colorspace_fragment>", [
                "#include <colorspace_fragment>",
                "float deesLookLuma = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));",
                "vec3 deesLookColor = mix(vec3(deesLookLuma), gl_FragColor.rgb, deesLookSaturation);",
                "gl_FragColor.rgb = clamp((deesLookColor - 0.5) * deesLookContrast + 0.5, 0.0, 1.0);",
              ].join("\n"));
          };
          material.customProgramCacheKey = () => previousKey + "|dees-look-studio-v8";
          material.needsUpdate = true;
        }
        if (slots.some((material) => materials.has(material))) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
    }
    function update(values) {
      const azimuth = THREE.MathUtils.degToRad(values.keyAngle);
      const elevation = THREE.MathUtils.degToRad(values.keyHeight);
      keyDirection.value.set(
        Math.sin(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(azimuth) * Math.cos(elevation),
      );
      key.position.copy(keyDirection.value).multiplyScalar(shadowDistance).add(shadowCenter);
      key.color.set(values.keyColor);
      key.intensity = values.key;
      key.shadow.intensity = values.shadows;
      key.shadow.radius = 1 + (compact ? 4 : 9) * values.softbox;
      key.castShadow = values.shadows > 0 && values.key > 0;
      fill.intensity = values.fill;
      rim.intensity = values.rim;
      coolRim.intensity = values.rim * (1.1 / 1.5);
      bounce.intensity = values.environment * .50;
      scene.environmentIntensity = values.environment;
      renderer.toneMapping = THREE[values.toneMapping + "ToneMapping"];
      renderer.toneMappingExposure = values.exposure;
      contrast.value = values.contrast;
      saturation.value = values.saturation;
      skinWarmth.value = values.skinWarmth;
      blush.value = values.blush;
      matteDark.value = values.matteDark;
      faceSmoothness.value = values.faceSmoothness;
      for (const material of materials) material.normalScale.setScalar(values.normalStrength);
    }
    return { attach, update };
  }
export function applyDeesLook(THREE, _RoomEnvironment, renderer, scene, model) {
  const rig = createDeesLook(THREE, renderer, scene, { replaceStageLights: true });
  rig.attach(model);
  rig.update(deesLookSettings);
}
