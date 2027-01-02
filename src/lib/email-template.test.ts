import { expect, it } from "vitest";

import { buildActionEmail } from "@/lib/email-template";

it("puts the link and wording in both the text and HTML versions", () => {
  const link = "https://app.test/go?token=abc";
  const { subject, text, html } = buildActionEmail({
    subject: "Subject",
    heading: "Heading",
    intro: "Intro",
    buttonLabel: "Go",
    link,
    textIntro: "Text intro",
    textAction: "Open this:",
    footer: "Footer",
  });

  expect(subject).toBe("Subject");
  expect(text).toBe(`Text intro\n\nOpen this:\n${link}\n\nFooter`);
  expect(html).toContain(`<a href="${link}"`);
  for (const part of ["Heading", "Intro", "Go", "Footer"]) expect(html).toContain(part);
});
