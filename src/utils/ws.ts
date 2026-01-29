import { Buffer } from "node:buffer";
import type WebSocket from "ws";

/**
 * WebSocket raw 데이터를 문자열로 변환
 */
export function rawDataToString(
  data: WebSocket.RawData,
  encoding: BufferEncoding = "utf8"
): string {
  if (typeof data === "string") return data;
  if (Buffer.isBuffer(data)) return data.toString(encoding);
  if (Array.isArray(data)) return Buffer.concat(data).toString(encoding);
  if (data instanceof ArrayBuffer) {
    return Buffer.from(data).toString(encoding);
  }
  return Buffer.from(String(data)).toString(encoding);
}
