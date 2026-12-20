// 游戏和手势测试页共用同一套模型和识别参数。点击摄像头按钮时才加载运行库。
async function createHandTracker() {
  // 通过本地服务或网页服务器打开时，使用随项目分发的识别运行库（无需访问国外 CDN）；
  // 只有直接双击 HTML（file://）时才回退到 jsDelivr。
  // 用绝对地址避免动态 import 相对路径被解析到 src/input/ 下，同时兼容 GitHub Pages 子目录。
  const cdnRuntime = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const appBase = new URL('.', document.baseURI).href;
  const localRuntime = new URL('vendor/tasks-vision/', appBase).href.replace(/\/$/, '');
  const runtime = location.protocol === 'file:' ? cdnRuntime : localRuntime;
  const localModel = 'vendor/hand-landmarker/hand_landmarker.task';
  const remoteModel = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  const { FilesetResolver, HandLandmarker } = await import(runtime + '/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(runtime + '/wasm');

  let modelAssetPath = remoteModel;
  if (location.protocol !== 'file:') {
    try {
      const response = await fetch(localModel, { method: 'HEAD' });
      if (response.ok) modelAssetPath = localModel;
    } catch {
      // 静态服务器无法提供本地模型时，使用同一版本的官方模型。
    }
  }

  async function create(delegate) {
    const landmarker = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath, delegate },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
    });
    return { landmarker, delegate, modelSrc: modelAssetPath === localModel ? '本地文件' : '谷歌服务器' };
  }

  try {
    return await create('GPU');
  } catch {
    return create('CPU');
  }
}
