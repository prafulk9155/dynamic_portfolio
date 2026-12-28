import profile from '../data/profile.json';

/** URL printed by contact-api/deploy.sh. While it is empty, the form opens the visitor's email app. */
const CONTACT_API: string = import.meta.env.VITE_CONTACT_API || profile.contactApi;

export const canSendDirectly = Boolean(CONTACT_API);

/** Its message is written for the visitor. */
export class ContactError extends Error {}

export async function sendContactMessage(fields: Record<'name' | 'email' | 'subject' | 'message' | 'website', string>) {
  let response: Response;
  try {
    response = await fetch(CONTACT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ContactError('The message could not be sent. Please check your connection.');
  }
  if (!response.ok) {
    const answer = await response.json().catch(() => null);
    throw new ContactError(typeof answer?.detail === 'string' ? answer.detail : 'The message could not be sent.');
  }
}
