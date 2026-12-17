import api from '../../api/axiosInstance';

export async function streamChat(request, signal, receive) {
  const { data } = await api.post('/student/ai-mentor/chat', request, {
    adapter: 'fetch',
    responseType: 'stream',
    signal,
  });
  const reader = data.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) throw Error('Connection interrupted. Try again.');
      const lines = (pending + value).split('\n');
      pending = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.error) throw Error(event.error);
        receive(event);
        if (event.done || event.paused) return;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
