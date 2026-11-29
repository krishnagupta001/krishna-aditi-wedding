// Test-only fixtures. Nothing here is added to site/.
import fs from "node:fs";
import path from "node:path";
import { REFERENCE } from "./lib.mjs";

// Pre-wedding photos for testing the (normally hidden) pre-wedding row: the page is told these
// addresses exist, and the browser is served the sample photos from the reference PDF for them.
export const PHOTO_FIXTURE = ["p1.jpeg", "p2.jpeg", "p3.jpeg", "p4.jpeg", "p5.jpeg", "p6.jpeg"].map((file, i) => ({
  src: `assets/photos/test-fixture-${i + 1}.jpg`,
  file: path.join(REFERENCE, file),
}));

export async function routePhotoFixture(context) {
  await context.route("**/assets/photos/test-fixture-*.jpg", async (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    const photo = PHOTO_FIXTURE.find((p) => p.src.endsWith(name));
    if (!photo) return route.fulfill({ status: 404, body: "not found" });
    return route.fulfill({ status: 200, contentType: "image/jpeg", body: fs.readFileSync(photo.file) });
  });
}
