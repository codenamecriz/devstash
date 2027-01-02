interface ActionEmail {
  subject: string;
  heading: string;
  intro: string;
  buttonLabel: string;
  link: string;
  // Plain text version of the intro and the button
  textIntro: string;
  textAction: string;
  footer: string;
}

// An email with one button. Values go into the HTML unescaped, so never pass user input.
export function buildActionEmail({
  subject,
  heading,
  intro,
  buttonLabel,
  link,
  textIntro,
  textAction,
  footer,
}: ActionEmail) {
  return {
    subject,
    text: `${textIntro}\n\n${textAction}\n${link}\n\n${footer}`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto; color: #111;">
        <h1 style="font-size: 20px;">${heading}</h1>
        <p>${intro}</p>
        <p>
          <a href="${link}" style="display: inline-block; padding: 10px 16px; background: #111; color: #fff; border-radius: 6px; text-decoration: none;">
            ${buttonLabel}
          </a>
        </p>
        <p style="font-size: 13px; color: #555;">Or paste this link into your browser:<br />${link}</p>
        <p style="font-size: 13px; color: #555;">${footer}</p>
      </div>
    `,
  };
}
