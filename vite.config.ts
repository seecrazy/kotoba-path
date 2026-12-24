import { defineConfig } from 'vite';

/**
 * GitHub Pages 子路径适配：
 * - 默认部署在项目页子路径（例如 /kotoba-path/），本地 dev/preview 同样可用；
 * - 用户/组织站点或自定义根域名时传入 BASE_PATH=/ 即可；
 * - GitHub Actions 会根据仓库名自动计算 BASE_PATH。
 */
function normalizeBase(value) {
  if (!value) return '/kotoba-path/';
  if (value === '/') return '/';
  return `/${value.replace(/^\/+|\/+$/g, '')}/`;
}

export default defineConfig({
  base: normalizeBase(process.env.BASE_PATH),
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    // 全站内容内嵌为静态 JSON，单包约 200KB（gzip），属预期体积
    chunkSizeWarningLimit: 1200,
  },
  server: { port: 5173, host: true },
  preview: { port: 4173, host: true },
});
