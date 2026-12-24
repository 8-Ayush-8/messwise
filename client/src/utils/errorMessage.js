// Turns a failed request into a sentence a person can read.
export function errorMessage(error) {
  if (!error.response) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  const body = error.response.data?.error;
  if (body?.details?.length) {
    return body.details.map((d) => d.message).join('. ');
  }
  return body?.message || 'Something went wrong. Please try again.';
}
