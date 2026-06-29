type Task<T> = () => Promise<T>;

interface QueueEntry<T> {
  task: Task<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

// 3 seconds between requests = 20 req/min, safe under Steam's limit
const INTERVAL_MS = 3000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const queue: QueueEntry<any>[] = [];
let running = false;

async function drain() {
  if (running) return;
  running = true;
  while (queue.length > 0) {
    const entry = queue.shift()!;
    try {
      const result = await entry.task();
      entry.resolve(result);
    } catch (err) {
      entry.reject(err);
    }
    if (queue.length > 0) {
      await new Promise(r => setTimeout(r, INTERVAL_MS));
    }
  }
  running = false;
}

export function enqueue<T>(task: Task<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    queue.push({ task, resolve, reject });
    drain();
  });
}

export function queueLength(): number {
  return queue.length;
}
