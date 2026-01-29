import net from "node:net";

/**
 * 포트 사용 중 에러
 */
export class PortInUseError extends Error {
  port: number;
  details?: string;

  constructor(port: number, details?: string) {
    super(`Port ${port} is already in use.`);
    this.name = "PortInUseError";
    this.port = port;
    this.details = details;
  }
}

function isErrno(err: unknown): err is NodeJS.ErrnoException {
  return Boolean(err && typeof err === "object" && "code" in err);
}

/**
 * 포트가 사용 가능한지 확인
 * @param port 확인할 포트 번호
 * @throws PortInUseError 포트가 이미 사용 중인 경우
 */
export async function ensurePortAvailable(port: number): Promise<void> {
  try {
    await new Promise<void>((resolve, reject) => {
      const tester = net
        .createServer()
        .once("error", (err) => reject(err))
        .once("listening", () => {
          tester.close(() => resolve());
        })
        .listen(port);
    });
  } catch (err) {
    if (isErrno(err) && err.code === "EADDRINUSE") {
      throw new PortInUseError(port);
    }
    throw err;
  }
}

/**
 * 사용 가능한 포트 찾기
 * @param startPort 시작 포트 번호
 * @param maxAttempts 최대 시도 횟수
 * @returns 사용 가능한 포트 번호
 */
export async function findAvailablePort(
  startPort: number,
  maxAttempts: number = 100
): Promise<number> {
  for (let i = 0; i < maxAttempts; i++) {
    const port = startPort + i;
    try {
      await ensurePortAvailable(port);
      return port;
    } catch (err) {
      if (err instanceof PortInUseError) {
        continue;
      }
      throw err;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}
