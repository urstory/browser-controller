// 설정
export {
  type BrowserConfig,
  type BrowserControllerConfig,
  type BrowserProfileConfig,
  type BrowserSnapshotDefaults,
  type MoltbotBrowserConfig,
  type MoltbotConfig,
  DEFAULT_CONFIG,
  loadConfig,
  loadMoltbotConfig,
  validateConfig,
  writeConfigFile,
} from "./config.js";

// 에러 처리
export {
  extractErrorCode,
  formatErrorMessage,
  formatUncaughtError,
} from "./errors.js";

// 포트 관리
export {
  PortInUseError,
  ensurePortAvailable,
  findAvailablePort,
} from "./ports.js";

// 로깅
export {
  type LogLevel,
  type Logger,
  createLogger,
  createSubsystemLogger,
  getLogLevel,
  setLogLevel,
} from "./logger.js";

// 이미지 처리
export {
  type ImageMetadata,
  convertHeicToJpeg,
  getImageMetadata,
  hasAlphaChannel,
  resizeToJpeg,
  resizeToPng,
} from "./image-ops.js";

// WebSocket
export { rawDataToString } from "./ws.js";

// 불리언 파싱
export { type BooleanParseOptions, parseBooleanValue } from "./boolean.js";

// 포트 기본값
export {
  type PortRange,
  DEFAULT_BRIDGE_PORT,
  DEFAULT_BROWSER_CDP_PORT_RANGE_END,
  DEFAULT_BROWSER_CDP_PORT_RANGE_START,
  DEFAULT_BROWSER_CONTROL_PORT,
  DEFAULT_CANVAS_HOST_PORT,
  deriveDefaultBridgePort,
  deriveDefaultBrowserCdpPortRange,
  deriveDefaultBrowserControlPort,
  deriveDefaultCanvasHostPort,
} from "./port-defaults.js";

// 경로 관리
export {
  CONFIG_DIR,
  DEFAULT_GATEWAY_PORT,
  STATE_DIR,
  resolveConfigDir,
  resolveGatewayPort,
  resolveStateDir,
} from "./paths.js";

// 명령어 포맷팅
export { formatCliCommand } from "./command-format.js";

// 실행 유틸
export {
  type CommandOptions,
  type SpawnResult,
  runCommandWithTimeout,
  runExec,
} from "./exec.js";

// 미디어 저장
export {
  type SavedMedia,
  MEDIA_MAX_BYTES,
  cleanOldMedia,
  ensureMediaDir,
  extractOriginalFilename,
  getMediaDir,
  saveMediaBuffer,
} from "./media-store.js";
