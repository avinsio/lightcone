# Contributing

Use Node 24, npm ci, npm test and npm run build. Format changed TypeScript with Prettier. Keep solver units explicit and add a regression test for every model change. Run python scripts/horizons.py only to refresh JPL samples with internet access. Review the interval, units and body IDs before committing data.

For browser checks run npm run preview. Exercise both desktop and phone widths, then disable WebGL and repeat. Check Moon echo, custom clock, sped-up Mars, locked capsule, reload, import/export, empty pulse, delete, four views, terminal and offline reload. Avoid real private messages while testing. Verify reduced motion and keyboard operation. The optional browser smoke script uses Python Playwright with Chromium and a disposable test profile. See its header.
