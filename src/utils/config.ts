import fs from "node:fs";
import path from "node:path";

/**
 * 브라우저 프로필 설정 (moltbot 호환)
 */
export type BrowserProfileConfig = {
  /** CDP port for this profile */
  cdpPort?: number;
  /** CDP URL for this profile (use for remote Chrome) */
  cdpUrl?: string;
  /** Profile driver (default: clawd) */
  driver?: "clawd" | "extension";
  /** Profile color (hex) */
  color: string;
};

/**
 * 브라우저 스냅샷 기본값
 */
export type BrowserSnapshotDefaults = {
  /** Default snapshot mode */
  mode?: "efficient";
};

/**
 * moltbot 호환 브라우저 설정
 */
export type MoltbotBrowserConfig = {
  enabled?: boolean;
  /** If false, disable browser act:evaluate (arbitrary JS). Default: true */
  evaluateEnabled?: boolean;
  /** Base URL of the CDP endpoint (for remote browsers) */
  cdpUrl?: string;
  /** Remote CDP HTTP timeout (ms). Default: 1500 */
  remoteCdpTimeoutMs?: number;
  /** Remote CDP WebSocket handshake timeout (ms) */
  remoteCdpHandshakeTimeoutMs?: number;
  /** Accent color for the browser profile (hex). Default: #FF4500 */
  color?: string;
  /** Override the browser executable path (all platforms) */
  executablePath?: string;
  /** Start Chrome headless (best-effort). Default: false */
  headless?: boolean;
  /** Pass --no-sandbox to Chrome (Linux containers). Default: false */
  noSandbox?: boolean;
  /** If true: never launch; only attach to an existing browser. Default: false */
  attachOnly?: boolean;
  /** Default profile to use when profile param is omitted. Default: "chrome" */
  defaultProfile?: string;
  /** Named browser profiles with explicit CDP ports or URLs */
  profiles?: Record<string, BrowserProfileConfig>;
  /** Default snapshot options */
  snapshotDefaults?: BrowserSnapshotDefaults;
};

/**
 * moltbot 호환 전체 설정 (browser 관련만)
 */
export type MoltbotConfig = {
  browser?: MoltbotBrowserConfig;
  gateway?: {
    port?: number;
  };
};

/**
 * 브라우저 설정 인터페이스 (browser-controller 전용)
 */
export interface BrowserControllerConfig {
  /** CDP 포트 (기본값: 9222) */
  cdpPort: number;
  /** 헤드리스 모드 (기본값: false) */
  headless: boolean;
  /** Chrome 실행 파일 경로 */
  executablePath?: string;
  /** 사용자 데이터 디렉토리 */
  userDataDir?: string;
  /** 브라우저 서버 포트 (기본값: 27182) */
  serverPort: number;
  /** 서버 바인드 주소 (기본값: "127.0.0.1") */
  bindAddress: string;
  /** 서버 기본 URL */
  baseUrl?: string;
  /** 브라우저 시작 시 열 URL */
  startUrl?: string;
  /** 추가 브라우저 인자 */
  browserArgs?: string[];
}

/**
 * BrowserConfig 별칭 (하위 호환성)
 */
export type BrowserConfig = BrowserControllerConfig;

/**
 * 기본 설정값
 */
export const DEFAULT_CONFIG: BrowserControllerConfig = {
  cdpPort: 9222,
  headless: false,
  serverPort: 27182,
  bindAddress: "127.0.0.1",
};

/**
 * 환경 변수에서 설정 로드
 */
function loadFromEnv(): Partial<BrowserControllerConfig> {
  const config: Partial<BrowserControllerConfig> = {};

  if (process.env.BROWSER_CDP_PORT) {
    config.cdpPort = parseInt(process.env.BROWSER_CDP_PORT, 10);
  }
  if (process.env.BROWSER_HEADLESS) {
    config.headless = process.env.BROWSER_HEADLESS === "true";
  }
  if (process.env.BROWSER_EXECUTABLE_PATH) {
    config.executablePath = process.env.BROWSER_EXECUTABLE_PATH;
  }
  if (process.env.BROWSER_USER_DATA_DIR) {
    config.userDataDir = process.env.BROWSER_USER_DATA_DIR;
  }
  if (process.env.BROWSER_SERVER_PORT) {
    config.serverPort = parseInt(process.env.BROWSER_SERVER_PORT, 10);
  }
  if (process.env.BROWSER_BIND_ADDRESS) {
    config.bindAddress = process.env.BROWSER_BIND_ADDRESS;
  }
  if (process.env.BROWSER_BASE_URL) {
    config.baseUrl = process.env.BROWSER_BASE_URL;
  }
  if (process.env.BROWSER_START_URL) {
    config.startUrl = process.env.BROWSER_START_URL;
  }

  return config;
}

/**
 * JSON 파일에서 설정 로드
 */
function loadFromFile(configPath: string): Partial<BrowserControllerConfig> {
  try {
    const content = fs.readFileSync(configPath, "utf-8");
    return JSON.parse(content) as Partial<BrowserControllerConfig>;
  } catch {
    return {};
  }
}

/**
 * 설정 로드
 * 우선순위: 인자 > 환경변수 > 설정파일 > 기본값
 *
 * @param options 옵션 설정
 * @param options.configPath 설정 파일 경로
 * @param options.overrides 설정 덮어쓰기
 */
export function loadConfig(options?: {
  configPath?: string;
  overrides?: Partial<BrowserControllerConfig>;
}): BrowserControllerConfig {
  const { configPath, overrides = {} } = options ?? {};

  // 기본값으로 시작
  let config = { ...DEFAULT_CONFIG };

  // 설정 파일이 있으면 로드
  if (configPath) {
    const fileConfig = loadFromFile(configPath);
    config = { ...config, ...fileConfig };
  } else {
    // 기본 위치에서 설정 파일 검색
    const defaultPaths = [
      path.join(process.cwd(), "browser-controller.json"),
      path.join(process.cwd(), ".browser-controller.json"),
    ];
    for (const p of defaultPaths) {
      if (fs.existsSync(p)) {
        const fileConfig = loadFromFile(p);
        config = { ...config, ...fileConfig };
        break;
      }
    }
  }

  // 환경 변수 적용
  const envConfig = loadFromEnv();
  config = { ...config, ...envConfig };

  // 덮어쓰기 적용
  config = { ...config, ...overrides };

  // baseUrl 자동 생성
  if (!config.baseUrl) {
    config.baseUrl = `http://${config.bindAddress}:${config.serverPort}`;
  }

  return config;
}

/**
 * moltbot 설정 로드 함수 (호환성)
 * browser-controller에서는 간단한 구현
 */
export function loadMoltbotConfig(): MoltbotConfig {
  return {};
}

/**
 * moltbot 설정 쓰기 함수 (호환성, 실제로는 사용하지 않음)
 */
export async function writeConfigFile(_config: MoltbotConfig): Promise<void> {
  // No-op for browser-controller
  // In the original moltbot, this would write to the config file
}

/**
 * 설정 유효성 검증
 */
export function validateConfig(config: BrowserControllerConfig): string[] {
  const errors: string[] = [];

  if (config.cdpPort < 1 || config.cdpPort > 65535) {
    errors.push(`Invalid CDP port: ${config.cdpPort}`);
  }
  if (config.serverPort < 1 || config.serverPort > 65535) {
    errors.push(`Invalid server port: ${config.serverPort}`);
  }
  if (config.executablePath && !fs.existsSync(config.executablePath)) {
    errors.push(`Executable not found: ${config.executablePath}`);
  }

  return errors;
}
