import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./test/browser', timeout:30000, fullyParallel:false, workers:1,
  use:{baseURL:'http://127.0.0.1:8080',trace:'retain-on-failure'},
  projects:[{name:'chromium',use:{browserName:'chromium'}},{name:'firefox',use:{browserName:'firefox'}},{name:'webkit',use:{browserName:'webkit'}}],
  webServer:{command:'npm run dev -- --lab',url:'http://127.0.0.1:8080/dev/',reuseExistingServer:false,timeout:60000}
});
