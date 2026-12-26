// A film that flies the whole course, under the aid station table of a guide (job 1237, Dec 26 2026).
// Shown only when the database has facts.course_video = {"youtube": "<11-character video id>", "length": "3:44"}. To take it off: empty that field.
export function courseVideo(r, { esc, name }) {
  const v = r.facts?.course_video;
  if (!v || !/^[\w-]{11}$/.test(v.youtube || "")) return "";
  const long = /^\d{1,2}:\d{2}$/.test(v.length || "") ? ` (${v.length})` : "";
  return `<h3 class="noprint" id="course-video">Fly the whole course${long}</h3>
<div class="noprint" style="position:relative;aspect-ratio:16/9;margin:12px 0"><iframe src="https://www.youtube-nocookie.com/embed/${v.youtube}?playsinline=1" title="${esc(name)}: the whole course in 3D" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:12px"></iframe></div>
<p class="note noprint">Our own unofficial film, with a computer-made voice. <a href="https://www.youtube.com/watch?v=${v.youtube}" target="_blank" rel="noopener">Watch it on YouTube</a></p>`;
}
