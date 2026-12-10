export const basePath = "/autopark";

export function withBasePath(path: string) {
  return `${basePath}${path}`;
}
