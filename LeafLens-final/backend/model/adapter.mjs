// These are the checkpoint's plain crop labels. Disease classes have a symptom name.
const healthy = new Set([
  'Apple leaf', 'Bell_pepper leaf', 'Blueberry leaf', 'Cherry leaf', 'Peach leaf',
  'Raspberry leaf', 'Soyabean leaf', 'Strawberry leaf', 'Tomato leaf', 'grape leaf'
]);
const modelVersion = 'resnet50-cpga-P8-seed43-epoch23';

export async function predict(photo) {
  const form = new FormData();
  form.append('file', new Blob([photo.bytes], {type: photo.mime}), photo.name);
  let response;
  try {
    response = await fetch(new URL('/predict', process.env.MODEL_URL || 'http://127.0.0.1:8000'), {
      method: 'POST', body: form, signal: AbortSignal.timeout(60000)
    });
  } catch {
    throw Object.assign(new Error('Model unavailable. Start the inference service and retry.'), {status: 503});
  }
  if (!response.ok) {
    const invalid = [400, 413, 415, 422].includes(response.status);
    throw Object.assign(new Error(invalid ? 'Choose a valid leaf image and retry.' : 'Model service failed. Please retry.'), {status: invalid ? 400 : 503});
  }
  const {prediction: label, confidence, low_confidence} = await response.json();
  if (typeof label !== 'string' || !label || !Number.isFinite(confidence) || confidence < 0 || confidence > 1 || typeof low_confidence !== 'boolean') {
    throw new Error('Unexpected inference response');
  }
  const status = low_confidence ? 'Inconclusive' : healthy.has(label) ? 'Healthy' : 'Diseased';
  const percentage = (confidence * 100).toFixed(1) + '%';
  const detail = low_confidence ? 'Inconclusive. Try a clearer close-up of one leaf.' : label + ' · model confidence ' + percentage;
  return {status, detail, modelVersion, modelLabel:label, confidence, diseaseName:status === 'Diseased' ? label : null};
}
