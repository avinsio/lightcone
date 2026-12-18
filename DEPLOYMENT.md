# Publishing to lightcone.avinsio.in

Nothing is published automatically by this archive. The app assumes a dedicated domain root and HTTPS for storage, randomUUID and service workers.

1. Run npm ci, npm test, npm run build and npm run preview from the directory containing package.json. Use Node 24. Check a test message locally.
2. When ready, push the project source to your own GitHub repository. Keep node_modules, personal mailbox exports and credentials out of Git.
3. In Cloudflare Workers & Pages, create a Pages project using Git integration. Select the repository and production branch. Choose the root containing package.json. Use npm run build and output directory dist. No secrets or server functions are needed. Alternatively use Pages Direct Upload with the contents of dist.
4. Test the pages.dev address. Under the Pages project open Custom domains and add lightcone.avinsio.in. Review the proposed DNS record before approving it. With external DNS, follow the wizard for a CNAME named lightcone pointing at the assigned project.pages.dev host. Leave the apex and existing portfolio records unchanged.
5. After certificate activation verify HTTPS, refresh, transmission, export and offline reload. The new hostname has its own IndexedDB. Export and import explicitly to move test messages.

[Cloudflare custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
