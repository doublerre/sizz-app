import { useEffect, useState } from "react";
import { portalContentService, type PortalSection, type PortalSectionContent } from "@/services/portal-content.service";

export function usePortalContent(section: PortalSection) {
  const [result, setResult] = useState<{ section: PortalSection; content: PortalSectionContent }>();
  useEffect(() => {
    const controller = new AbortController();
    portalContentService.get(section, controller.signal)
      .then((content) => {
        if (!controller.signal.aborted) setResult({ section, content });
      })
      .catch(() => {
        // Existing page copy remains available if the content service is unavailable.
      });
    return () => controller.abort();
  }, [section]);

  return result?.section === section ? result.content : undefined;
}
