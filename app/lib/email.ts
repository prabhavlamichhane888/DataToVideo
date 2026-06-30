// Email templates — table-based, inline styles only, Outlook + mobile safe.
// Brand: #FF2020 red, #D91A1A dark, white bg, #0A0A0A text.

const BRAND = '#FF2020'
const BRAND_DARK = '#D91A1A'
const TEXT = '#0A0A0A'
const TEXT_MUTED = '#555555'
const BORDER = '#E8E8E8'
const BG = '#F5F5F5'

function base(content: string, previewText: string): string {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no" />
  <title>DataToVideo</title>
  <!--[if mso]>
  <noscript>
    <xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml>
  </noscript>
  <![endif]-->
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; display: block; }
    a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
    @media screen and (max-width: 600px) {
      .wrapper { width: 100% !important; padding: 16px !important; }
      .card { padding: 32px 24px !important; }
      .btn { width: 100% !important; display: block !important; }
      .footer-text { font-size: 11px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${BG};font-family:Arial,Helvetica,sans-serif;">
  <!-- Preview text (hidden) -->
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${previewText}&nbsp;‌&zwnj;&nbsp;‌&zwnj;&nbsp;‌&zwnj;&nbsp;‌&zwnj;&nbsp;‌&zwnj;&nbsp;‌&zwnj;&nbsp;‌&zwnj;&nbsp;‌&zwnj;&nbsp;</div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${BG};">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <!-- Wrapper -->
        <table role="presentation" class="wrapper" width="560" cellspacing="0" cellpadding="0" border="0" style="width:560px;max-width:560px;">

          <!-- Logo header -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="padding-right:9px;vertical-align:middle;line-height:1;">
                    <!--[if mso]>
                    <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" style="width:28px;height:28px;display:inline-block;" arcsize="22%" fillcolor="${BRAND}" strokecolor="${BRAND}">
                      <v:textbox inset="0,0,0,0" style="mso-fit-shape-to-text:false;">
                        <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;line-height:28px;">&#9654;</center>
                      </v:textbox>
                    </v:roundrect>
                    <![endif]-->
                    <!--[if !mso]><!-->
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28" style="display:block;">
                      <rect width="32" height="32" rx="7" fill="${BRAND}"/>
                      <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="#ffffff"/>
                    </svg>
                    <!--<![endif]-->
                  </td>
                  <td style="vertical-align:middle;">
                    <span style="font-family:Arial,Helvetica,sans-serif;font-size:17px;font-weight:900;color:${TEXT};letter-spacing:-0.5px;">Data<span style="color:${BRAND};">To</span>Video</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td class="card" style="background-color:#ffffff;border-radius:12px;border:1px solid ${BORDER};padding:48px 48px 40px;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top:24px;">
              <p class="footer-text" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#999999;margin:0;line-height:1.6;">
                You received this email because an account was created or an action was requested on
                <a href="https://datatovideo.app" style="color:#999999;text-decoration:underline;">datatovideo.app</a>.
                <br />If you didn't request this, you can safely ignore it.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function ctaButton(label: string, url: string): string {
  return `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto;">
    <tr>
      <td align="center" style="border-radius:8px;background-color:${BRAND};">
        <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${url}" style="height:48px;v-text-anchor:middle;width:240px;" arcsize="17%" fillcolor="${BRAND}" strokecolor="${BRAND}"><w:anchorlock/><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${label}</center></v:roundrect><![endif]-->
        <!--[if !mso]><!-->
        <a href="${url}" class="btn" target="_blank"
           style="display:inline-block;background-color:${BRAND};color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;text-decoration:none;padding:14px 36px;border-radius:8px;mso-padding-alt:0;letter-spacing:-0.2px;min-width:168px;text-align:center;">
          ${label}
        </a>
        <!--<![endif]-->
      </td>
    </tr>
  </table>`
}

function fallbackLink(url: string): string {
  return `<p style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#999999;margin:24px 0 0;line-height:1.6;word-break:break-all;">
    Or copy this link: <a href="${url}" style="color:${BRAND};text-decoration:underline;">${url}</a>
  </p>`
}

function heading(text: string): string {
  return `<h1 style="font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:900;color:${TEXT};margin:0 0 8px;letter-spacing:-0.5px;line-height:1.2;">${text}</h1>`
}

function subtext(text: string): string {
  return `<p style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:${TEXT_MUTED};margin:0 0 32px;line-height:1.6;">${text}</p>`
}

function divider(): string {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:32px 0;">
    <tr><td style="border-top:1px solid ${BORDER};font-size:0;">&nbsp;</td></tr>
  </table>`
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// ── Individual email builders ──────────────────────────────────────────────

export function verificationEmailHtml(url: string): string {
  const content = `
    ${heading('Verify your email')}
    ${subtext('Thanks for signing up. Click below to confirm your email address and activate your account.')}
    ${ctaButton('Verify email address', url)}
    ${divider()}
    <p style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#888888;margin:0;line-height:1.6;">
      This link expires in <strong style="color:${TEXT};">1 hour</strong>. After that, you can request a new one from the sign-in page.
    </p>
    ${fallbackLink(url)}
  `
  return base(content, 'Confirm your email to activate your DataToVideo account.')
}

export function resetPasswordEmailHtml(url: string): string {
  const content = `
    ${heading('Reset your password')}
    ${subtext('We received a request to reset your password. Click below to choose a new one.')}
    ${ctaButton('Reset password', url)}
    ${divider()}
    <p style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#888888;margin:0;line-height:1.6;">
      This link expires in <strong style="color:${TEXT};">1 hour</strong>. If you didn't request a reset, you can safely ignore this email — your password won't change.
    </p>
    ${fallbackLink(url)}
  `
  return base(content, 'Reset your DataToVideo password.')
}

export function magicLinkEmailHtml(url: string): string {
  const content = `
    ${heading('Your sign-in link')}
    ${subtext('Click below to sign in to your DataToVideo account. No password needed.')}
    ${ctaButton('Sign in to DataToVideo', url)}
    ${divider()}
    <p style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#888888;margin:0;line-height:1.6;">
      This link expires in <strong style="color:${TEXT};">15 minutes</strong> and can only be used once. If you didn't request this, you can safely ignore it.
    </p>
    ${fallbackLink(url)}
  `
  return base(content, 'Your one-click sign-in link for DataToVideo.')
}

export function changeEmailHtml(oldEmail: string, newEmail: string, url: string): string {
  const content = `
    ${heading('Confirm your new email')}
    ${subtext(`You requested to change your email address from <strong style="color:${TEXT};">${escapeHtml(oldEmail)}</strong> to <strong style="color:${TEXT};">${escapeHtml(newEmail)}</strong>. Click below to confirm.`)}
    ${ctaButton('Confirm new email', url)}
    ${divider()}
    <p style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#888888;margin:0;line-height:1.6;">
      This link expires in <strong style="color:${TEXT};">1 hour</strong>. If you didn't make this change, contact us immediately — your old email is still active until confirmed.
    </p>
    ${fallbackLink(url)}
  `
  return base(content, `Confirm your new email address for DataToVideo.`)
}
