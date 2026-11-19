import { permanentRedirect } from "next/navigation";

/**
 * The achievements page was renamed to "Success Story". Old links and bookmarks
 * keep working and land on the new listing page.
 */
export default function AchievementsRedirect() {
  permanentRedirect("/success-stories");
}
