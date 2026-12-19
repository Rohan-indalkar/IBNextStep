// MediaPipe BlazeFace short-range, float16 revision 1. Frames stay in this tab.
// https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite
export async function createDetector() {
  const { FilesetResolver, FaceDetector } = await import('@mediapipe/tasks-vision');
  const files = await FilesetResolver.forVisionTasks(
    import.meta.env.DEV ? '/node_modules/@mediapipe/tasks-vision/wasm' : '/vision',
  );
  return FaceDetector.createFromOptions(files, {
    baseOptions: { modelAssetPath: '/assessment-face.tflite' },
    runningMode: 'VIDEO',
    minDetectionConfidence: 0.55,
  });
}
