import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { VITE_API_PROXY_TARGET } = loadEnv(mode, '.', '')
  const apiProxy = VITE_API_PROXY_TARGET
    ? {
      '/api': {
        target: VITE_API_PROXY_TARGET,
        changeOrigin: true,
        secure: true,
        configure(proxy) {
          proxy.on('proxyReq', (proxyRequest) => {
            proxyRequest.setHeader('Origin', VITE_API_PROXY_TARGET)
          })
        },
      },
    }
    : {}

  if (VITE_API_PROXY_TARGET) {
    console.warn(
      `Local API calls will use ${VITE_API_PROXY_TARGET}; Owner changes affect that site's live data.`,
    )
  }

  return {
    plugins: [react()],
    server: { proxy: apiProxy },
  }
})
