import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const local=process.platform==='win32' && existsSync(edge);
const url='http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests', testMatch:'*.spec.js', workers:2, timeout:30000, reporter:'list',
  use:{ baseURL:url, browserName:'chromium', headless:true,
    launchOptions:local?{executablePath:edge,args:['--headless=new','--disable-gpu','--disable-crash-reporter','--disable-extensions']}:{} },
  webServer:{command:'node scripts/serve.js', url, reuseExistingServer:!process.env.CI},
  projects:[{name:'desktop',use:{viewport:{width:1366,height:960}}},
            {name:'mobile',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}]
});
