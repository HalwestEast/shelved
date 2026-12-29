"use server";

/** Runs on the server when someone sends the login form. Returns a message. */
export async function logIn(): Promise<string> {
  // TODO: read the email from the form, start a session, and then go to
  // /lists/new. lib/auth.ts has to recognise that session.
  return "Login isn’t ready yet. Please come back soon.";
}
