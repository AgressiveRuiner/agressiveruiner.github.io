module.exports = {
  testDir: './tests',
  timeout: 30000,
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:8123',
    locale: 'ru-RU',
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
    actionTimeout: 4000
  },
  webServer: { command: 'python3 -m http.server 8123', url: 'http://localhost:8123', reuseExistingServer: true }
};
