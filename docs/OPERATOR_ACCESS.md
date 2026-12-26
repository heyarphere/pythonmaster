# Operator access review · Item 16

This is a checklist for the PyPath owner. A merged guide cannot enable MFA or establish who currently has access. Work in the provider dashboards using your own account. Keep the completed review private.

## Before changing access

1. Protect the email account used for recovery first. Check the recovery methods belong to you. Save outstanding work.
2. Use a passkey or physical security key where supported, with a separate backup method. Otherwise use an authenticator app. Keep recovery codes offline and separate from the primary device.
3. Never put codes, setup QR images, access lists, credentials or private account details in a PR, chat, screenshot or GitHub issue. Enter codes only on the provider's own site.
4. Change one provider at a time. Verify a fresh sign-in in a private window before removing an old factor. Supabase MFA enrollment signs other dashboard sessions out. Never remove the last working owner or a needed deployment identity.

## Dashboard steps

| Service | Secure each human account | Review privileged access |
| --- | --- | --- |
| Google | Google Account → Security & sign-in → How you sign in to Google → 2-Step Verification. Turn it on, verify a second method and check recovery options. | Google Cloud Console → select the PyPath project → IAM & Admin → IAM. Review Owner, Editor and service account permissions. Record inherited access separately. |
| GitHub | Profile picture → Settings → Password and authentication → Two-factor authentication. Enable it if needed, add another method and store recovery codes privately. | pythonmaster → Settings → Collaborators. Review pending invitations and access. Check Settings → Deploy keys and installed GitHub Apps for unnecessary write access. Preserve the Cloudflare deployment integration. |
| Cloudflare | My Profile → Authentication → Two-Factor Authentication → Set up or Manage. Add a security key or authenticator and confirm enrollment. | Select the account → Manage Account → Members. Review administrator and project access, including Pages, Workers AI and D1. Check the scope of API tokens separately without revealing values. |
| Supabase | Account → Security → Multi-factor authentication. Enroll and verify an authenticator, then configure recovery. On Free, verify every operator individually. | Organization → Team. Review owners, invitations and project access. On eligible plans consider organization enforcement only after every member has tested recovery. |
| Brevo | Settings → Security → Two-factor authentication → Enable two-factor authentication. Choose the authenticator app and verify it. | Settings → Users. Review invitations, user management, sending and API access. Confirm all human users are enrolled before enforcing a team requirement. |
| Domain registrar, if any | In the registrar's account security settings enable two-step verification and confirm recovery. Exact labels depend on the registrar. | Review delegates who can modify DNS or transfer the domain. A pages.dev hostname alone has no separate registrar account for you to secure. |

For every role, confirm the person or integration still needs it and identify the narrowest appropriate scope. Investigate unfamiliar access privately. Obtain owner approval and check dependencies before revoking grants. MFA protects human sign-ins. Machine tokens and deployment keys require their own access review.

## PyPath administrator boundary

The browser checks the public pypath_is_admin function before displaying the roster. The repository defines server-side access checks in backend/supabase/migrations/schema.sql. Confirm privately that the intended administrator controls the confirmed account and its recovery mailbox. Do not rely on the visibility of the admin page to enforce permissions.

Provider dashboard MFA does not enforce a second factor on PyPath student or administrator sessions. A mandatory in-app administrator second factor would require separate enrollment, recovery, challenge and server authorization work with isolated tests. This review changes none of those paths.

## Completion evidence

For each service record the review date, method verified, backup method available, fresh sign-in result, remaining role exceptions and follow-up owner in a private checklist. Record no code values. If a team member cannot enroll, leave the item open. Recheck after ownership, device or team changes.

## Provider guides

- [Google 2-Step Verification](https://support.google.com/accounts/answer/185839) and [Cloud IAM](https://cloud.google.com/iam/docs/granting-changing-revoking-access)
- [GitHub 2FA](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication)
- [Cloudflare 2FA](https://developers.cloudflare.com/fundamentals/user-profiles/2fa/) and [members](https://developers.cloudflare.com/fundamentals/manage-members/manage/)
- [Supabase account MFA](https://supabase.com/docs/guides/platform/multi-factor-authentication) and [organization enforcement](https://supabase.com/docs/guides/platform/mfa/org-mfa-enforcement)
- [Brevo 2FA](https://help.brevo.com/hc/en-us/articles/360021203440-Secure-your-account-with-two-factor-authentication-2FA) and [user permissions](https://help.brevo.com/hc/en-us/articles/360001079439-Add-users-and-assign-permissions-in-Brevo)
