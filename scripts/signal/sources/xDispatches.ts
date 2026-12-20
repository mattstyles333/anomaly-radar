import type { DispatchItem, SignalEvent } from "../../../src/data/types";
import { clip } from "../text";

export function xDispatches(posts: DispatchItem[]): SignalEvent[] {
  return posts.flatMap(({ tweetUrl, date, builderHandle, productSlug, summary }) => {
    const id = tweetUrl.match(/\/status\/(\d+)/)?.[1];
    if (!id) return [];
    const teaser = /\b(?:teas(?:e[dsr]?|ing)|coming soon|sneak peek|almost ready)\b/i.test(summary);
    const launch = /^(?:launching|introducing)\b|\b(?:launched|went live|now open source)\b/i.test(summary);
    return [{
      id: `x:${id}`, date, productSlug, people: [builderHandle], url: tweetUrl, source: "x",
      kind: teaser ? "teaser" : launch ? "launch" : "post",
      status: teaser ? "teased" : "shipped", tier: 2,
      title: clip(summary.replace(/ \(https?:\/\/[^)]+\)/g, ""), 90),
      summary: summary.length > 90 ? clip(summary, 280) : undefined,
    }];
  });
}
