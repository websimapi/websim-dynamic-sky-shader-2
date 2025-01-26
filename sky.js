import * as THREE from 'https://cdn.skypack.dev/three@0.136.0';

class SkyShader {
  constructor() {
    try {
      this.initScene();
    } catch (error) {
      this.showError('Error initializing scene: ' + error.message);
      console.error('Initialization error:', error);
    }
  }

  showError(message) {
    const errorDiv = document.getElementById('error');
    if (errorDiv) {
      errorDiv.style.display = 'block';
      errorDiv.textContent = message;
    }
  }

  initScene() {
    // Check if WebGL is available using a canvas test
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) {
      throw new Error('WebGL is not available in your browser');
    }

    const skyCanvas = document.getElementById('sky');
    if (!skyCanvas) {
      throw new Error('Cannot find canvas element');
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
    this.camera.position.z = 1;
    this.camera.rotation.x = Math.PI/2;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: skyCanvas,
        antialias: true
      });
    } catch (error) {
      throw new Error('Failed to create WebGL renderer: ' + error.message);
    }

    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 1.0);

    // Create sky plane
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
      },
      vertexShader: this.vertexShader(),
      fragmentShader: this.fragmentShader()
    });

    const mesh = new THREE.Mesh(geometry, material);
    this.scene.add(mesh);

    // Handle window resize
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      material.uniforms.resolution.value.set(window.innerWidth, window.innerHeight);
    });

    this.material = material;
    this.animate();
  }

  vertexShader() {
    return `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
  }

  fragmentShader() {
    return `
      uniform float time;
      uniform vec2 resolution;
      varying vec2 vUv;

      #define PI 3.14159265359

      vec3 palette(float t) {
        vec3 a = vec3(0.5, 0.5, 0.5);
        vec3 b = vec3(0.5, 0.5, 0.5);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.263, 0.416, 0.557);
        return a + b * cos(6.28318 * (c * t + d));
      }

      float noise(vec2 p) {
        return sin(p.x * 10.0) * sin(p.y * 10.0);
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / resolution.y;
        vec2 uv0 = uv;
        
        float finalColor = 0.0;
        
        for(float i = 0.0; i < 4.0; i++) {
          uv = fract(uv * 1.5) - 0.5;
          
          float d = length(uv) * exp(-length(uv0));
          
          vec3 col = palette(length(uv0) + i*.4 + time*.4);
          
          d = sin(d*8. + time)/8.;
          d = abs(d);
          
          d = pow(0.01 / d, 1.2);
          
          finalColor += d * col.b;
        }
        
        vec3 col = vec3(finalColor);
        
        // Add subtle noise
        col += noise(uv0 * 2.0 + time * 0.1) * 0.05;
        
        // Sky gradient
        col = mix(col, vec3(0.7, 0.8, 1.0), 1.0 - exp(-length(uv0) * 0.5));
        
        gl_FragColor = vec4(col, 1.0);
      }
    `;
  }

  animate() {
    try {
      requestAnimationFrame(() => this.animate());
      this.material.uniforms.time.value += 0.01;
      this.renderer.render(this.scene, this.camera);
    } catch (error) {
      this.showError('Animation error: ' + error.message);
      console.error('Animation error:', error);
    }
  }
}

// Add error handling for script loading
window.addEventListener('load', () => {
  try {
    new SkyShader();
  } catch (error) {
    const errorDiv = document.getElementById('error');
    if (errorDiv) {
      errorDiv.style.display = 'block';
      errorDiv.textContent = 'Failed to initialize shader: ' + error.message;
    }
    console.error('Initialization error:', error);
  }
});