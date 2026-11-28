/* 老師自由鏡頭：軌道旋轉／縮放／平移，R 重設到預設視角。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;

  MT.DEFAULT_CAMERA = {
    position: { x: 0, y: 7.4, z: 17.5 },
    target: { x: 0, y: -1.3, z: 0 },
    fov: 50,
    minDistance: 4,
    maxDistance: 28,
    minPolarAngle: 0.12,
    maxPolarAngle: Math.PI / 2 - 0.12
  };
  var MIN_CAM_Y = 0.9;   // 鏡頭最低不得低於草皮上方 0.9 m，避免鑽到地面下看到空洞

  MT.createCamera = function (renderer) {
    var def = MT.DEFAULT_CAMERA;
    var camera = new THREE.PerspectiveCamera(
      def.fov,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      200
    );
    camera.position.set(def.position.x, def.position.y, def.position.z);

    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = def.minDistance;
    controls.maxDistance = def.maxDistance;
    controls.minPolarAngle = def.minPolarAngle;
    controls.maxPolarAngle = def.maxPolarAngle;
    controls.screenSpacePanning = true;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.enableRotate = true;
    /* 左鍵或右鍵環繞，中鍵平移，滾輪縮放（PLAN §5.1） */
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.ROTATE
    };
    controls.target.set(def.target.x, def.target.y, def.target.z);
    controls.update();
    controls.saveState();

    /* 強制保護：無論旋轉、縮放或中鍵平移，鏡頭與視角都絕不鑽到草皮以下 */
    function clampAboveGround() {
      if (controls.target.y < -1.3) controls.target.y = -1.3;
      if (controls.target.y > 8.0) controls.target.y = 8.0;
      if (camera.position.y < MIN_CAM_Y) {
        camera.position.y = MIN_CAM_Y;
        camera.lookAt(controls.target);
      }
    }
    controls.addEventListener('change', clampAboveGround);

    function reset() {
      controls.reset();
      controls.update();
    }

    function getState() {
      return {
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: [controls.target.x, controls.target.y, controls.target.z]
      };
    }

    function defaultState() {
      return {
        position: [def.position.x, def.position.y, def.position.z],
        target: [def.target.x, def.target.y, def.target.z]
      };
    }

    function onKey(ev) {
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
      if (ev.code !== 'KeyR' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      ev.preventDefault();
      reset();
    }

    window.addEventListener('keydown', onKey);

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
    });

    return {
      camera: camera,
      controls: controls,
      reset: reset,
      getState: getState,
      defaultState: defaultState
    };
  };
})(window.MT = window.MT || {});
