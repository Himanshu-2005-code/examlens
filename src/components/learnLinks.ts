/** Search links to learn a topic elsewhere. Only the topic name leaves the app, and only when clicked. */
export function learnLinks(topicLabel: string, course: string): Array<{ name: string; url: string }> {
  const q = `${topicLabel.replace(/·/g, " ")} ${course.replace(/\(sample\)/i, "")}`.replace(/\s+/g, " ").trim();
  const e = encodeURIComponent(q);
  return [
    { name: "YouTube", url: `https://www.youtube.com/results?search_query=${e}` },
    { name: "Web", url: `https://duckduckgo.com/?q=${e}` },
    { name: "Wikipedia", url: `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(topicLabel.replace(/·/g, " "))}` },
  ];
}
