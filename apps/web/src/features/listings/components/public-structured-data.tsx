import { serializeStructuredData } from "../lib/serialize-structured-data";

export function PublicStructuredData({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(data) }} />;
}
