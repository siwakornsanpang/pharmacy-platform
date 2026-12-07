import { isIP } from 'node:net';
import 'server-only';

export interface ServerConfig {
  backendApiUrl: string;
  appOrigin: string;
  jsonMetadataMaxBytes: number;
  allowLocalUiBypass: boolean;
}

type Environment = Record<string, string | undefined>;

export function getServerConfig(env: Environment = process.env): ServerConfig {
  const invalid = (name: string): never => { throw new Error(`Invalid or missing ${name}`); };
  const required = (name: string) => env[name]?.trim() || invalid(name);
  const development = env.NODE_ENV === 'development';
  const loopback = (url: URL) => {
    const hostname = url.hostname.replace(/\.$/, '');
    return hostname === 'localhost' || hostname === '[::1]' || (isIP(hostname) === 4 && hostname.startsWith('127.'));
  };
  const origin = (name: string) => {
    let url: URL;
    try { url = new URL(required(name)); } catch { return invalid(name); }
    const dockerBackend = name === 'BACKEND_API_URL' && env.ALLOW_DOCKER_BACKEND_HTTP === 'true' && url.origin === 'http://backend-api:8080';
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash || url.hostname.includes('*') ||
      (url.protocol !== 'https:' && !(development && url.protocol === 'http:' && (loopback(url) || dockerBackend))) ||
      (!development && loopback(url))) return invalid(name);
    return url.origin;
  };
  const backendApiUrl = origin('BACKEND_API_URL');
  const appOrigin = origin('BACKOFFICE_ORIGIN');
  const flag = (name: string) => {
    if (env[name] !== undefined && env[name] !== 'true' && env[name] !== 'false') invalid(name);
    return env[name] === 'true';
  };
  const allowLocalUiBypass = flag('ALLOW_LOCAL_UI_BYPASS');
  if (allowLocalUiBypass && (!development || !flag('ISOLATED_LOCAL_MODE') || !loopback(new URL(backendApiUrl)) || !loopback(new URL(appOrigin)))) invalid('ALLOW_LOCAL_UI_BYPASS');
  return { backendApiUrl, appOrigin, jsonMetadataMaxBytes: 4_000_000, allowLocalUiBypass };
}
