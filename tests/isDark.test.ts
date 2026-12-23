// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { isDark, subscribe } from "../page/git-page/useIsDark";

afterEach(() => { document.documentElement.className = ""; });

it("follows the theme of the app while it is shown", async () => {
  document.documentElement.className = "light";
  expect(isDark()).toBe(false);
  const changed = vi.fn();
  const stop = subscribe(changed);
  document.documentElement.className = "dark";
  await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
  expect(isDark()).toBe(true);
  stop();
  document.documentElement.className = "light";
  await new Promise((done) => setTimeout(done, 20));
  expect(changed).toHaveBeenCalledTimes(1);
});
