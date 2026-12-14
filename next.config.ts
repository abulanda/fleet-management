import type { NextConfig } from "next";

// Klasyczny tryb renderowania: strona, która czyta sesję (cookies),
// jest generowana przy każdym wejściu. Tryb cacheComponents z szablonu
// wyłączony — wymagałby opakowywania każdego fragmentu zależnego od
// zalogowanej osoby i bieżącej godziny w <Suspense>, a nic by nam nie dał.
const nextConfig: NextConfig = {};

export default nextConfig;
