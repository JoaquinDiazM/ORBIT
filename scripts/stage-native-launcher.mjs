import { copyFile, cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createCourseEdition } from "../src/core/course-edition.js";
import { DEMO_COURSE_ID, DEMO_COURSE_TITLE } from "../src/core/demo-course.js";

export function installedReleaseNotes(changelog, version) {
  const sections = changelog.replaceAll("\r\n", "\n").split(/^## /m).slice(1);
  const release = sections.find((section) => section.startsWith(`[${version}] - `));
  if (!release) throw new Error(`No hay notas de lanzamiento para ORBIT ${version}.`);
  const [, ...groups] = release.trimEnd().split(/^### /m);
  const notes = groups.flatMap((group) => {
    const [title, ...lines] = group.trim().split("\n");
    const items = lines.join("\n").split(/^- /m).slice(1)
      .map((item) => item.trim().replace(/\s*\n\s*/g, " ").replace(/`([^`]+)`/g, "$1"));
    return items.length ? [{ title, items }] : [];
  });
  if (!notes.length) throw new Error(`Las notas de ORBIT ${version} están vacías.`);
  return { version, notes };
}

export async function stageNativeLauncher(output, platform) {
  const [{ version }, changelog, document] = await Promise.all([
    readFile("package.json", "utf8").then(JSON.parse),
    readFile("CHANGELOG.md", "utf8"),
    readFile(`desktop/content/${DEMO_COURSE_ID}.orbit.json`, "utf8").then(JSON.parse),
  ]);
  const releaseNotes = installedReleaseNotes(changelog, version);
  const edition = await createCourseEdition({ ...document, courseId: DEMO_COURSE_ID }, {
    courseId: DEMO_COURSE_ID,
    appliedAt: document.updatedAt,
  });
  const orbit = join(output, "orbit");
  await mkdir(output, { recursive: true });
  await cp("dist", orbit, { recursive: true });
  await Promise.all(["main.js", "styles.css"].map((name) => copyFile(join("desktop", name), join(output, name))));
  const launcher = await readFile("desktop/index.html", "utf8");
  await writeFile(join(output, "index.html"), launcher.replace("<head>", `<head><meta name="orbit-launcher" content="${platform}">`));
  await writeFile(join(output, "installed-release.json"), `${JSON.stringify(releaseNotes, null, 2)}\n`);
  await writeFile(join(orbit, "public", "data", "courses", `${DEMO_COURSE_ID}.edition.json`), `${JSON.stringify(edition)}\n`);
  await Promise.all(["index.html", "editor.html"].map(async (name) => {
    const path = join(orbit, name);
    const html = await readFile(path, "utf8");
    await writeFile(path, html.replace("<head>", `<head><meta name="orbit-bundled" content="demo"><meta name="orbit-platform" content="${platform}">`)
      .replaceAll(" de Electromagnetismo", ` «${DEMO_COURSE_TITLE}»`)
      .replaceAll(" para Electromagnetismo", ` para ${DEMO_COURSE_TITLE}`)
      .replaceAll(" · Electromagnetismo", ` · ${DEMO_COURSE_TITLE}`)
      .replace(/\s*<option value="debug">[^<]+<\/option>/, ""));
  }));
}
