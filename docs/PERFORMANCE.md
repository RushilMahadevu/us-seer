# Local map benchmark

Five cold Chromium sessions per build on the same machine, 390 × 844 viewport with mobile touch emulation, 3× CPU slowdown and an unthrottled loopback server. Browser caching disabled. Production baseline from the existing build on main, candidate from this research update. Measured through Chrome DevTools Protocol and Playwright. Browser binary was the macOS arm64 Playwright Chromium headless shell revision 1255.

| Run | Previous draw ms | Candidate draw ms | Previous bytes | Candidate bytes | Previous click ms | Candidate click ms |
|---:|---:|---:|---:|---:|---:|---:|
|1|1738|845|1406933|724729|391|32|
|2|1320|859|1406934|723827|365|31|
|3|1427|825|1406949|724729|363|32|
|4|1316|842|1406938|724729|372|30|
|5|1276|876|1373615|723827|339|32|
|Median|1320|845|1406934|724729|365|32|

Draw time runs from navigation to two animation frames after over 3,000 county paths exist. Bytes include completed responses by that point. Click time goes from dispatch on the first county to two animation frames later. These are rendering proxies. They do not guarantee input readiness, a finished data fetch, standard INP or physical-device performance. Builds also differ in dependencies and features. The profile is a local comparison and does not predict production speed.

Start a production server on port 4145 and run `npm run benchmark`. Override BASE_URL and CHROME_BIN when necessary. Measurements precede the last copy and comparison-only changes.
